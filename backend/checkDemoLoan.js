const mongoose = require("mongoose");
const Loan = require("./models/Loan");
require("dotenv").config();

async function checkDemoLoan() {
  await mongoose.connect(process.env.MONGODB_URI);

  const loan = await Loan.findOne({ title: /DEMO/ });

  if (!loan) {
    console.log("❌ Demo loan not found");
    process.exit(1);
  }

  console.log("\n📋 Demo Loan:\n");
  console.log(`Title: ${loan.title}`);
  console.log(`Status: ${loan.status}`);
  console.log(`Total: ${loan.totalAmount} XRP\n`);
  console.log("Milestones:\n");

  loan.milestones.forEach((m, i) => {
    console.log(`${i + 1}. ${m.title}`);
    console.log(`   Amount: ${m.amount} XRP`);
    console.log(`   Sequence: ${m.escrowSequence || "❌ MISSING"}`);
    console.log(`   Status: ${m.status}`);
    console.log("");
  });

  await mongoose.disconnect();
  process.exit(0);
}

checkDemoLoan();
