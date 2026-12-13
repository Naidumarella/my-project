const mongoose = require("mongoose");

const playerIdCounterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, required: true },
  },
  { versionKey: false }
);

module.exports = mongoose.model(
  "PlayerIdCounter",
  playerIdCounterSchema,
  "player_id_counters"
);
