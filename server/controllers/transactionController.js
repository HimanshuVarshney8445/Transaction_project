const crypto = require("crypto");
const mongoose = require("mongoose");
const IdempotencyKey = require("../models/IdempotencyKey");
const MonthlyHistory = require("../models/MonthlyHistory");
const Summary = require("../models/Summary");
const { normalizeAmount } = require("../utils/currency");

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const ZERO = mongoose.Types.Decimal128.fromString("0.00");

const currentIndiaMonth = () => {
  const indiaNow = new Date(Date.now() + IST_OFFSET_MS);
  return { year: indiaNow.getUTCFullYear(), month: indiaNow.getUTCMonth() + 1 };
};

const closePastMonths = (scope, year, month) => MonthlyHistory.updateMany(
  {
    ...scope,
    isClosed: false,
    $or: [{ year: { $lt: year } }, { year, month: { $lt: month } }],
  },
  { $set: { isClosed: true } }
);

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const decimalString = (value) => value?.toString() || "0.00";

const getRecentCalendarMonths = (year, month) => {
  const months = [];
  for (let offset = 0; offset < 12; offset += 1) {
    const date = new Date(Date.UTC(year, month - 1 - offset, 1));
    months.push({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 });
  }
  return months;
};

const runTransactionWithDuplicateRetry = async (operation) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      return await session.withTransaction(() => operation(session));
    } catch (error) {
      if (error.code !== 11000 || attempt === 2) throw error;
    } finally {
      await session.endSession();
    }
    await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
  }
  throw new Error("Unable to apply transaction after retrying duplicate writes");
};

const getMonthlyHistory = async (req, res, next) => {
  try {
    const scope = { userId: req.user._id, shopId: req.user.shopId };
    const { year, month } = currentIndiaMonth();
    await closePastMonths(scope, year, month);
    const recentMonths = getRecentCalendarMonths(year, month);
    const firstMonth = recentMonths[recentMonths.length - 1];
    const records = await MonthlyHistory.find({
      ...scope,
      $and: [
        {
          $or: [
            { year: { $gt: firstMonth.year } },
            { year: firstMonth.year, month: { $gte: firstMonth.month } },
          ],
        },
        {
          $or: [
            { year: { $lt: year } },
            { year, month: { $lte: month } },
          ],
        },
      ],
    }).lean();
    const recordsByMonth = new Map(
      records.map((item) => [`${item.year}-${item.month}`, item])
    );

    res.json({
      months: recentMonths.map(({ year: monthYear, month: monthNumber }) => {
        const item = recordsByMonth.get(`${monthYear}-${monthNumber}`);
        return {
          year: monthYear,
          month: monthNumber,
          totalReceived: decimalString(item?.totalReceived),
          totalPaid: decimalString(item?.totalPaid),
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

const getDashboardSummary = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const scope = { userId: req.user._id, shopId: req.user.shopId };
    const { year, month } = currentIndiaMonth();
    await closePastMonths(scope, year, month);

    const summary = await session.withTransaction(async () => {
      const totalAmount = await Summary.findOne({ ...scope, summaryType: "totalAmount" })
        .select("amount")
        .session(session)
        .lean();
      const currentMonth = await MonthlyHistory.findOne({ ...scope, year, month })
        .session(session)
        .lean();
      return {
        totalAmount: decimalString(totalAmount?.amount),
        monthReceived: decimalString(currentMonth?.totalReceived),
        monthPaid: decimalString(currentMonth?.totalPaid),
      };
    }, { readConcern: { level: "snapshot" } });
    res.json(summary);
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

const createTransaction = async (req, res, next) => {
  try {
    const body = req.body || {};
    const { transactionType } = body;
    if (!["received", "paid"].includes(transactionType)) {
      throw createHttpError(400, "Choose a valid transaction type");
    }

    let amount;
    try {
      amount = normalizeAmount(body.amount);
    } catch (error) {
      throw createHttpError(400, error.message);
    }

    const key = String(req.get("Idempotency-Key") || "").trim();
    if (key.length < 16 || key.length > 128) {
      throw createHttpError(400, "A valid Idempotency-Key header is required");
    }
    const requestHash = crypto
      .createHash("sha256")
      .update(`${transactionType}:${amount.string}`)
      .digest("hex");
    const scope = { userId: req.user._id, shopId: req.user.shopId };
    const { year, month } = currentIndiaMonth();
    const received = transactionType === "received";
    const signedAmount = received
      ? amount.decimal
      : mongoose.Types.Decimal128.fromString(`-${amount.string}`);
    const transactionDate = new Date();
    const result = await runTransactionWithDuplicateRetry(async (session) => {
      const priorSubmission = await IdempotencyKey.findOne({ ...scope, key }).session(session);
      if (priorSubmission) {
        if (priorSubmission.requestHash !== requestHash) {
          throw createHttpError(409, "This idempotency key was already used for a different amount");
        }
        return { duplicate: true };
      }

      await MonthlyHistory.updateMany(
        {
          ...scope,
          isClosed: false,
          $or: [{ year: { $lt: year } }, { year, month: { $lt: month } }],
        },
        { $set: { isClosed: true } },
        { session }
      );

      const currentHistory = await MonthlyHistory.findOne({ ...scope, year, month }).session(session);
      if (currentHistory?.isClosed) {
        throw createHttpError(409, "The current month's record is closed and cannot be changed");
      }

      const summaryUpdates = [
        {
          summaryType: "totalAmount",
          amount: signedAmount,
        },
        {
          summaryType: "totalReceived",
          amount: received ? amount.decimal : ZERO,
        },
        {
          summaryType: "totalPaid",
          amount: received ? ZERO : amount.decimal,
        },
      ];
      let totalBalance = "0.00";
      for (const update of summaryUpdates) {
        const summary = await Summary.findOneAndUpdate(
          { ...scope, summaryType: update.summaryType },
          {
            $inc: { amount: update.amount },
            $setOnInsert: { ...scope, summaryType: update.summaryType },
          },
          { new: true, upsert: true, session, setDefaultsOnInsert: true }
        );
        if (update.summaryType === "totalAmount") {
          totalBalance = decimalString(summary.amount);
        }
      }

      const historyIncrement = {
        totalReceived: received ? amount.decimal : ZERO,
        totalPaid: received ? ZERO : amount.decimal,
        netAmount: signedAmount,
      };
      await MonthlyHistory.findOneAndUpdate(
        { ...scope, year, month, isClosed: false },
        {
          $inc: historyIncrement,
          $setOnInsert: { ...scope, year, month, isClosed: false },
        },
        { new: true, upsert: true, session, setDefaultsOnInsert: true }
      );

      await IdempotencyKey.create(
        [{ ...scope, key, requestHash }],
        { session }
      );

      return {
        transactionType,
        amount: amount.string,
        transactionDate,
        totalBalance,
        duplicate: false,
      };
    });

    res.status(result.duplicate ? 200 : 201).json(result);
  } catch (error) {
    if (
      error.code === 20 ||
      String(error.message).includes("Transaction numbers are only allowed")
    ) {
      error.statusCode = 503;
      error.message = "MongoDB transactions are required; configure MongoDB as a replica set";
    }
    next(error);
  }
};

module.exports = {
  createTransaction,
  getDashboardSummary,
  getMonthlyHistory,
  getRecentCalendarMonths,
};
