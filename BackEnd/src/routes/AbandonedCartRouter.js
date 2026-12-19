const express = require("express");
const router = express.Router();
const AbandonedCartController = require("../controllers/AbandonedCartController");
const { authenticateToken, authorizeRole } = require("../middleware/authMiddleware");

router.get("/", authenticateToken, authorizeRole(["admin"]), AbandonedCartController.handleGetAbandonedCarts);

module.exports = router;
