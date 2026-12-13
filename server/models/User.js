const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, default: "" },
    message: { type: String, default: "" },
    type: { type: String, default: "general" },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const performanceSchema = new mongoose.Schema(
  {
    batting: {
      status: { type: String, default: "" },
      remarks: { type: String, default: "" },
    },
    bowling: {
      status: { type: String, default: "" },
      remarks: { type: String, default: "" },
    },
    fielding: {
      status: { type: String, default: "" },
      remarks: { type: String, default: "" },
    },
    overallRemark: {
      type: String,
      default: "",
      trim: true,
    },
    updatedByCoach: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    updatedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      required: true,
      enum: ["admin", "coach", "player", "parent"],
    },

    isBlocked: {
  type: Boolean,
  default: false,
},

    playerId: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },

    age: {
      type: Number,
      default: null,
    },

    ageCategory: {
      type: String,
      default: "",
      trim: true,
    },

    gender: {
      type: String,
      default: "",
      trim: true,
    },

    playerRole: {
      type: String,
      default: "",
      trim: true,
    },

    battingStyle: {
      type: String,
      default: "",
      trim: true,
    },

    bowlingStyle: {
      type: String,
      default: "",
      trim: true,
    },

    profilePhoto: {
      type: String,
      default: "",
      trim: true,
    },

    achievements: {
      type: String,
      default: "",
      trim: true,
    },

    parentName: {
      type: String,
      default: "",
      trim: true,
    },

    parentEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },

    parentPhone: {
      type: String,
      default: "",
      trim: true,
    },

    assignedCoaches: {
      type: [String],
      default: [],
    },

    assignedCoachDetails: {
      type: [
        {
          name: { type: String, default: "" },
          email: { type: String, default: "" },
          role: { type: String, default: "" },
          time: { type: String, default: "" },
        },
      ],
      default: [],
    },

    attendance: {
      present: { type: Number, default: 0 },
      absent: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      percentage: { type: Number, default: 0 },
    },

  fee: {
  monthlyFee: { type: Number, default: 0 },
  month: { type: String, default: "" },
  amount: { type: Number, default: 0 },
  paidAmount: { type: Number, default: 0 },
  dueAmount: { type: Number, default: 0 },
  paid: { type: Boolean, default: false },
  status: { type: String, default: "Pending" },
  date: { type: String, default: "" },
  lastPaidOn: { type: String, default: "" },
  nextDueDate: { type: String, default: "" },
},
    coachRole: {
      type: String,
      default: "",
      trim: true,
    },

    time: {
      type: String,
      default: "",
      trim: true,
    },

    childName: {
      type: String,
      default: "",
      trim: true,
    },

    childAge: {
      type: Number,
      default: null,
    },

    childPlayerId: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },

    relation: {
      type: String,
      default: "",
      trim: true,
    },
    

    performance: {
      type: performanceSchema,
      default: () => ({
        batting: { status: "", remarks: "" },
        bowling: { status: "", remarks: "" },
        fielding: { status: "", remarks: "" },
        overallRemark: "",
        updatedByCoach: "",
        updatedAt: null,
      }),
  
    },
coachFeedbacks: [
  {
    coachEmail: { type: String, default: "" },
    coachName: { type: String, default: "" },
    playerName: { type: String, default: "" },
    feedback: { type: String, default: "" },
    date: { type: Date, default: Date.now },
  },
],
    notifications: {
      type: [notificationSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);