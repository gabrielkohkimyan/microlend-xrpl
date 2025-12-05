const mongoose = require("mongoose");
const Loan = require("./models/Loan");
require("dotenv").config();

async function testUserLoans() {
  await mongoose.connect(process.env.MONGODB_URI);

  const priyaAddress = "rnjhUKcKPzZqrPefmqfYa6bJN6UVsGw3Xx";
  const rahulAddress = "r4DDjXd7skafPLpZtJcQjN7R6C16d3xpka";

  console.log("\n🔍 Testing loan queries...\n");

  // Test borrower query
  const borrowerQuery = { "borrower.address": priyaAddress };
  const borrowedLoans = await Loan.find(borrowerQuery);
  console.log("Priya (Borrower) query:", JSON.stringify(borrowerQuery));
  console.log("Results:", borrowedLoans.length);
  borrowedLoans.forEach((loan) => {
    console.log(`  - ${loan.title} (${loan.status})`);
  });

  // Test lender query
  const lenderQuery = { "lender.address": rahulAddress };
  const lentLoans = await Loan.find(lenderQuery);
  console.log("\nRahul (Lender) query:", JSON.stringify(lenderQuery));
  console.log("Results:", lentLoans.length);
  lentLoans.forEach((loan) => {
    console.log(`  - ${loan.title} (${loan.status})`);
    console.log(`    Lender in DB: ${loan.lender?.address}`);
  });

  // Show all loans
  console.log("\n📋 All loans in DB:");
  const allLoans = await Loan.find();
  allLoans.forEach((loan) => {
    console.log(`\n  ${loan.title}`);
    console.log(`    Borrower: ${loan.borrower.address}`);
    console.log(`    Lender: ${loan.lender?.address || "None"}`);
    console.log(`    Status: ${loan.status}`);
  });

  process.exit(0);
}

testUserLoans();
