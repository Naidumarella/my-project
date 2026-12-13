const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const {
  createTournament,
  getAllTournaments,
  updateTournament,
  deleteTournament,
  getPlayerTournaments,
  getParentTournaments,
  getCoachTournaments,
} = require("../controllers/tournamentController");

router.get("/", getAllTournaments);

router.post("/admin", protect, createTournament);
router.put("/admin/:id", protect, updateTournament);
router.delete("/admin/:id", protect, deleteTournament);

router.get("/player", protect, getPlayerTournaments);
router.get("/parent", protect, getParentTournaments);
router.get("/coach", protect, getCoachTournaments);

module.exports = router;