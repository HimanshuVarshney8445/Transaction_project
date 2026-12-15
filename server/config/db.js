const mongoose = require("mongoose");
const Summary = require("../models/Summary");
const MonthlyHistory = require("../models/MonthlyHistory");
const IdempotencyKey = require("../models/IdempotencyKey");
const MigrationMarker = require("../models/MigrationMarker");
const User = require("../models/User");
const Settings = require("../models/Settings");

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  await mongoose.connect(uri);
  await Promise.all([
    Summary.init(),
    MonthlyHistory.init(),
    IdempotencyKey.init(),
    MigrationMarker.init(),
    User.init(),
    Settings.init(),
  ]);
  console.log("MongoDB connected");
};

module.exports = connectDB;
