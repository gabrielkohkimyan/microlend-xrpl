const mongoose = require("mongoose");
const Loan = require("./models/Loan");
const User = require("./models/User");
const xrplClient = require("./xrplClient");
const xrpl = require("xrpl");
require("dotenv").config();

async function createDemoLoan() {
  await mongoose.connect(process.env.MONGODB_URI);
  await xrplClient.connect();

  console.log("\n🎬 Creating DEMO loan with instant-release escrows...\n");

  // Get user details
  const borrower = await User.findOne({ name: "Priya Student" });
  const lender = await User.findOne({ name: "Rahul Investor" });

  if (!borrower || !lender) {
    console.log(
      "❌ Users not found. Make sure both Priya and Rahul are registered."
    );
    process.exit(1);
  }

  console.log(`Borrower: ${borrower.name} (${borrower.xrplAddress})`);
  console.log(`Lender: ${lender.name} (${lender.xrplAddress})\n`);

  // You need lender's seed to create escrows
  const lenderSeed = process.argv[2];
  if (!lenderSeed) {
    console.log("❌ Usage: node createDemoLoan.js <lender_seed>");
    console.log("   Example: node createDemoLoan.js sEdXXXXXXXXXXXX");
    process.exit(1);
  }

  const lenderWallet = xrplClient.importWallet(lenderSeed);

  if (lenderWallet.address !== lender.xrplAddress) {
    console.log("❌ Seed does not match lender address");
    process.exit(1);
  }

  // Create loan
  const loan = new Loan({
    borrower: {
      address: borrower.xrplAddress,
      name: borrower.name,
      did: borrower.did,
    },
    lender: {
      address: lender.xrplAddress,
      name: lender.name,
    },
    title: "🎬 DEMO: Quick Bootcamp",
    description:
      "Demo loan with instant-release escrows for hackathon presentation",
    category: "education",
    totalAmount: 30,
    interestRate: 8,
    duration: 3,
    milestones: [
      {
        title: "Phase 1",
        description: "First payment",
        amount: 10,
        status: "pending",
      },
      {
        title: "Phase 2",
        description: "Second payment",
        amount: 10,
        status: "pending",
      },
      {
        title: "Phase 3",
        description: "Final payment",
        amount: 10,
        status: "pending",
      },
    ],
    status: "funded",
    fundedAt: new Date(),
  });

  console.log("Creating escrows that finish in 30 seconds...\n");

  const rippleEpoch = 946684800;

  for (let i = 0; i < loan.milestones.length; i++) {
    const milestone = loan.milestones[i];

    // Finish in 30 seconds + (i * 5) seconds for each subsequent escrow
    const secondsUntilFinish = 30 + i * 5;
    const finishAfterRipple =
      Math.floor(Date.now() / 1000) + secondsUntilFinish - rippleEpoch;

    const escrowTx = {
      TransactionType: "EscrowCreate",
      Account: lenderWallet.address,
      Destination: borrower.xrplAddress,
      Amount: xrpl.xrpToDrops(milestone.amount),
      FinishAfter: finishAfterRipple,
    };

    console.log(`Creating escrow ${i + 1}...`);
    const prepared = await xrplClient.client.autofill(escrowTx);
    const signed = lenderWallet.sign(prepared);
    const result = await xrplClient.client.submitAndWait(signed.tx_blob);

    if (result.result.meta.TransactionResult === "tesSUCCESS") {
      // FIX: Get sequence from the right place
      const sequence = result.result.tx_json.Sequence;

      milestone.escrowSequence = sequence;
      milestone.escrowTxHash = result.result.hash;
      milestone.dueDate = new Date((finishAfterRipple + rippleEpoch) * 1000);

      console.log(`  ✅ Escrow ${i + 1} created`);
      console.log(`     Sequence: ${milestone.escrowSequence}`);
      console.log(`     Can release in: ${secondsUntilFinish} seconds`);
      console.log(`     TX: ${milestone.escrowTxHash.substring(0, 16)}...\n`);
    } else {
      console.log(`  ❌ Failed: ${result.result.meta.TransactionResult}`);
      process.exit(1);
    }
  }

  await loan.save();

  // Update user records
  if (!borrower.loansCreated.includes(loan._id)) {
    borrower.loansCreated.push(loan._id);
    await borrower.save();
  }

  if (!lender.loansFunded.includes(loan._id)) {
    lender.loansFunded.push(loan._id);
    await lender.save();
  }

  console.log("✅ Demo loan created!\n");
  console.log("📋 Loan Details:");
  console.log(`   ID: ${loan._id}`);
  console.log(`   Title: ${loan.title}`);
  console.log(`   Amount: ${loan.totalAmount} XRP`);
  console.log(`   Milestones: ${loan.milestones.length}`);
  console.log("\n⏰ Wait 35 seconds then you can complete milestones!\n");
  console.log("🎯 To test:");
  console.log("   1. Login as Priya (borrower)");
  console.log('   2. Go to "My Loans"');
  console.log('   3. Click on "DEMO: Quick Bootcamp"');
  console.log('   4. Click "Complete Milestone" on Phase 1');
  console.log("   5. Enter Priya's seed and submit");
  console.log("   6. Should work! ✅\n");

  await xrplClient.disconnect();
  await mongoose.disconnect();
  process.exit(0);
}

createDemoLoan();
