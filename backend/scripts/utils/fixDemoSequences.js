const mongoose = require("mongoose");
const Loan = require("./models/Loan");
const xrplClient = require("./xrplClient");
require("dotenv").config();

async function fixDemoSequences() {
  await mongoose.connect(process.env.MONGODB_URI);
  await xrplClient.connect();

  const loan = await Loan.findOne({ title: /DEMO/ });

  console.log("\n🔧 Fixing demo loan sequences...\n");

  // Get escrows from ledger
  const response = await xrplClient.client.request({
    command: "account_objects",
    account: loan.lender.address,
    type: "escrow",
    ledger_index: "validated",
  });

  const allEscrows = response.result.account_objects || [];
  const matchingEscrows = allEscrows
    .filter((e) => e.Destination === loan.borrower.address)
    .sort((a, b) => a.FinishAfter - b.FinishAfter);

  console.log(`Found ${matchingEscrows.length} escrow(s)\n`);

  // Match by amount and order
  for (
    let i = 0;
    i < Math.min(loan.milestones.length, matchingEscrows.length);
    i++
  ) {
    const milestone = loan.milestones[i];
    const escrow = matchingEscrows[i];
    const amount = parseFloat(escrow.Amount) / 1000000;

    console.log(`Milestone ${i + 1}: ${milestone.title}`);
    console.log(`  Expected: ${milestone.amount} XRP`);
    console.log(`  Found: ${amount} XRP`);

    if (Math.abs(amount - milestone.amount) < 0.1) {
      milestone.escrowSequence = escrow.PreviousTxnLgrSeq;
      console.log(`  ✅ Sequence: ${milestone.escrowSequence}\n`);
    } else {
      console.log(`  ⚠️  Amount mismatch\n`);
    }
  }

  await loan.save();
  console.log("💾 Loan updated!\n");

  await xrplClient.disconnect();
  await mongoose.disconnect();
  process.exit(0);
}

fixDemoSequences();
