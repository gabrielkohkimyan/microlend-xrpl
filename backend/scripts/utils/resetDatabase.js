const mongoose = require("mongoose");
const User = require("./models/User");
const Loan = require("./models/Loan");
require("dotenv").config();

async function resetDatabase() {
  await mongoose.connect(process.env.MONGODB_URI);

  console.log("\n⚠️  RESETTING ENTIRE DATABASE...\n");

  const loansCount = await Loan.countDocuments();
  const usersCount = await User.countDocuments();

  console.log(`Found ${loansCount} loans and ${usersCount} users`);
  console.log("");

  await Loan.deleteMany({});
  console.log("✅ Deleted all loans");

  await User.deleteMany({});
  console.log("✅ Deleted all users");

  console.log("\n🎉 Database reset complete - Fresh start!\n");

  await mongoose.disconnect();
  process.exit(0);
}

resetDatabase();
