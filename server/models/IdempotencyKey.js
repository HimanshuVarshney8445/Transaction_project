const mongoose = require("mongoose");

const idempotencyKeySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Settings", required: true },
    key: { type: String, required: true },
    requestHash: { type: String, required: true },
  },
  { timestamps: true }
);

idempotencyKeySchema.index({ userId: 1, shopId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("IdempotencyKey", idempotencyKeySchema);
