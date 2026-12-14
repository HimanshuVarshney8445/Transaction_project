const Transaction = require("../models/Transaction");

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
    const { transactionType, personName, amount, description, recordedBy } = req.body;
    if (!["received", "paid"].includes(transactionType)) {
      res.status(400);
      throw new Error("Choose a valid transaction type");
    }
    if (!personName?.trim() || !description?.trim()) {
      res.status(400);
      throw new Error("Name and description are required");
    }
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      res.status(400);
      throw new Error("Amount must be greater than zero");
    }
    const transaction = await Transaction.create({
      transactionType,
      personName: personName.trim(),
      amount: Number(amount),
      description: description.trim(),
      recordedBy: recordedBy?.trim() || "",
      transactionDate: new Date(),
    });
    res.status(201).json(transaction);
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

module.exports = {
  createTransaction,
  getTransactions,
  getTransaction,
  updateSmsStatus,
  deleteTransaction,
  getDashboardSummary,
};
