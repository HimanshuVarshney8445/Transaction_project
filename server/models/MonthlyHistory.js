const mongoose = require("mongoose");

const monthlyHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Settings", required: true },
    month: { type: Number, min: 1, max: 12, required: true },
    year: { type: Number, min: 2000, required: true },
    totalReceived: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
      default: () => mongoose.Types.Decimal128.fromString("0.00"),
    },
    totalPaid: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
      default: () => mongoose.Types.Decimal128.fromString("0.00"),
    },
    netAmount: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
      default: () => mongoose.Types.Decimal128.fromString("0.00"),
    },
    isClosed: { type: Boolean, default: false, required: true },
  },
  { timestamps: true }
);

monthlyHistorySchema.index(
  { userId: 1, shopId: 1, year: 1, month: 1 },
  { unique: true }
);

module.exports = mongoose.model("MonthlyHistory", monthlyHistorySchema);
