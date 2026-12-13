const User = require("../models/User");
const PlayerIdCounter = require("../models/PlayerIdCounter");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const incrementPlayerIdCounter = async () => {
  try {
    return await PlayerIdCounter.findOneAndUpdate(
      { _id: "player" },
      { $inc: { sequence: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: false }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;

    return PlayerIdCounter.findOneAndUpdate(
      { _id: "player" },
      { $inc: { sequence: 1 } },
      { new: true }
    );
  }
};

const generateUniquePlayerId = async () => {
  while (true) {
    const counter = await incrementPlayerIdCounter();
    const playerId = `CA-${counter.sequence + 999}`;
    const existingPlayer = await User.exists({
      role: "player",
      playerId,
    });

    if (!existingPlayer) return playerId;
  }
};

const getAvailablePlayerId = async (requestedPlayerId) => {
  const candidate = normalizePlayerId(requestedPlayerId);

  if (/^CA-\d{4,}$/.test(candidate)) {
    const existingPlayer = await User.exists({
      role: "player",
      playerId: candidate,
    });

    if (!existingPlayer) return candidate;
  }

  return generateUniquePlayerId();
};

const issuePlayerId = async (req, res) => {
  try {
    const playerId = await generateUniquePlayerId();
    return res.status(200).json({ playerId });
  } catch (error) {
    console.error("PLAYER ID GENERATION ERROR:", error.message);
    return res.status(500).json({ message: "Unable to generate player ID" });
  }
};

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in .env");
  }

  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

const normalizeEmail = (value = "") => value.toLowerCase().trim();
const normalizePhone = (value = "") => value.toString().trim();
const normalizePlayerId = (value = "") => value.toUpperCase().trim();
const normalizeText = (value = "") =>
  value.toString().trim().toLowerCase().replace(/\s+/g, " ");

const getExpectedCoachKeyword = (playerRole = "") => {
  const role = normalizeText(playerRole);

  if (role.includes("batsman")) return "bat";
  if (role.includes("bowler")) return "bowl";
  if (role.includes("wicket")) return "wicket";
  if (role.includes("keeper")) return "wicket";
  if (role.includes("all rounder")) return "all rounder";
  if (role.includes("allrounder")) return "all rounder";

  return "";
};

const buildCoachDetail = (coach) => ({
  name: coach.fullName || "",
  email: coach.email || "",
  role: coach.coachRole || "Coach",
  time: coach.time || "Not Set",
});

const findBestCoachForPlayerRole = async (playerRole = "") => {
  const coaches = await User.find({ role: "coach" }).select(
    "fullName email coachRole time"
  );

  if (!coaches.length) return null;

  const keyword = getExpectedCoachKeyword(playerRole);

  if (!keyword) return coaches[0];

  const matchedCoach =
    coaches.find((coach) =>
      normalizeText(coach.coachRole).includes(keyword)
    ) || null;

  return matchedCoach || coaches[0];
};

const syncParentChildLink = async ({
  parentEmail,
  parentPhone,
  parentName,
  childName,
  childAge,
  childPlayerId,
}) => {
  const safeParentEmail = normalizeEmail(parentEmail);
  const safeParentPhone = normalizePhone(parentPhone);
  const safeChildPlayerId = normalizePlayerId(childPlayerId);

  if (!safeParentEmail && !safeParentPhone && !safeChildPlayerId) {
    return;
  }

  let parent = null;

  if (safeParentEmail || safeParentPhone) {
    const parentOrConditions = [];
    if (safeParentEmail) parentOrConditions.push({ email: safeParentEmail });
    if (safeParentPhone) parentOrConditions.push({ phone: safeParentPhone });

    parent = await User.findOne({
      role: "parent",
      $or: parentOrConditions,
    });
  }

  if (parent) {
    if (parentName) parent.fullName = parentName;
    if (safeParentEmail) parent.email = safeParentEmail;
    if (safeParentPhone) parent.phone = safeParentPhone;
    if (childName) parent.childName = childName;
    if (childAge !== undefined && childAge !== null && childAge !== "") {
      parent.childAge = Number(childAge);
    }
    if (safeChildPlayerId) parent.childPlayerId = safeChildPlayerId;

    await parent.save();
  }

  let child = null;
  const childOrConditions = [];

  if (safeChildPlayerId) childOrConditions.push({ playerId: safeChildPlayerId });
  if (safeParentEmail) childOrConditions.push({ parentEmail: safeParentEmail });
  if (safeParentPhone) childOrConditions.push({ parentPhone: safeParentPhone });

  if (childOrConditions.length > 0) {
    child = await User.findOne({
      role: "player",
      $or: childOrConditions,
    });
  }

  if (child) {
    if (parentName) child.parentName = parentName;
    if (safeParentEmail) child.parentEmail = safeParentEmail;
    if (safeParentPhone) child.parentPhone = safeParentPhone;
    await child.save();
  }
};

const registerUser = async (req, res) => {
  try {
    const {
      role,
      fullName,
      email,
      phone,
      password,

      playerId,
      age,
      ageCategory,
      gender,
      playerRole,
      battingStyle,
      bowlingStyle,
      profilePhoto,
      parentName,
      parentEmail,
      parentPhone,

      childName,
      childAge,
      childPlayerId,
      relation,
    } = req.body;

    if (!role || !fullName || !email || !password) {
      return res.status(400).json({ message: "Required fields missing" });
    }

    const safeEmail = normalizeEmail(email);
    const safePhone = normalizePhone(phone);

    const existingUser = await User.findOne({ email: safeEmail });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    if (role === "player") {
      if (
        !parentName ||
        !parentEmail ||
        !parentPhone ||
        !ageCategory ||
        !playerRole
      ) {
        return res.status(400).json({
          message: "Player required fields missing",
        });
      }

    }

    if (role === "parent") {
      if (!childName || !childPlayerId || !relation) {
        return res.status(400).json({
          message: "Parent required child fields missing",
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const assignedPlayerId =
      role === "player" ? await getAvailablePlayerId(playerId) : "";

    let userData = {
      fullName: fullName.trim(),
      email: safeEmail,
      phone: safePhone,
      password: hashedPassword,
      role,
    };

    if (role === "player") {
      const matchedCoach = await findBestCoachForPlayerRole(playerRole);

      userData = {
        ...userData,
        playerId: assignedPlayerId,
        age: age ? Number(age) : null,
        ageCategory: ageCategory || "",
        gender: gender || "",
        playerRole: playerRole || "",
        battingStyle: battingStyle || "",
        bowlingStyle: bowlingStyle || "",
        profilePhoto: profilePhoto || "",
        parentName: parentName || "",
        parentEmail: normalizeEmail(parentEmail),
        parentPhone: normalizePhone(parentPhone),
        assignedCoaches: matchedCoach ? [matchedCoach.email] : [],
        assignedCoachDetails: matchedCoach ? [buildCoachDetail(matchedCoach)] : [],
        attendance: {
          present: 0,
          absent: 0,
          total: 0,
          percentage: 0,
        },
        fee: {
          monthlyFee: 2500,
          month: new Date().toLocaleString("en-US", { month: "long" }),
          amount: 2500,
          paidAmount: 0,
          dueAmount: 2500,
          paid: false,
          status: "Pending",
          lastPaidOn: "",
        },
        performance: {
          batting: { status: "", remarks: "" },
          bowling: { status: "", remarks: "" },
          fielding: { status: "", remarks: "" },
          overallRemark: "",
          updatedByCoach: matchedCoach?.email || "",
          updatedAt: null,
        },
        notifications: matchedCoach
          ? [
              {
                title: "Coach Assigned",
                message: `${matchedCoach.fullName} has been assigned based on your role: ${playerRole}.`,
                type: "coach",
              },
            ]
          : [],
      };
    }

    if (role === "parent") {
      userData = {
        ...userData,
        childName: childName || "",
        childAge: childAge ? Number(childAge) : null,
        childPlayerId: normalizePlayerId(childPlayerId),
        relation: relation || "",
      };
    }

    const user = await User.create(userData);

    if (role === "player") {
      await syncParentChildLink({
        parentEmail,
        parentPhone,
        parentName,
        childName: fullName,
        childAge: age,
        childPlayerId: assignedPlayerId,
      });
    }

    if (role === "parent") {
      await syncParentChildLink({
        parentEmail: email,
        parentPhone: phone,
        parentName: fullName,
        childName,
        childAge,
        childPlayerId,
      });
    }

    res.status(201).json({
      message: "Registration successful ✅",
      token: generateToken(user._id),
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        playerId: user.playerId || "",
        childPlayerId: user.childPlayerId || "",
      },
    });
  } catch (error) {
    console.log("REGISTER ERROR:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const safeEmail = normalizeEmail(email);
    const user = await User.findOne({ email: safeEmail });

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (!user.password) {
      return res.status(500).json({
        message: "User password missing in database",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      message: "Login successful ✅",
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        playerId: user.playerId || "",
        childPlayerId: user.childPlayerId || "",
        parentName: user.parentName || "",
        parentEmail: user.parentEmail || "",
        parentPhone: user.parentPhone || "",
        childName: user.childName || "",
        childAge: user.childAge || null,
        relation: user.relation || "",
      },
    });
  } catch (error) {
    console.log("LOGIN ERROR:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  issuePlayerId,
  registerUser,
  loginUser,
};