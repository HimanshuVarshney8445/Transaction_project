const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    accountKey: { type: String, required: true, unique: true, default: "owner" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    shopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Settings",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
