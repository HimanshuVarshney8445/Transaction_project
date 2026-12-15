const mongoose = require("mongoose");

const migrationMarkerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Settings", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MigrationMarker", migrationMarkerSchema);
