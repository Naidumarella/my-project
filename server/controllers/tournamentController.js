const Tournament = require("../models/Tournament");
const User = require("../models/User");

const normalizeCategory = (value = "") =>
  value.toString().trim().toUpperCase().replace(/\s+/g, "");

const normalizeEmail = (value = "") => value.toLowerCase().trim();
const normalizePhone = (value = "") => value.toString().trim();
const normalizePlayerId = (value = "") => value.toUpperCase().trim();

const createTournament = async (req, res) => {
  try {
    const {
      tournamentName,
      location,
      startDate,
      endDate,
      category,
      status,
      entryFee,
      cashPrize,
      description,
    } = req.body;

    if (!tournamentName || !location || !startDate || !endDate || !category) {
      return res.status(400).json({ message: "Please fill all required fields." });
    }

    const normalizedCategory = normalizeCategory(category);

    const players = await User.find({ role: "player" }).select(
      "playerId fullName ageCategory parentName parentEmail parentPhone assignedCoaches"
    );

    const eligiblePlayers = players
      .filter(
        (player) => normalizeCategory(player.ageCategory) === normalizedCategory
      )
      .map((player) => ({
        playerId: player.playerId || "",
        fullName: player.fullName || "",
        ageCategory: player.ageCategory || "",
        parentName: player.parentName || "",
        parentEmail: player.parentEmail || "",
        parentPhone: player.parentPhone || "",
        assignedCoaches: player.assignedCoaches || [],
      }));

    const tournament = await Tournament.create({
      tournamentName: tournamentName.trim(),
      location: location.trim(),
      startDate,
      endDate,
      category: category.trim(),
      status: (status || "Upcoming").trim(),
      entryFee: Number(entryFee || 0),
      cashPrize: Number(cashPrize || 0),
      description: description?.trim() || "",
      eligiblePlayers,
    });

    res.status(201).json({
      message: "Tournament created successfully ✅",
      tournament,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getAllTournaments = async (req, res) => {
  try {
    const tournaments = await Tournament.find().sort({ createdAt: -1 });
    res.status(200).json(tournaments);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const updateTournament = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      tournamentName,
      location,
      startDate,
      endDate,
      category,
      status,
      entryFee,
      cashPrize,
      description,
    } = req.body;

    const tournament = await Tournament.findById(id);

    if (!tournament) {
      return res.status(404).json({ message: "Tournament not found" });
    }

    const normalizedCategory = normalizeCategory(category);

    const players = await User.find({ role: "player" }).select(
      "playerId fullName ageCategory parentName parentEmail parentPhone assignedCoaches"
    );

    const eligiblePlayers = players
      .filter(
        (player) => normalizeCategory(player.ageCategory) === normalizedCategory
      )
      .map((player) => ({
        playerId: player.playerId || "",
        fullName: player.fullName || "",
        ageCategory: player.ageCategory || "",
        parentName: player.parentName || "",
        parentEmail: player.parentEmail || "",
        parentPhone: player.parentPhone || "",
        assignedCoaches: player.assignedCoaches || [],
      }));

    tournament.tournamentName = tournamentName.trim();
    tournament.location = location.trim();
    tournament.startDate = startDate;
    tournament.endDate = endDate;
    tournament.category = category.trim();
    tournament.status = (status || "Upcoming").trim();
    tournament.entryFee = Number(entryFee || 0);
    tournament.cashPrize = Number(cashPrize || 0);
    tournament.description = description?.trim() || "";
    tournament.eligiblePlayers = eligiblePlayers;

    await tournament.save();

    res.status(200).json({
      message: "Tournament updated successfully ✅",
      tournament,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const deleteTournament = async (req, res) => {
  try {
    const { id } = req.params;
    await Tournament.findByIdAndDelete(id);
    res.status(200).json({ message: "Tournament deleted successfully ✅" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getPlayerTournaments = async (req, res) => {
  try {
    const player = await User.findById(req.user.id).select(
      "role playerId fullName ageCategory"
    );

    if (!player || player.role !== "player") {
      return res.status(403).json({ message: "Player access only" });
    }

    const tournaments = await Tournament.find({
      "eligiblePlayers.playerId": player.playerId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      player,
      notifications: tournaments.map((t) => ({
        _id: t._id,
        title: `Tournament Notification - ${t.tournamentName}`,
        message: `${t.category} category tournament is available for you at ${t.location}.`,
        startDate: t.startDate,
        endDate: t.endDate,
        status: t.status,
      })),
      tournaments,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getParentTournaments = async (req, res) => {
  try {
    const parent = await User.findById(req.user.id).select(
      "role email phone childPlayerId fullName"
    );

    if (!parent || parent.role !== "parent") {
      return res.status(403).json({ message: "Parent access only" });
    }

    const parentEmail = normalizeEmail(parent.email);
    const parentPhone = normalizePhone(parent.phone);
    const childPlayerId = normalizePlayerId(parent.childPlayerId);

    const child = await User.findOne({
      role: "player",
      $or: [
        ...(childPlayerId ? [{ playerId: childPlayerId }] : []),
        ...(parentEmail ? [{ parentEmail: parentEmail }] : []),
        ...(parentPhone ? [{ parentPhone: parentPhone }] : []),
      ],
    }).select("playerId fullName ageCategory parentEmail parentPhone");

    if (!child) {
      return res.status(200).json({
        child: null,
        notifications: [],
        tournaments: [],
      });
    }

    const tournaments = await Tournament.find({
      "eligiblePlayers.playerId": child.playerId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      child,
      notifications: tournaments.map((t) => ({
        _id: t._id,
        title: `Tournament Notification - ${t.tournamentName}`,
        message: `${child.fullName} is eligible for ${t.category} tournament at ${t.location}.`,
        startDate: t.startDate,
        endDate: t.endDate,
        status: t.status,
      })),
      tournaments,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getCoachTournaments = async (req, res) => {
  try {
    const coach = await User.findById(req.user.id).select("role email fullName");

    if (!coach || coach.role !== "coach") {
      return res.status(403).json({ message: "Coach access only" });
    }

    const assignedPlayers = await User.find({
      role: "player",
      assignedCoaches: coach.email,
    }).select(
      "playerId fullName ageCategory profilePhoto parentName parentEmail parentPhone"
    );

    const assignedPlayerIds = assignedPlayers.map((player) => player.playerId);

    const tournaments = await Tournament.find({
      "eligiblePlayers.playerId": { $in: assignedPlayerIds },
    }).sort({ createdAt: -1 });

    const eligibleAssignedPlayers = assignedPlayers.filter((player) =>
      tournaments.some((t) =>
        t.eligiblePlayers.some((ep) => ep.playerId === player.playerId)
      )
    );

    const notifications = tournaments.map((t) => {
      const eligibleStudents = t.eligiblePlayers.filter((ep) =>
        assignedPlayerIds.includes(ep.playerId)
      );

      return {
        _id: t._id,
        title: `Tournament Notification - ${t.tournamentName}`,
        message: `${eligibleStudents.length} assigned eligible students available for ${t.category} tournament.`,
        startDate: t.startDate,
        endDate: t.endDate,
        status: t.status,
        eligibleStudents,
      };
    });

    res.status(200).json({
      coach: {
        fullName: coach.fullName,
        email: coach.email,
      },
      eligibleAssignedPlayers,
      notifications,
      tournaments,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  createTournament,
  getAllTournaments,
  updateTournament,
  deleteTournament,
  getPlayerTournaments,
  getParentTournaments,
  getCoachTournaments,
};