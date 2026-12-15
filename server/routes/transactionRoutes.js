const express = require("express");
const router = express.Router();
const controller = require("../controllers/transactionController");

router.get("/dashboard/summary", controller.getDashboardSummary);
router.get("/monthly-summary", controller.getMonthlySummary);
router.route("/").post(controller.createTransaction).get(controller.getTransactions);
router.route("/:id").get(controller.getTransaction).delete(controller.deleteTransaction);
router.patch("/:id/sms-status", controller.updateSmsStatus);

module.exports = router;
