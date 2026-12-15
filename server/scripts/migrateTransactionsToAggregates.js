require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Transaction = require("../models/Transaction");
const Settings = require("../models/Settings");
const User = require("../models/User");
const Summary = require("../models/Summary");
const MonthlyHistory = require("../models/MonthlyHistory");
const MigrationMarker = require("../models/MigrationMarker");
const { centsFromDecimal, decimalFromCents } = require("../utils/currency");

const MIGRATION_NAME = "legacy-transactions-to-aggregates-v1";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const run = async () => {
  await connectDB();
  const user = await User.findOne({ accountKey: "owner" });
  if (!user) throw new Error("Create the owner account before running this migration");

  const settings = await Settings.findById(user.shopId);
  if (!settings) throw new Error("The owner's shop settings were not found");

  const session = await mongoose.startSession();
  let migrationResult;
  try {
    await session.withTransaction(async () => {
      const completed = await MigrationMarker.findOne({ name: MIGRATION_NAME }).session(session);
      if (completed) {
        migrationResult = { skipped: true };
        return;
      }

      const scope = { userId: user._id, shopId: user.shopId };
      const existingSummary = await Summary.exists(scope).session(session);
      const existingMonthlyHistory = await MonthlyHistory.exists(scope).session(session);
      if (existingSummary || existingMonthlyHistory) {
        throw new Error(
          "Aggregate records already exist without a migration marker. No data was changed; inspect the database before retrying"
        );
      }

      const [aggregated] = await Transaction.aggregate([
        {
          $addFields: {
            currencyAmount: {
              $round: [
                {
                  $convert: {
                    input: "$amount",
                    to: "decimal",
                    onError: 0,
                    onNull: 0,
                  },
                },
                2,
              ],
            },
            calendarYear: {
              $year: { date: "$transactionDate", timezone: "Asia/Kolkata" },
            },
            calendarMonth: {
              $month: { date: "$transactionDate", timezone: "Asia/Kolkata" },
            },
          },
        },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: "$transactionType",
                  amount: { $sum: "$currencyAmount" },
                },
              },
            ],
            months: [
              {
                $group: {
                  _id: {
                    year: "$calendarYear",
                    month: "$calendarMonth",
                    type: "$transactionType",
                  },
                  amount: { $sum: "$currencyAmount" },
                },
              },
            ],
          },
        },
      ])
        .session(session)
        .exec();

      const totalsByType = new Map(
        (aggregated?.totals || []).map((entry) => [entry._id, centsFromDecimal(entry.amount)])
      );
      const totalReceivedCents = totalsByType.get("received") || 0n;
      const totalPaidCents = totalsByType.get("paid") || 0n;
      const carryForwardCents = centsFromDecimal(
        Number(settings.balanceCarryForward || 0).toFixed(2)
      );

      await Summary.insertMany(
        [
          { ...scope, summaryType: "totalAmount", amount: decimalFromCents(totalReceivedCents - totalPaidCents + carryForwardCents) },
          { ...scope, summaryType: "totalReceived", amount: decimalFromCents(totalReceivedCents) },
          { ...scope, summaryType: "totalPaid", amount: decimalFromCents(totalPaidCents) },
        ],
        { session }
      );

      const monthlyTotals = new Map();
      for (const entry of aggregated?.months || []) {
        const { year, month, type } = entry._id;
        const key = `${year}-${month}`;
        const current = monthlyTotals.get(key) || { year, month, totalReceived: 0n, totalPaid: 0n };
        if (type === "received") current.totalReceived += centsFromDecimal(entry.amount);
        if (type === "paid") current.totalPaid += centsFromDecimal(entry.amount);
        monthlyTotals.set(key, current);
      }

      const indiaNow = new Date(Date.now() + IST_OFFSET_MS);
      const currentYear = indiaNow.getUTCFullYear();
      const currentMonth = indiaNow.getUTCMonth() + 1;
      const historyDocuments = Array.from(monthlyTotals.values()).map((entry) => ({
        ...scope,
        year: entry.year,
        month: entry.month,
        totalReceived: decimalFromCents(entry.totalReceived),
        totalPaid: decimalFromCents(entry.totalPaid),
        netAmount: decimalFromCents(entry.totalReceived - entry.totalPaid),
        isClosed: entry.year < currentYear || (entry.year === currentYear && entry.month < currentMonth),
      }));
      if (historyDocuments.length) {
        await MonthlyHistory.insertMany(historyDocuments, { session });
      }

      const savedSummaries = await Summary.find(scope).session(session);
      const summaryAmounts = new Map(
        savedSummaries.map((summary) => [summary.summaryType, summary.amount.toString()])
      );
      const expectedSummaryAmounts = new Map([
        ["totalAmount", decimalFromCents(totalReceivedCents - totalPaidCents + carryForwardCents).toString()],
        ["totalReceived", decimalFromCents(totalReceivedCents).toString()],
        ["totalPaid", decimalFromCents(totalPaidCents).toString()],
      ]);
      if (
        savedSummaries.length !== 3 ||
        Array.from(expectedSummaryAmounts).some(([type, value]) => summaryAmounts.get(type) !== value)
      ) {
        throw new Error("Summary verification failed; migration transaction was rolled back");
      }

      const savedMonths = await MonthlyHistory.find(scope).session(session);
      const savedMonthsByKey = new Map(
        savedMonths.map((entry) => [
          `${entry.year}-${entry.month}`,
          `${entry.totalReceived}|${entry.totalPaid}|${entry.netAmount}|${entry.isClosed}`,
        ])
      );
      const monthlyVerificationFailed = historyDocuments.some((entry) => {
        const key = `${entry.year}-${entry.month}`;
        const expected = `${entry.totalReceived}|${entry.totalPaid}|${entry.netAmount}|${entry.isClosed}`;
        return savedMonthsByKey.get(key) !== expected;
      });
      if (savedMonths.length !== historyDocuments.length || monthlyVerificationFailed) {
        throw new Error("Monthly-history verification failed; migration transaction was rolled back");
      }

      await MigrationMarker.create(
        [{ name: MIGRATION_NAME, ...scope }],
        { session }
      );

      migrationResult = {
        skipped: false,
        legacyTransactions: await Transaction.countDocuments().session(session),
        monthlyRecords: historyDocuments.length,
        totalReceived: decimalFromCents(totalReceivedCents).toString(),
        totalPaid: decimalFromCents(totalPaidCents).toString(),
        totalAmount: decimalFromCents(totalReceivedCents - totalPaidCents + carryForwardCents).toString(),
      };
    });

    console.log(JSON.stringify(migrationResult, null, 2));
  } finally {
    await session.endSession();
    await mongoose.disconnect();
  }
};

run().catch((error) => {
  console.error(`Migration failed: ${error.message}`);
  process.exitCode = 1;
  mongoose.disconnect();
});
