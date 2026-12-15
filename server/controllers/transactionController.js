const Transaction = require("../models/Transaction");
const Settings = require("../models/Settings");

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const getIstMonthStart = (monthOffset = 0) => {
  const indiaNow = new Date(Date.now() + IST_OFFSET_MS);
  return new Date(
    Date.UTC(indiaNow.getUTCFullYear(), indiaNow.getUTCMonth() + monthOffset, 1) - IST_OFFSET_MS
  );
};

const ensureMonthlyRetention = async () => {
  const cutoff = getIstMonthStart(-11);
  let settings = await Settings.findOne();
  if (!settings) settings = await Settings.create({});

  const previousCutoff = settings.balanceRetentionCutoff;
  if (!previousCutoff || previousCutoff.getTime() !== cutoff.getTime()) {
    const expiredRange = { $lt: cutoff };
    if (previousCutoff) expiredRange.$gte = previousCutoff;
    const [expiredTotals] = await Transaction.aggregate([
      { $match: { transactionDate: expiredRange } },
      {
        $group: {
          _id: null,
          received: {
            $sum: { $cond: [{ $eq: ["$transactionType", "received"] }, "$amount", 0] },
          },
          paid: {
            $sum: { $cond: [{ $eq: ["$transactionType", "paid"] }, "$amount", 0] },
          },
        },
      },
    ]);

    const updated = await Settings.updateOne(
      { _id: settings._id, balanceRetentionCutoff: previousCutoff || null },
      {
        $inc: {
          balanceCarryForward: (expiredTotals?.received || 0) - (expiredTotals?.paid || 0),
        },
        $set: { balanceRetentionCutoff: cutoff },
      }
    );
    if (updated.matchedCount === 0) {
      settings = await Settings.findById(settings._id);
      if (!settings?.balanceRetentionCutoff || settings.balanceRetentionCutoff < cutoff) {
        throw new Error("Unable to safely update the balance retention window");
      }
    }
  }

  await Transaction.deleteMany({ transactionDate: { $lt: cutoff } });
  settings = await Settings.findById(settings._id);
  return { settings, cutoff };
};

const getCurrentBalance = async (settings, cutoff) => {
  const [activeTotals] = await Transaction.aggregate([
    { $match: { transactionDate: { $gte: cutoff } } },
    {
      $group: {
        _id: null,
        received: {
          $sum: { $cond: [{ $eq: ["$transactionType", "received"] }, "$amount", 0] },
        },
        paid: {
          $sum: { $cond: [{ $eq: ["$transactionType", "paid"] }, "$amount", 0] },
        },
      },
    },
  ]);
  return (settings.balanceCarryForward || 0) +
    (activeTotals?.received || 0) - (activeTotals?.paid || 0);
};

const istStartAndEnd = () => {
  const now = new Date();
  const ist = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
  ist.setUTCHours(0, 0, 0, 0);
  return {
    start: new Date(ist.getTime() - (5.5 * 60 * 60 * 1000)),
    end: new Date(ist.getTime() - (5.5 * 60 * 60 * 1000) + 24 * 60 * 60 * 1000),
  };
};

const createTransaction = async (req, res, next) => {
  try {
    const { transactionType, amount } = req.body;
    if (!["received", "paid"].includes(transactionType)) {
      res.status(400);
      throw new Error("Choose a valid transaction type");
    }
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      res.status(400);
      throw new Error("Amount must be greater than zero");
    }
    const { settings, cutoff } = await ensureMonthlyRetention();
    const transaction = await Transaction.create({
      transactionType,
      amount: Number(amount),
      transactionDate: new Date(),
    });
    const totalBalance = await getCurrentBalance(settings, cutoff);
    res.status(201).json({ ...transaction.toObject(), totalBalance });
  } catch (error) {
    next(error);
  }
};

const getTransactions = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const search = String(req.query.search || "").trim();
    const type = req.query.type;
    const date = req.query.date;
    const sort = req.query.sort === "oldest" ? 1 : -1;
    const filter = {};
    if (search) filter.personName = { $regex: search, $options: "i" };
    if (["received", "paid"].includes(type)) filter.transactionType = type;
    if (date) {
      const selected = new Date(`${date}T00:00:00+05:30`);
      if (!Number.isNaN(selected.getTime())) {
        filter.transactionDate = { $gte: selected, $lt: new Date(selected.getTime() + 86400000) };
      }
    }
    const [items, total] = await Promise.all([
      Transaction.find(filter).sort({ transactionDate: sort }).skip((page - 1) * limit).limit(limit),
      Transaction.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

const getTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      res.status(404);
      throw new Error("Transaction not found");
    }
    res.json(transaction);
  } catch (error) {
    next(error);
  }
};

const updateSmsStatus = async (req, res, next) => {
  try {
    const allowed = ["not_started", "pending_confirmation", "marked_sent"];
    if (!allowed.includes(req.body.smsStatus)) {
      res.status(400);
      throw new Error("Invalid SMS status");
    }
    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { smsStatus: req.body.smsStatus },
      { new: true, runValidators: true }
    );
    if (!transaction) {
      res.status(404);
      throw new Error("Transaction not found");
    }
    res.json(transaction);
  } catch (error) {
    next(error);
  }
};

const deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findByIdAndDelete(req.params.id);
    if (!transaction) {
      res.status(404);
      throw new Error("Transaction not found");
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const getDashboardSummary = async (req, res, next) => {
  try {
    await ensureMonthlyRetention();
    const { start, end } = istStartAndEnd();
    const transactions = await Transaction.find({ transactionDate: { $gte: start, $lt: end } });
    const received = transactions
      .filter((item) => item.transactionType === "received")
      .reduce((sum, item) => sum + item.amount, 0);
    const paid = transactions
      .filter((item) => item.transactionType === "paid")
      .reduce((sum, item) => sum + item.amount, 0);
    const recent = await Transaction.find().sort({ transactionDate: -1 }).limit(8);
    res.json({ received, paid, net: received - paid, count: transactions.length, recent });
  } catch (error) {
    next(error);
  }
};

const getMonthlySummary = async (req, res, next) => {
  try {
    const { cutoff } = await ensureMonthlyRetention();
    const end = getIstMonthStart(1);
    const totals = await Transaction.aggregate([
      { $match: { transactionDate: { $gte: cutoff, $lt: end } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$transactionDate",
              timezone: "Asia/Kolkata",
            },
          },
          received: {
            $sum: { $cond: [{ $eq: ["$transactionType", "received"] }, "$amount", 0] },
          },
          paid: {
            $sum: { $cond: [{ $eq: ["$transactionType", "paid"] }, "$amount", 0] },
          },
        },
      },
    ]);
    const totalsByMonth = new Map(totals.map((entry) => [entry._id, entry]));
    const months = [];
    for (let offset = -11; offset <= 0; offset += 1) {
      const monthDate = new Date(Date.now() + IST_OFFSET_MS);
      monthDate.setUTCDate(1);
      monthDate.setUTCHours(0, 0, 0, 0);
      monthDate.setUTCMonth(monthDate.getUTCMonth() + offset);
      const month = `${monthDate.getUTCFullYear()}-${String(monthDate.getUTCMonth() + 1).padStart(2, "0")}`;
      const total = totalsByMonth.get(month);
      months.push({
        month,
        received: total?.received || 0,
        paid: total?.paid || 0,
      });
    }
    res.json({ months: months.reverse() });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  getTransaction,
  updateSmsStatus,
  deleteTransaction,
  getDashboardSummary,
  getMonthlySummary,
};
