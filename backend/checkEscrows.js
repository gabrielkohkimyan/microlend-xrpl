const mongoose = require("mongoose");
const Loan = require("./models/Loan");
require("dotenv").config();

async function checkEscrows() {
  await mongoose.connect(process.env.MONGODB_URI);

  const loans = await Loan.find({ status: { $in: ["funded", "active"] } });

  console.log("\n📋 Checking escrows in funded loans:\n");

  loans.forEach((loan) => {
    console.log(`Loan: ${loan.title} (${loan.status})`);
    console.log(`  Borrower: ${loan.borrower.address}`);
    console.log(`  Lender: ${loan.lender?.address}\n`);

    loan.milestones.forEach((milestone, index) => {
      console.log(`  Milestone ${index + 1}: ${milestone.title}`);
      console.log(`    Status: ${milestone.status}`);
      console.log(
        `    Escrow Sequence: ${milestone.escrowSequence || "MISSING ❌"}`
      );
      console.log(
        `    Escrow TX Hash: ${milestone.escrowTxHash || "MISSING ❌"}`
      );
      console.log(`    Due Date: ${milestone.dueDate || "Not set"}\n`);
    });
  });

  process.exit(0);
}

checkEscrows();
