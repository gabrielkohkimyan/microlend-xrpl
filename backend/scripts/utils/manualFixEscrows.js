const mongoose = require("mongoose");
const Loan = require("./models/Loan");
require("dotenv").config();

async function manualFixEscrows() {
  await mongoose.connect(process.env.MONGODB_URI);

  const loan = await Loan.findOne({ title: "Coding Bootcamp Fees" });

  if (!loan) {
    console.log("Loan not found");
    process.exit(1);
  }

  console.log("\n🔧 Manually assigning escrow sequences...\n");

  // EDIT THESE VALUES based on viewAllEscrows.js output
  const manualAssignments = [
    { milestoneIndex: 0, sequence: 12865583, amount: 50 }, // First escrow: 50 XRP
    { milestoneIndex: 1, sequence: 12865925, amount: 50 }, // Second escrow: 50 XRP
    { milestoneIndex: 2, sequence: 12865585, amount: 70 }, // Third escrow: 70 XRP
  ];

  console.log("Current milestone amounts:");
  loan.milestones.forEach((m, i) => {
    console.log(`  ${i + 1}. ${m.title}: ${m.amount} XRP`);
  });

  console.log("\nAssigning sequences:\n");

  manualAssignments.forEach((assignment) => {
    const milestone = loan.milestones[assignment.milestoneIndex];
    milestone.escrowSequence = assignment.sequence;
    console.log(
      `  ✅ Milestone ${assignment.milestoneIndex + 1} (${milestone.title})`
    );
    console.log(`     Sequence: ${assignment.sequence}`);
    console.log(`     Escrow amount: ${assignment.amount} XRP`);
    console.log(`     DB amount: ${milestone.amount} XRP\n`);
  });

  await loan.save();
  console.log("💾 Loan updated!\n");

  await mongoose.disconnect();
  process.exit(0);
}

manualFixEscrows();
