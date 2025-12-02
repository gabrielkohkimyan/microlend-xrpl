const mongoose = require("mongoose");
const Loan = require("./models/Loan");
require("dotenv").config();

async function deleteOldLoan() {
  await mongoose.connect(process.env.MONGODB_URI);

  console.log("\n🗑️  Deleting old loan...\n");

  // Delete the loan with 2026 escrows
  const result = await Loan.deleteOne({ title: "Coding Bootcamp Fees" });

  if (result.deletedCount > 0) {
    console.log("✅ Old loan deleted!\n");
  } else {
    console.log("⚠️  Loan not found\n");
  }

  await mongoose.disconnect();
  process.exit(0);
}

deleteOldLoan();
