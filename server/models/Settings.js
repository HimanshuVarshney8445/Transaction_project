const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    shopName: { type: String, trim: true, default: "My Shop", maxlength: 100 },
    ownerPhone: { type: String, trim: true, default: "" },
    smsTemplate: { type: String, trim: true, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);
