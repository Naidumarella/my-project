const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getMyProfile,
   updateMyProfile,
  getAllPlayers,
  getAllParents,
  getAllCoaches,
  getPlayerById,
  deleteUserById,
  findChildByParent,
  adminCreatePlayer,
  adminCreateCoach,
 adminCreateParent,
assignCoachesToPlayer,
  getCoachAttendance,
  markCoachAttendance,
  markPlayerAttendanceByCoach,
  getPlayerAttendance,
  updatePlayerFee,
  parentPayFee,
  getFeeHistory,
  sendFeeReminder,
  markNotificationAsRead,
  updatePerformance,
  blockUserById,
} = require("../controllers/userController");

// PUBLIC
router.post("/find-child", findChildByParent);
router.get("/coaches", getAllCoaches);

// PROTECTED
router.get("/me", protect, getMyProfile);
router.put("/me", protect, updateMyProfile);
router.get("/players", protect, getAllPlayers);
router.get("/parents", protect, getAllParents);
router.get("/player-attendance", protect, getPlayerAttendance);
router.get("/coach-attendance", protect, getCoachAttendance);
router.get("/fee-history", protect, getFeeHistory);
router.get("/player/:id", protect, getPlayerById);

// ADMIN
router.post("/admin/player", protect, adminCreatePlayer);
router.post("/admin/coach", protect, adminCreateCoach);
router.post("/admin/parent", protect, adminCreateParent);
router.put("/admin/assign-coaches/:playerId", protect, assignCoachesToPlayer);
router.post("/admin/coach-attendance", protect, markCoachAttendance);
router.post("/admin/player-attendance", protect, markPlayerAttendanceByCoach);
router.put("/admin/fee/:playerId", protect, updatePlayerFee);
router.post("/admin/fee-reminder/:playerId", protect, sendFeeReminder);
router.put("/admin/update-performance/:id", protect, updatePerformance);

// PARENT
router.post("/parent/pay-fee/:playerId", protect, parentPayFee);

// NOTIFICATION
router.put("/notification/:notificationId/read", protect, markNotificationAsRead);

router.put("/block/:id", protect, blockUserById);
// DELETE
router.delete("/:id", protect, deleteUserById);

module.exports = router;