const mongoose = require("mongoose");

const milestoneSchema = new mongoose.Schema({
  title: String,
  description: String,
  amount: Number,
  dueDate: Date,
  status: {
    type: String,
    enum: ["pending", "completed", "released"],
    default: "pending",
  },
  escrowSequence: {
    type: Number, // Changed from String to Number
    required: false,
  },
  escrowTxHash: String,
  releaseTxHash: String,
  completedAt: Date,
  proofUrl: String,
});

const loanSchema = new mongoose.Schema({
  borrower: {
    address: {
      type: String,
      required: true,
    },
    name: String,
    did: String,
  },
  lender: {
    address: String,
    name: String,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    enum: ["education", "business", "medical", "agriculture", "other"],
    required: true,
  },
  totalAmount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: "RLUSD",
  },
  fundedAmount: {
    type: Number,
    default: 0,
  },
  interestRate: {
    type: Number,
    required: true,
  },
  duration: {
    type: Number,
    required: true,
  },
  milestones: [milestoneSchema],
  status: {
    type: String,
    enum: ["draft", "open", "funded", "active", "completed", "defaulted"],
    default: "open",
  },
  fundingTxHash: String,
  completionNFTHash: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  fundedAt: Date,
  completedAt: Date,
});

module.exports = mongoose.model("Loan", loanSchema);
