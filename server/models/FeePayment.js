const mongoose = require("mongoose");

const feePaymentSchema = new mongoose.Schema(
  {
    playerId: {
      type: String,
      required: true,
      trim: true,
    },
    playerName: {
      type: String,
      required: true,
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
    month: {
      type: String,
      required: true,
      trim: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    paidAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    dueAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    status: {
      type: String,
      enum: ["Paid", "Pending", "Partial"],
      default: "Paid",
    },
    paymentMobile: {
      type: String,
      default: "",
      trim: true,
    },
    paymentEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    transactionId: {
      type: String,
      default: "",
      trim: true,
    },
    paidOn: {
      type: String,
      default: "",
      trim: true,
    },
    nextDueDate: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FeePayment", feePaymentSchema);