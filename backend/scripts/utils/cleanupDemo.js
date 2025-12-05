const mongoose = require("mongoose");
const User = require("./models/User");
const Loan = require("./models/Loan");
require("dotenv").config();

async function cleanupDemo() {
  await mongoose.connect(process.env.MONGODB_URI);

  console.log("\n🗑️  Cleaning up demo data...\n");

  // Delete demo loans
  const loansResult = await Loan.deleteMany({
    $or: [
      { title: /DEMO/i },
      { title: /Quick Bootcamp/i },
      { title: /Coding Bootcamp/i },
    ],
  });
  console.log(`✅ Deleted ${loansResult.deletedCount} demo loans`);

  // Delete demo users
  const usersResult = await User.deleteMany({
    $or: [
      { name: "Priya Student" },
      { name: "Rahul Investor" },
      { email: /demo\.com$/ },
    ],
  });
  console.log(`✅ Deleted ${usersResult.deletedCount} demo users`);

  console.log("\n🎉 Demo cleanup complete!\n");

  await mongoose.disconnect();
  process.exit(0);
}

cleanupDemo();
