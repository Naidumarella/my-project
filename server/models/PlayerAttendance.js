const mongoose = require("mongoose");

const playerAttendanceSchema = new mongoose.Schema(
  {
    playerId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    coachEmail: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },
    date: {
      type: String,
      required: true,
    },
    session: {
      type: String,
      default: "Morning",
    },
    status: {
      type: String,
      enum: ["Present", "Absent"],
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PlayerAttendance", playerAttendanceSchema);