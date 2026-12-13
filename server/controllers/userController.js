const User = require("../models/User");
const CoachAttendance = require("../models/CoachAttendance");
const PlayerAttendance = require("../models/PlayerAttendance");
const FeePayment = require("../models/FeePayment");
const bcrypt = require("bcryptjs");

// ================= HELPERS =================
const normalizeText = (value = "") =>
  value.toString().trim().toLowerCase().replace(/\s+/g, " ");

const buildCoachDetail = (coach) => ({
  name: coach.fullName || "",
  email: coach.email || "",
  role: coach.coachRole || "Coach",
  time: coach.time || "Not Set",
});

const findMatchingCoachesForPlayerRole = async (playerRole = "") => {
  const coaches = await User.find({ role: "coach" }).select(
    "fullName email coachRole time"
  );

  if (!coaches.length) return [];

  const role = normalizeText(playerRole);

  if (role.includes("all rounder") || role.includes("allrounder")) {
    const battingCoach = coaches.find((coach) =>
      normalizeText(coach.coachRole).includes("bat")
    );

    const bowlingCoach = coaches.find((coach) =>
      normalizeText(coach.coachRole).includes("bowl")
    );

    const result = [];
    if (battingCoach) result.push(battingCoach);
    if (
      bowlingCoach &&
      !result.some((coach) => coach.email === bowlingCoach.email)
    ) {
      result.push(bowlingCoach);
    }

    return result;
  }

  if (role.includes("batsman")) {
    return coaches
      .filter((coach) => normalizeText(coach.coachRole).includes("bat"))
      .slice(0, 1);
  }

  if (role.includes("bowler")) {
    return coaches
      .filter((coach) => normalizeText(coach.coachRole).includes("bowl"))
      .slice(0, 1);
  }

  if (role.includes("wicket") || role.includes("keeper")) {
    const wicketCoach = coaches.find((coach) =>
      normalizeText(coach.coachRole).includes("wicket")
    );

    if (wicketCoach) return [wicketCoach];

    const battingCoach = coaches.find((coach) =>
      normalizeText(coach.coachRole).includes("bat")
    );

    return battingCoach ? [battingCoach] : [];
  }

  return coaches.slice(0, 1);
};

// ================= NEW SAFE UPDATE =================
const ensureAllRounderCoaches = async (playerDoc) => {
  try {
    if (!playerDoc || playerDoc.role !== "player") return playerDoc;

    const normalizedRole = normalizeText(playerDoc.playerRole);
    if (
      !normalizedRole.includes("all rounder") &&
      !normalizedRole.includes("allrounder")
    ) {
      return playerDoc;
    }

    const assignedEmails = Array.isArray(playerDoc.assignedCoaches)
      ? playerDoc.assignedCoaches.map((email) => email?.toLowerCase()).filter(Boolean)
      : [];

    const assignedDetails = Array.isArray(playerDoc.assignedCoachDetails)
      ? playerDoc.assignedCoachDetails
      : [];

    const hasBattingCoach = assignedDetails.some((coach) =>
      normalizeText(coach?.role).includes("bat")
    );

    const hasBowlingCoach = assignedDetails.some((coach) =>
      normalizeText(coach?.role).includes("bowl")
    );

    if (hasBattingCoach && hasBowlingCoach) {
      return playerDoc;
    }

    const allCoaches = await User.find({ role: "coach" }).select(
      "fullName email coachRole time"
    );

    let changed = false;

    if (!hasBattingCoach) {
      const battingCoach = allCoaches.find(
        (coach) =>
          normalizeText(coach.coachRole).includes("bat") &&
          !assignedEmails.includes(coach.email?.toLowerCase())
      );

      if (battingCoach) {
        playerDoc.assignedCoaches = [...assignedEmails, battingCoach.email];
        playerDoc.assignedCoachDetails = [
          ...assignedDetails,
          buildCoachDetail(battingCoach),
        ];
        assignedEmails.push(battingCoach.email?.toLowerCase());
        assignedDetails.push(buildCoachDetail(battingCoach));
        changed = true;
      }
    }

    if (!hasBowlingCoach) {
      const bowlingCoach = allCoaches.find(
        (coach) =>
          normalizeText(coach.coachRole).includes("bowl") &&
          !assignedEmails.includes(coach.email?.toLowerCase())
      );

      if (bowlingCoach) {
        playerDoc.assignedCoaches = [
          ...(playerDoc.assignedCoaches || []),
          bowlingCoach.email,
        ];
        playerDoc.assignedCoachDetails = [
          ...(playerDoc.assignedCoachDetails || []),
          buildCoachDetail(bowlingCoach),
        ];
        changed = true;
      }
    }

    if (changed) {
      await playerDoc.save();
    }

    return playerDoc;
  } catch {
    return playerDoc;
  }
};

