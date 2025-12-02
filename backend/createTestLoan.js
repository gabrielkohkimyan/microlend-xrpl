const mongoose = require("mongoose");
const Loan = require("./models/Loan");
const User = require("./models/User");
const xrplClient = require("./xrplClient");
const escrowService = require("./services/escrowService");
require("dotenv").config();

async function createTestLoan() {
  await mongoose.connect(process.env.MONGODB_URI);
  await xrplClient.connect();

  const borrowerAddress = "rnjhUKcKPzZqrPefmqfYa6bJN6UVsGw3Xx"; // Priya
  const lenderAddress = "r4DDjXd7skafPLpZtJcQjN7R6C16d3xpka"; // Rahul
  const lenderSeed = "YOUR_LENDER_SEED_HERE"; // Replace!

  console.log("\n🧪 Creating test loan with immediate escrow release...\n");

  const loan = new Loan({
    borrower: {
      address: borrowerAddress,
      name: "Priya Student",
      did: `did:xrpl:${borrowerAddress}`,
    },
    lender: {
      address: lenderAddress,
      name: "Rahul Investor",
    },
    title: "TEST Loan - Immediate Release",
    description: "Test loan for milestone completion",
    category: "education",
    totalAmount: 30,
    interestRate: 8,
    duration: 3,
    milestones: [
      {
        title: "Phase 1",
        description: "First milestone",
        amount: 10,
        status: "pending",
      },
      {
        title: "Phase 2",
        description: "Second milestone",
        amount: 10,
        status: "pending",
      },
      {
        title: "Phase 3",
        description: "Third milestone",
        amount: 10,
        status: "pending",
      },
    ],
    status: "funded",
    fundedAt: new Date(),
  });

  const lenderWallet = xrplClient.importWallet(lenderSeed);

  // Create escrows with 15 second delay
  console.log("Creating escrows (15 seconds each)...\n");

  for (let i = 0; i < loan.milestones.length; i++) {
    const milestone = loan.milestones[i];

    // Create escrow with instant finish
    const rippleEpoch = 946684800;
    const finishAfterRipple = Math.floor(Date.now() / 1000) + 15 - rippleEpoch; // 15 seconds

    const escrowTx = {
      TransactionType: "EscrowCreate",
      Account: lenderWallet.address,
      Destination: borrowerAddress,
      Amount: xrpl.xrpToDrops(milestone.amount),
      FinishAfter: finishAfterRipple,
    };

    const prepared = await xrplClient.client.autofill(escrowTx);
    const signed = lenderWallet.sign(prepared);
    const result = await xrplClient.client.submitAndWait(signed.tx_blob);

    milestone.escrowSequence = result.result.Sequence;
    milestone.escrowTxHash = result.result.hash;

    console.log(`✅ Milestone ${i + 1} escrow created`);
    console.log(`   Sequence: ${milestone.escrowSequence}`);
    console.log(`   Can release in: 15 seconds\n`);
  }

  await loan.save();
  console.log("💾 Test loan saved!");
  console.log(`   Loan ID: ${loan._id}`);
  console.log("\n⏰ Wait 20 seconds then try completing milestones!\n");

  await xrplClient.disconnect();
  await mongoose.disconnect();
  process.exit(0);
}

createTestLoan();
