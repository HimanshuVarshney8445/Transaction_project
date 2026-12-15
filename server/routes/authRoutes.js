const express = require("express");
const controller = require("../controllers/authController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/status", controller.getAuthStatus);
router.post("/signup", controller.signUp);
router.post("/login", controller.signIn);
router.get("/me", requireAuth, controller.getCurrentUser);

module.exports = router;