// ================= PROFILE =================
const getMyProfile = async (req, res) => {
  try {
    let user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "player") {
      user = await ensureAllRounderCoaches(user);

      const assignedCoachDetails = Array.isArray(user.assignedCoachDetails)
        ? user.assignedCoachDetails.filter((coach) => coach?.email)
        : [];

      const updatedUser = {
        ...user.toObject(),
        assignedCoachDetails,
      };

      return res.status(200).json(updatedUser);
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= USERS =================
const getAllPlayers = async (req, res) => {
  try {
const players = await User.find({ role: "player", isBlocked: { $ne: true } }).select("-password");
    res.status(200).json(players);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getAllParents = async (req, res) => {
  try {
 const parents = await User.find({ role: "parent", isBlocked: { $ne: true } }).select("-password");
    res.status(200).json(parents);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getAllCoaches = async (req, res) => {
  try {
    const coaches = await User.find({ role: "coach", isBlocked: { $ne: true } }).select("-password");
    res.status(200).json(coaches);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getPlayerById = async (req, res) => {
  try {
    const player = await User.findById(req.params.id).select("-password");

    if (!player || player.role !== "player") {
      return res.status(404).json({ message: "Player not found" });
    }

    res.status(200).json(player);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= DELETE =================
const deleteUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await User.findByIdAndDelete(req.params.id);

    if (user.role === "player" && user.playerId) {
      await PlayerAttendance.deleteMany({ playerId: user.playerId });
      await FeePayment.deleteMany({ playerId: user.playerId });
    }

    if (user.role === "coach" && user.email) {
      await CoachAttendance.deleteMany({
        coachEmail: user.email.toLowerCase(),
      });

      const players = await User.find({ role: "player" });

      for (const player of players) {
        player.assignedCoaches =
          player.assignedCoaches?.filter(
            (email) => email !== user.email.toLowerCase()
          ) || [];

        player.assignedCoachDetails =
          player.assignedCoachDetails?.filter(
            (coach) => coach.email !== user.email.toLowerCase()
          ) || [];

        await player.save();
      }
    }

    res.status(200).json({ message: "User deleted successfully ✅" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
const blockUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.isBlocked = true;
    await user.save();

    res.status(200).json({ message: "User blocked successfully ✅" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= FIND CHILD =================
const findChildByParent = async (req, res) => {
  try {
    const { email, phone } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ message: "Email or phone required" });
    }

    const orConditions = [];

    if (email) {
      orConditions.push({ parentEmail: email.toLowerCase().trim() });
    }

    if (phone) {
      orConditions.push({ parentPhone: phone.trim() });
    }

    const child = await User.findOne({
      role: "player",
      $or: orConditions,
    }).select("fullName age playerId parentPhone");

    if (!child) {
      return res.status(404).json({ message: "Child not found" });
    }

    res.status(200).json({
      childName: child.fullName || "",
      childAge: child.age || "",
      childPlayerId: child.playerId || "",
      parentPhone: child.parentPhone || "",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= ADMIN CREATE PLAYER =================
const adminCreatePlayer = async (req, res) => {
  try {
    const {
      fullName,
      playerId,
      playerRole,
      ageCategory,
      parentName,
      parentEmail,
      parentPhone,
      monthlyFee,
      age,
      gender,
      battingStyle,
      bowlingStyle,
      profilePhoto,
    } = req.body;

    if (!fullName || !playerId || !playerRole || !ageCategory || !parentName) {
      return res.status(400).json({ message: "Required player fields missing" });
    }

    const exists = await User.findOne({
      role: "player",
      playerId: playerId.toUpperCase(),
    });

    if (exists) {
      return res.status(400).json({ message: "Player ID already exists" });
    }

    const defaultPassword = await bcrypt.hash("123456", 10);
    const matchedCoaches = await findMatchingCoachesForPlayerRole(playerRole);
    const feeAmount = Number(monthlyFee || 2500);

    const player = await User.create({
      fullName,
      email: `${playerId.toLowerCase()}@academy.com`,
      phone: "",
      password: defaultPassword,
      role: "player",
      playerId: playerId.toUpperCase(),
      age: age || null,
      gender: gender || "",
      playerRole,
      battingStyle: battingStyle || "",
      bowlingStyle: bowlingStyle || "",
      ageCategory,
      profilePhoto: profilePhoto || "",
      parentName,
      parentEmail: parentEmail?.toLowerCase() || "",
      parentPhone: parentPhone || "",
      assignedCoaches: matchedCoaches.map((coach) => coach.email),
      assignedCoachDetails: matchedCoaches.map((coach) =>
        buildCoachDetail(coach)
      ),
      fee: {
        monthlyFee: feeAmount,
        month: new Date().toLocaleString("en-US", { month: "long" }),
        amount: feeAmount,
        paidAmount: 0,
        dueAmount: feeAmount,
        paid: false,
        status: "Pending",
        lastPaidOn: "",
      },
      attendance: {
        present: 0,
        absent: 0,
        total: 0,
        percentage: 0,
      },
      performance: {
        batting: { status: "", remarks: "" },
        bowling: { status: "", remarks: "" },
        fielding: { status: "", remarks: "" },
        overallRemark: "",
        updatedByCoach: matchedCoaches[0]?.email || "",
        updatedAt: null,
      },
      notifications: matchedCoaches.length
        ? [
            {
              title: "Coach Assigned",
              message: `${matchedCoaches
                .map((coach) => coach.fullName)
                .join(", ")} assigned based on your role: ${playerRole}.`,
              type: "coach",
            },
          ]
        : [],
    });

    res.status(201).json({
      message: "Player created successfully ✅",
      player,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= ADMIN CREATE COACH =================
const adminCreateCoach = async (req, res) => {
  try {
    const { name, email, password, role, time } = req.body;

    if (!name || !email || !password || !role || !time) {
      return res.status(400).json({ message: "All coach fields are required" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.status(400).json({ message: "Coach email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const coach = await User.create({
      fullName: name,
      email: email.toLowerCase(),
      phone: "",
      password: hashedPassword,
      role: "coach",
      coachRole: role,
      time,
      notifications: [],
    });

    const players = await User.find({ role: "player" });

    for (const player of players) {
      const normalizedPlayerRole = normalizeText(player.playerRole);
      const normalizedCoachRole = normalizeText(role);

      let coachMatchesPlayer = false;

      if (
        normalizedPlayerRole.includes("all rounder") ||
        normalizedPlayerRole.includes("allrounder")
      ) {
        coachMatchesPlayer =
          normalizedCoachRole.includes("bat") ||
          normalizedCoachRole.includes("bowl");
      } else if (normalizedPlayerRole.includes("batsman")) {
        coachMatchesPlayer = normalizedCoachRole.includes("bat");
      } else if (normalizedPlayerRole.includes("bowler")) {
        coachMatchesPlayer = normalizedCoachRole.includes("bowl");
      } else if (
        normalizedPlayerRole.includes("wicket") ||
        normalizedPlayerRole.includes("keeper")
      ) {
        coachMatchesPlayer =
          normalizedCoachRole.includes("wicket") ||
          normalizedCoachRole.includes("bat");
      }

      if (!coachMatchesPlayer) continue;

      const alreadyAssigned = player.assignedCoaches?.includes(coach.email);

      if (!alreadyAssigned) {
        player.assignedCoaches = [...(player.assignedCoaches || []), coach.email];
        player.assignedCoachDetails = [
          ...(player.assignedCoachDetails || []),
          buildCoachDetail(coach),
        ];

        player.notifications = [
          ...(player.notifications || []),
          {
            title: "Coach Assigned",
            message: `${coach.fullName} has been assigned as your ${coach.coachRole}.`,
            type: "coach",
          },
        ];

        await player.save();
      }
    }

    res.status(201).json({
      message: "Coach created successfully ✅",
      coach,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const adminCreateParent = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      relation,
      childName,
      childPlayerId,
    } = req.body;

    if (!fullName || !email || !phone || !relation || !childName || !childPlayerId) {
      return res.status(400).json({ message: "All parent fields are required" });
    }

    const existingParent = await User.findOne({
      role: "parent",
      email: email.toLowerCase().trim(),
    });

    if (existingParent) {
      return res.status(400).json({ message: "Parent email already exists" });
    }

    const linkedPlayer = await User.findOne({
      role: "player",
      playerId: childPlayerId.toUpperCase().trim(),
    });

    if (!linkedPlayer) {
      return res.status(404).json({ message: "Linked child/player not found" });
    }

    const defaultPassword = await bcrypt.hash("123456", 10);

    const parent = await User.create({
      fullName,
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password: defaultPassword,
      role: "parent",
      relation,
      childName,
      childPlayerId: childPlayerId.toUpperCase().trim(),
      notifications: [],
    });

    res.status(201).json({
      message: "Parent created successfully ✅",
      parent,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= ASSIGN COACHES =================
const assignCoachesToPlayer = async (req, res) => {
  try {
    const { playerId } = req.params;
    const { coachEmails } = req.body;

    const player = await User.findOne({
      role: "player",
      playerId: playerId.toUpperCase(),
    });

    if (!player) {
      return res.status(404).json({ message: "Player not found" });
    }

    const coaches = await User.find({
      role: "coach",
      email: { $in: (coachEmails || []).map((email) => email.toLowerCase()) },
    }).select("fullName email coachRole time");

    player.assignedCoaches = coaches.map((coach) => coach.email);
    player.assignedCoachDetails = coaches.map((coach) => buildCoachDetail(coach));

    await ensureAllRounderCoaches(player);

    player.notifications = [
      ...(player.notifications || []),
      {
        title: "Coach Assignment Updated",
        message:
          player.assignedCoachDetails?.length > 0
            ? `Assigned coach updated to ${player.assignedCoachDetails
                .map((c) => c.name)
                .join(", ")}.`
            : "Coach assignment removed.",
        type: "coach",
      },
    ];

    await player.save();

    res.status(200).json({
      message: "Coach assignment updated ✅",
      player,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= COACH OWN ATTENDANCE =================
const getCoachAttendance = async (req, res) => {
  try {
    const records = await CoachAttendance.find().sort({ createdAt: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const markCoachAttendance = async (req, res) => {
  try {
    const { coachEmail, status, date, session } = req.body;

    if (!coachEmail || !status) {
      return res
        .status(400)
        .json({ message: "coachEmail and status are required" });
    }

    const attendanceDate = date || new Date().toISOString().split("T")[0];

    const existingRecord = await CoachAttendance.findOne({
      coachEmail: coachEmail.toLowerCase(),
      date: attendanceDate,
    });

    if (existingRecord) {
      existingRecord.status = status;
      existingRecord.session = session || existingRecord.session || "Morning";
      await existingRecord.save();
    } else {
      await CoachAttendance.create({
        coachEmail: coachEmail.toLowerCase(),
        date: attendanceDate,
        status,
        session: session || "Morning",
      });
    }

    res.status(200).json({
      message: `Coach attendance marked as ${status} ✅`,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= PLAYER ATTENDANCE BY COACH =================
const markPlayerAttendanceByCoach = async (req, res) => {
  try {
    const { playerId, status, date, session } = req.body;

    if (!playerId || !status) {
      return res
        .status(400)
        .json({ message: "playerId and status are required" });
    }

    if (!["Present", "Absent"].includes(status)) {
      return res
        .status(400)
        .json({ message: "Status must be Present or Absent" });
    }

    const attendanceDate = date || new Date().toISOString().split("T")[0];

    const player = await User.findOne({
      role: "player",
      playerId: playerId.toUpperCase(),
    });

    if (!player) {
      return res.status(404).json({ message: "Player not found" });
    }

    const loggedInCoachEmail = req.user?.email?.toLowerCase();

    if (req.user?.role === "coach") {
      const isAssignedCoach = (player.assignedCoaches || []).includes(
        loggedInCoachEmail
      );

      if (!isAssignedCoach) {
        return res.status(403).json({
          message: "You can mark attendance only for your assigned players",
        });
      }
    }

    const existingRecord = await PlayerAttendance.findOne({
      playerId: player.playerId,
      date: attendanceDate,
    });

    let previousStatus = null;

    if (existingRecord) {
      previousStatus = existingRecord.status;
      existingRecord.status = status;
      existingRecord.session = session || existingRecord.session || "Morning";
      if (loggedInCoachEmail) existingRecord.coachEmail = loggedInCoachEmail;
      await existingRecord.save();
    } else {
      await PlayerAttendance.create({
        playerId: player.playerId,
        date: attendanceDate,
        status,
        session: session || "Morning",
        coachEmail: loggedInCoachEmail || "",
      });
    }

    let present = player.attendance?.present || 0;
    let absent = player.attendance?.absent || 0;
    let total = player.attendance?.total || 0;

    if (previousStatus === "Present") present -= 1;
    if (previousStatus === "Absent") absent -= 1;
    if (!previousStatus) total += 1;

    if (status === "Present") present += 1;
    if (status === "Absent") absent += 1;

    if (present < 0) present = 0;
    if (absent < 0) absent = 0;
    if (total < 0) total = 0;

    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    player.attendance = {
      present,
      absent,
      total,
      percentage,
    };

    player.notifications = [
      ...(player.notifications || []),
      {
        title: "Attendance Updated",
        message: `Your attendance for ${attendanceDate} was marked as ${status}.`,
        type: "attendance",
      },
    ];

    await player.save();

    res.status(200).json({
      message: `Attendance marked as ${status} ✅`,
      player: {
        playerId: player.playerId,
        fullName: player.fullName,
        attendance: player.attendance,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getPlayerAttendance = async (req, res) => {
  try {
    if (req.user.role === "player") {
      const player = await User.findById(req.user.id).select("playerId");

      if (!player) {
        return res.status(404).json({ message: "Player not found" });
      }

      const records = await PlayerAttendance.find({
        playerId: player.playerId,
      }).sort({ createdAt: -1 });

      return res.status(200).json(records);
    }

    if (req.user.role === "parent") {
      const parent = await User.findById(req.user.id).select(
        "email phone childPlayerId"
      );

      const linkedPlayer = await User.findOne({
        role: "player",
        $or: [
          { parentEmail: parent.email?.toLowerCase() || "" },
          { parentPhone: parent.phone || "" },
          { playerId: parent.childPlayerId || "" },
        ],
      }).select("playerId");

      if (!linkedPlayer) {
        return res.status(200).json([]);
      }

      const records = await PlayerAttendance.find({
        playerId: linkedPlayer.playerId,
      }).sort({ createdAt: -1 });

      return res.status(200).json(records);
    }

    const records = await PlayerAttendance.find().sort({ createdAt: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= FEES =================
const updatePlayerFee = async (req, res) => {
  try {
    const { playerId } = req.params;
    const { amount, paidAmount, month, date } = req.body;

    const player = await User.findOne({ role: "player", playerId });

    if (!player) {
      return res.status(404).json({ message: "Player not found" });
    }

    const totalAmount = Number(amount || player.fee?.monthlyFee || 0);
    const paid = Number(paidAmount || 0);
    const due = totalAmount - paid;

    const paidDate = paid > 0 ? new Date(date || new Date().toISOString()) : null;

    const monthLabel =
      month ||
      (paidDate
        ? paidDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })
        : player.fee?.month || "");

    let nextDueDate = player.fee?.nextDueDate || "";

    if (paid > 0 && paidDate) {
      const nextDue = new Date(paidDate);
      nextDue.setMonth(nextDue.getMonth() + 1);
      nextDueDate = nextDue.toISOString();
    }

    player.fee = {
      monthlyFee: totalAmount,
      month: monthLabel,
      amount: totalAmount,
      paidAmount: paid,
      dueAmount: due < 0 ? 0 : due,
      paid: paid >= totalAmount,
      status: paid >= totalAmount ? "Paid" : paid > 0 ? "Partial" : "Pending",
      date: paidDate ? paidDate.toISOString() : "",
      lastPaidOn: paid > 0 && paidDate ? paidDate.toISOString() : "",
      nextDueDate: nextDueDate,
    };

    await player.save();

    if (paid > 0 && paidDate) {
      await FeePayment.create({
        playerId: player.playerId,
        playerName: player.fullName,
        parentName: player.parentName || "",
        parentEmail: player.parentEmail || "",
        parentPhone: player.parentPhone || "",
        month: monthLabel,
        totalAmount,
        paidAmount: paid,
        dueAmount: due < 0 ? 0 : due,
        status: paid >= totalAmount ? "Paid" : paid > 0 ? "Partial" : "Pending",
        paymentMobile: player.parentPhone || "",
        paymentEmail: player.parentEmail || "",
        transactionId: `ADM-${Date.now()}`,
        paidOn: paidDate.toISOString(),
        nextDueDate: nextDueDate,
      });
    }

    res.status(200).json({
      message: "Fee updated successfully ✅",
      fee: player.fee,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
const parentPayFee = async (req, res) => {
  try {
    const { playerId } = req.params;
    const { paymentMobile, paymentEmail } = req.body;

    const player = await User.findOne({
      role: "player",
      playerId: playerId.toUpperCase(),
    });

    if (!player) {
      return res.status(404).json({ message: "Player not found" });
    }

    const now = new Date();

    // Duplicate payment ni block cheyyadaniki
    if (player.fee?.nextDueDate) {
      const nextDue = new Date(player.fee.nextDueDate);

      if (!Number.isNaN(nextDue.getTime()) && now < nextDue) {
        return res.status(400).json({
          message: `Fee already paid. Next payment due on ${nextDue.toLocaleDateString("en-IN")}`,
        });
      }
    }

    const totalAmount = Number(player.fee?.monthlyFee || 0);

    const paidOn = new Date();
    const nextDueDate = new Date(paidOn);
    nextDueDate.setMonth(nextDueDate.getMonth() + 1);

    const monthLabel = paidOn.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    player.fee = {
      monthlyFee: totalAmount,
      month: monthLabel,
      amount: totalAmount,
      paidAmount: totalAmount,
      dueAmount: 0,
      paid: true,
      status: "Paid",
      date: paidOn.toISOString(),
      lastPaidOn: paidOn.toISOString(),
      nextDueDate: nextDueDate.toISOString(),
    };

    player.notifications = [
      ...(player.notifications || []),
      {
        title: "Fee Paid",
        message: `Fee for ${monthLabel} has been paid successfully.`,
        type: "fee",
      },
    ];

    await player.save();

    await FeePayment.create({
      playerId: player.playerId,
      playerName: player.fullName,
      parentName: player.parentName || "",
      parentEmail: player.parentEmail || "",
      parentPhone: player.parentPhone || "",
      month: monthLabel,
      totalAmount,
      paidAmount: totalAmount,
      dueAmount: 0,
      status: "Paid",
      paymentMobile: paymentMobile || player.parentPhone || "",
      paymentEmail: paymentEmail || player.parentEmail || "",
      transactionId: `PAY-${Date.now()}`,
      paidOn: paidOn.toISOString(),
      nextDueDate: nextDueDate.toISOString(),
    });

    res.status(200).json({
      message: "Fee paid successfully ✅",
      fee: player.fee,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
const getFeeHistory = async (req, res) => {
  try {
    const { playerId } = req.query;

    if (playerId) {
      const records = await FeePayment.find({ playerId }).sort({
        createdAt: -1,
      });
      return res.status(200).json(records);
    }

    if (req.user.role === "player") {
      const player = await User.findById(req.user.id).select("playerId");

      if (!player) {
        return res.status(404).json({ message: "Player not found" });
      }

      const records = await FeePayment.find({
        playerId: player.playerId,
      }).sort({ createdAt: -1 });

      return res.status(200).json(records);
    }

    if (req.user.role === "parent") {
      const parent = await User.findById(req.user.id).select(
        "email phone childPlayerId"
      );

      const linkedPlayer = await User.findOne({
        role: "player",
        $or: [
          { parentEmail: parent.email?.toLowerCase() || "" },
          { parentPhone: parent.phone || "" },
          { playerId: parent.childPlayerId || "" },
        ],
      }).select("playerId");

      if (!linkedPlayer) {
        return res.status(200).json([]);
      }

      const records = await FeePayment.find({
        playerId: linkedPlayer.playerId,
      }).sort({ createdAt: -1 });

      return res.status(200).json(records);
    }

    const records = await FeePayment.find().sort({ createdAt: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= FEE REMINDER =================
const sendFeeReminder = async (req, res) => {
  try {
    const { playerId } = req.params;

    const player = await User.findOne({
      role: "player",
      playerId: playerId.toUpperCase(),
    });

    if (!player) {
      return res.status(404).json({ message: "Player not found" });
    }

    player.notifications = [
      ...(player.notifications || []),
      {
        title: "Fee Reminder",
        message: `Fee reminder: Pending amount for ${player.fullName} is ₹${player.fee?.dueAmount || 0}.`,
        type: "fee",
      },
    ];

    await player.save();

    res.status(200).json({
      message: "Fee reminder sent successfully ✅",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= NOTIFICATION =================
const markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const notification = user.notifications.id(notificationId);

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    notification.isRead = true;
    await user.save();

    res.status(200).json({
      message: "Notification marked as read ✅",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// ================= PERFORMANCE UPDATE =================
const updatePerformance = async (req, res) => {
  try {
    const { id } = req.params;
    const { batting, bowling, fielding, overallRemark } = req.body;

    const player = await User.findById(id);

    if (!player) {
      return res.status(404).json({ message: "Player not found" });
    }

    if (player.role !== "player") {
      return res.status(400).json({ message: "Selected user is not a player" });
    }

    player.performance = {
      batting: {
        status: batting?.status || "",
        remarks: batting?.remarks || "",
      },
      bowling: {
        status: bowling?.status || "",
        remarks: bowling?.remarks || "",
      },
      fielding: {
        status: fielding?.status || "",
        remarks: fielding?.remarks || "",
      },
      overallRemark: overallRemark || "",
      updatedByCoach: req.user?.email || "",
      updatedAt: new Date(),
    };
    if (req.body.coachFeedback) {
  if (!Array.isArray(player.coachFeedbacks)) {
    player.coachFeedbacks = [];
  }

  player.coachFeedbacks.push({
    coachEmail: req.body.coachFeedback.coachEmail || "",
    coachName: req.body.coachFeedback.coachName || "",
    playerName: req.body.coachFeedback.playerName || "",
    feedback: req.body.coachFeedback.feedback || "",
    date: req.body.coachFeedback.date || new Date(),
  });
}

    await player.save();

    res.status(200).json({
      message: "Performance updated successfully ✅",
      performance: player.performance,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
const updateMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Common fields
    user.fullName = req.body.fullName || user.fullName;
    user.phone = req.body.phone || user.phone;
    user.profilePhoto = req.body.profilePhoto || user.profilePhoto;

    // Parent profile update
    if (user.role === "parent") {
      user.email = req.body.email
        ? req.body.email.toLowerCase().trim()
        : user.email;

      user.relation = req.body.relation || user.relation;
    }

    // Player profile update
    if (user.role === "player") {
      user.age = req.body.age || user.age;
      user.gender = req.body.gender || user.gender;
      user.battingStyle = req.body.battingStyle || user.battingStyle;
      user.bowlingStyle = req.body.bowlingStyle || user.bowlingStyle;
    }

   

    const updatedUser = await user.save();

    res.status(200).json({
      message: "Profile updated successfully ✅",
      user: updatedUser,
    });
  } catch (error) {
    console.log("updateMyProfile error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
module.exports = {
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
};