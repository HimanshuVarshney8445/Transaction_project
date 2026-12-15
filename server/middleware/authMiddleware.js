const jwt = require("jsonwebtoken");
const User = require("../models/User");

const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token || !process.env.JWT_SECRET) {
      res.status(401);
      throw new Error("Please sign in to continue");
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select("_id email shopId");
    if (!user || String(user.shopId) !== String(payload.shopId)) {
      res.status(401);
      throw new Error("Your session is no longer valid. Please sign in again");
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      res.status(401);
      return next(new Error("Your session is invalid or expired. Please sign in again"));
    }
    next(error);
  }
};

module.exports = { requireAuth };
