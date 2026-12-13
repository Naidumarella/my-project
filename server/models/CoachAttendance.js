const mongoose = require("mongoose");

const coachAttendanceSchema = new mongoose.Schema(
  {
    coachEmail: { type: String, required: true, lowercase: true, trim: true },
    date: { type: String, required: true },
    status: { type: String, enum: ["Present", "Absent"], required: true },
    session: { type: String, default: "Morning" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CoachAttendance", coachAttendanceSchema); 