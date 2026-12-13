const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const tournamentRoutes = require("./routes/tournamentRoutes");

const app = express();

const configuredFrontendUrls = process.env.FRONTEND_URLS;
const frontendUrls =
  configuredFrontendUrls === undefined
    ? process.env.NODE_ENV === "production"
      ? ""
      : "http://localhost:5173"
    : configuredFrontendUrls;
const allowedFrontendOrigins = frontendUrls
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedFrontendOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Backend running ✅");
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tournaments", tournamentRoutes);

const PORT = process.env.PORT || 5000;

const seedAdmin = async () => {
  if (process.env.SEED_ADMIN?.toLowerCase() !== "true") {
    return;
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "SEED_ADMIN=true requires ADMIN_EMAIL and ADMIN_PASSWORD"
    );
  }

  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  }

  const existingAdmin = await User.findOne({ email });
  if (existingAdmin) {
    console.log("Configured admin already exists; no changes made.");
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  await User.create({
    fullName: process.env.ADMIN_NAME?.trim() || "Academy Administrator",
    email,
    phone: process.env.ADMIN_PHONE?.trim() || "",
    password: hashedPassword,
    role: "admin",
  });

  console.log("Admin account created from environment configuration.");
};

const startServer = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required");
  }

  if (process.env.NODE_ENV === "production" && !allowedFrontendOrigins.length) {
    throw new Error("FRONTEND_URLS is required in production");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB Connected ✅");

  await seedAdmin();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Backend startup failed:", error.message);
  process.exit(1);
});