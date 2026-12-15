const mongoose = require("mongoose");

const summarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Settings", required: true },
    summaryType: {
      type: String,
      enum: ["totalAmount", "totalReceived", "totalPaid"],
      required: true,
    },
    amount: {
      type: mongoose.Schema.Types.Decimal128,
      required: true,
      default: () => mongoose.Types.Decimal128.fromString("0.00"),
    },
  },
  { timestamps: true }
);

summarySchema.index({ userId: 1, shopId: 1, summaryType: 1 }, { unique: true });

module.exports = mongoose.model("Summary", summarySchema);
