const express = require("express");
const controller = require("../controllers/transactionController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);
router.get("/dashboard/summary", controller.getDashboardSummary);
router.get("/monthly-summary", controller.getMonthlyHistory);
router.post("/", controller.createTransaction);

module.exports = router;
