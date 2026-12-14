const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    transactionType: { type: String, enum: ["received", "paid"], required: true },
    personName: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01 },
    description: { type: String, required: true, trim: true, maxlength: 300 },
    transactionDate: { type: Date, default: Date.now },
    recordedBy: { type: String, trim: true, maxlength: 100, default: "" },
    smsStatus: {
      type: String,
      enum: ["not_started", "pending_confirmation", "marked_sent"],
      default: "not_started",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
