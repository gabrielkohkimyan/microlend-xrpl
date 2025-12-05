const mongoose = require("mongoose");
const Loan = require("./models/Loan");
const User = require("./models/User");
require("dotenv").config();

async function checkLoans() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const users = await User.find();
    console.log("\n📊 Users:");
    users.forEach((user) => {
      console.log(`  ${user.name} (${user.xrplAddress})`);
      console.log(`    Borrowed: ${user.loansCreated.length}`);
      console.log(`    Lent: ${user.loansFunded.length}`);
    });

    const loans = await Loan.find();
    console.log(`\n📋 Total Loans: ${loans.length}`);
    loans.forEach((loan) => {
      console.log(`\n  ${loan.title}`);
      console.log(`    Status: ${loan.status}`);
      console.log(`    Borrower: ${loan.borrower.address}`);
      console.log(`    Lender: ${loan.lender?.address || "None"}`);
    });

    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkLoans();
