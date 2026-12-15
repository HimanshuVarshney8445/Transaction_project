const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    scopeKey: { type: String, unique: true, sparse: true, default: "primary" },
    shopName: { type: String, trim: true, default: "My Shop", maxlength: 100 },
    ownerPhone: { type: String, trim: true, default: "" },
    smsTemplate: { type: String, trim: true, default: "", maxlength: 500 },
    balanceCarryForward: { type: Number, default: 0 },
    balanceRetentionCutoff: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);
