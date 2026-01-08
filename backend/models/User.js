const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  xrplAddress: {
    type: String,
    required: true,
    unique: true
  },
  name: String,
  email: String,
  role: {
    type: String,
    enum: ['borrower', 'lender', 'both'],
    default: 'both'
  },
  did: String,
  reputationScore: {
    type: Number,
    default: 0
  },
  loansCreated: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Loan'
  }],
  loansFunded: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Loan'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Server-stored seed
userSchema.add({
  seed: {
    type: String,
  },
});

module.exports = mongoose.model('User', userSchema);