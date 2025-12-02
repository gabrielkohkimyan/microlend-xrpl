const mongoose = require("mongoose");
const Loan = require("./models/Loan");
const xrplClient = require("./xrplClient");
require("dotenv").config();

async function syncAmounts() {
  await mongoose.connect(process.env.MONGODB_URI);
  await xrplClient.connect();

  const loan = await Loan.findOne({ title: "Coding Bootcamp Fees" });

  console.log("\n🔄 Syncing milestone amounts with actual escrows...\n");

  const response = await xrplClient.client.request({
    command: "account_objects",
    account: loan.lender.address,
    type: "escrow",
    ledger_index: "validated",
  });

  const escrows = response.result.account_objects
    .filter((e) => e.Destination === loan.borrower.address)
    .sort((a, b) => a.FinishAfter - b.FinishAfter);

  console.log("Updating milestones to match escrows:\n");

  for (let i = 0; i < Math.min(loan.milestones.length, escrows.length); i++) {
    const milestone = loan.milestones[i];
    const escrow = escrows[i];
    const escrowAmount = parseFloat(escrow.Amount) / 1000000;
    const sequence = escrow.PreviousTxnLgrSeq;

    console.log(`Milestone ${i + 1}: ${milestone.title}`);
    console.log(`  Old amount: ${milestone.amount} XRP`);
    console.log(`  New amount: ${escrowAmount} XRP`);
    console.log(`  Sequence: ${sequence}`);
    console.log("");

    milestone.amount = escrowAmount;
    milestone.escrowSequence = sequence;
  }

  // Update total amount
  const newTotal = loan.milestones.reduce((sum, m) => sum + m.amount, 0);
  console.log(`Updating total amount: ${loan.totalAmount} → ${newTotal} XRP\n`);
  loan.totalAmount = newTotal;
  loan.fundedAmount = newTotal;

  await loan.save();
  console.log("✅ Loan synchronized!\n");

  await xrplClient.disconnect();
  await mongoose.disconnect();
  process.exit(0);
}

syncAmounts();
