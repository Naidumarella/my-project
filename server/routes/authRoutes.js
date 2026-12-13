const express = require("express");
const router = express.Router();

const {
  issuePlayerId,
  registerUser,
  loginUser,
} = require("../controllers/authController");

router.get("/player-id", issuePlayerId);
router.post("/register", registerUser);
router.post("/login", loginUser);

module.exports = router;