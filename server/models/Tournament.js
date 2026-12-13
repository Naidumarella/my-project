const mongoose = require("mongoose");

const tournamentSchema = new mongoose.Schema(
  {
    tournamentName: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    startDate: {
      type: String,
      required: true,
    },
    endDate: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      default: "Upcoming",
      trim: true,
    },
    entryFee: {
      type: Number,
      default: 0,
    },
    cashPrize: {
      type: Number,
      default: 0,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    eligiblePlayers: [
      {
        playerId: String,
        fullName: String,
        ageCategory: String,
        parentName: String,
        parentEmail: String,
        parentPhone: String,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Tournament", tournamentSchema);