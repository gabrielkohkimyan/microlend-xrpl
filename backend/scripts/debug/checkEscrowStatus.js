const xrplClient = require("./xrplClient");
const mongoose = require("mongoose");
const Loan = require("./models/Loan");
require("dotenv").config();

async function checkEscrowStatus() {
  await mongoose.connect(process.env.MONGODB_URI);
  await xrplClient.connect();

  const loan = await Loan.findOne({ title: "Coding Bootcamp Fees" });

  console.log("\n🔍 Checking escrow status...\n");
  console.log("Loan:", loan.title);
  console.log("Lender:", loan.lender.address);
  console.log("Borrower:", loan.borrower.address);

  // Get all escrows
  const response = await xrplClient.client.request({
    command: "account_objects",
    account: loan.lender.address,
    type: "escrow",
    ledger_index: "validated",
  });

  const allEscrows = response.result.account_objects || [];
  const matchingEscrows = allEscrows.filter(
    (e) => e.Destination === loan.borrower.address
  );

  console.log(`\nFound ${matchingEscrows.length} active escrow(s)\n`);

  const now = Math.floor(Date.now() / 1000);
  const rippleEpoch = 946684800;
  const nowRippleTime = now - rippleEpoch;

  matchingEscrows.forEach((escrow, i) => {
    const amount = parseFloat(escrow.Amount) / 1000000;
    const finishAfter = escrow.FinishAfter;
    const finishDate = new Date((finishAfter + rippleEpoch) * 1000);
    const canFinish = nowRippleTime >= finishAfter;

    console.log(`Escrow ${i + 1}:`);
    console.log(`  Amount: ${amount} XRP`);
    console.log(`  Sequence: ${escrow.PreviousTxnLgrSeq}`);
    console.log(`  Finish After: ${finishDate.toLocaleString()}`);
    console.log(
      `  Can finish now? ${canFinish ? "✅ YES" : "❌ NO (too early)"}`
    );

    if (!canFinish) {
      const waitMinutes = Math.ceil((finishAfter - nowRippleTime) / 60);
      console.log(`  Wait time: ${waitMinutes} minute(s)`);
    }
    console.log("");
  });

  // Check each milestone
  console.log("\n📋 Milestone Status:\n");

  loan.milestones.forEach((milestone, i) => {
    console.log(`Milestone ${i + 1}: ${milestone.title}`);
    console.log(`  Amount: ${milestone.amount} XRP`);
    console.log(`  Sequence: ${milestone.escrowSequence || "NONE"}`);
    console.log(`  Status: ${milestone.status}`);

    // Find matching escrow
    const matchingEscrow = matchingEscrows.find(
      (e) => e.PreviousTxnLgrSeq === milestone.escrowSequence
    );

    if (matchingEscrow) {
      const finishAfter = matchingEscrow.FinishAfter;
      const canFinish = nowRippleTime >= finishAfter;
      console.log(
        `  Escrow found: ${canFinish ? "✅ Ready to release" : "⏰ Too early"}`
      );
    } else {
      console.log(`  Escrow found: ❌ NOT FOUND (may be released already)`);
    }
    console.log("");
  });

  await xrplClient.disconnect();
  await mongoose.disconnect();
  process.exit(0);
}

checkEscrowStatus();
