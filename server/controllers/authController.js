const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Settings = require("../models/Settings");
const User = require("../models/User");

const getShopName = async (shopId) => {
  const settings = await Settings.findById(shopId).select("shopName");
  return settings?.shopName || "My Shop";
};

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign(
    { shopId: String(user.shopId) },
    process.env.JWT_SECRET,
    { subject: String(user._id), expiresIn: "1d" }
  );
};

const getAuthStatus = async (req, res, next) => {
  try {
    res.json({ accountExists: Boolean(await User.exists({ accountKey: "owner" })) });
  } catch (error) {
    next(error);
  }
};

const signUp = async (req, res, next) => {
  try {
    const body = req.body || {};
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const shopName = String(body.shopName || "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400);
      throw new Error("Enter a valid email address");
    }
    if (password.length < 12 || password.length > 128) {
      res.status(400);
      throw new Error("Password must be between 12 and 128 characters");
    }
    if (shopName.length > 100) {
      res.status(400);
      throw new Error("Shop name must be 100 characters or fewer");
    }
    if (await User.exists({ accountKey: "owner" })) {
      res.status(409);
      throw new Error("The owner account has already been created. Please sign in");
    }

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await new Settings().save();
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ accountKey: "owner", email, passwordHash, shopId: settings._id });
    if (shopName) {
      settings.shopName = shopName;
      await settings.save();
    }

    res.status(201).json({
      token: createToken(user),
      user: { email: user.email, shopName: settings.shopName },
    });
  } catch (error) {
    if (error.code === 11000) {
      res.status(409);
      error.message = "An owner account already exists";
    }
    next(error);
  }
};

const signIn = async (req, res, next) => {
  try {
    const body = req.body || {};
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const user = await User.findOne({ accountKey: "owner", email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401);
      throw new Error("Email or password is incorrect");
    }

    res.json({
      token: createToken(user),
      user: { email: user.email, shopName: await getShopName(user.shopId) },
    });
  } catch (error) {
    next(error);
  }
};

const getCurrentUser = async (req, res, next) => {
  try {
    res.json({
      email: req.user.email,
      shopName: await getShopName(req.user.shopId),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAuthStatus, signUp, signIn, getCurrentUser };
