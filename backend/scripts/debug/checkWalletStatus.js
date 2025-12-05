const mongoose = require("mongoose");
const User = require("./models/User");
const xrpl = require("xrpl");
require("dotenv").config();

async function checkWalletStatus() {
  await mongoose.connect(process.env.MONGODB_URI);

  const client = new xrpl.Client("wss://testnet.xrpl-labs.com");
  await client.connect();

  console.log("\n📊 CHECKING WALLET STATUS\n");

  const priya = await User.findOne({ name: "Priya Student" });
  const rahul = await User.findOne({ name: "Rahul Investor" });

  if (!priya || !rahul) {
    console.log("❌ Users not found");
    process.exit(1);
  }

  // Check Priya
  console.log("👤 PRIYA (Borrower):");
  console.log("   Address:", priya.xrplAddress);
  try {
    const priyaInfo = await client.request({
      command: "account_info",
      account: priya.xrplAddress,
      ledger_index: "validated",
    });

    const balance = xrpl.dropsToXrp(priyaInfo.result.account_data.Balance);
    const sequence = priyaInfo.result.account_data.Sequence;
    const ownerCount = priyaInfo.result.account_data.OwnerCount;
    const reserve = 10 + ownerCount * 2; // Base reserve + owner reserve
    const available = balance - reserve;

    console.log("   ✅ Account EXISTS");
    console.log("   Balance:", balance, "XRP");
    console.log("   Reserve:", reserve, "XRP");
    console.log("   Available:", available, "XRP");
    console.log("   Sequence:", sequence);
    console.log("   Owner Count:", ownerCount);
  } catch (error) {
    console.log("   ❌ Account NOT FUNDED");
    console.log("   This is the problem! Priya needs XRP first.");
  }

  console.log("");

  // Check Rahul
  console.log("👤 RAHUL (Lender):");
  console.log("   Address:", rahul.xrplAddress);
  try {
    const rahulInfo = await client.request({
      command: "account_info",
      account: rahul.xrplAddress,
      ledger_index: "validated",
    });

    const balance = xrpl.dropsToXrp(rahulInfo.result.account_data.Balance);
    const sequence = rahulInfo.result.account_data.Sequence;
    const ownerCount = rahulInfo.result.account_data.OwnerCount;
    const reserve = 10 + ownerCount * 2; // Base reserve + owner reserve
    const available = balance - reserve;

    console.log("   ✅ Account EXISTS");
    console.log("   Balance:", balance, "XRP");
    console.log("   Reserve:", reserve, "XRP");
    console.log("   Available:", available, "XRP");
    console.log("   Sequence:", sequence);
    console.log("   Owner Count:", ownerCount);

    console.log("");
    console.log("📋 ESCROW REQUIREMENTS:");
    console.log("   Need for 3 escrows:");
    console.log("   - Escrow amounts: 30 XRP (10 + 10 + 10)");
    console.log("   - Escrow reserves: 6 XRP (3 escrows x 2 XRP)");
    console.log("   - Total needed: 36 XRP");
    console.log("   - Rahul has available:", available, "XRP");

    if (available < 36) {
      console.log(
        "   ❌ NOT ENOUGH! Need",
        (36 - available).toFixed(2),
        "more XRP"
      );
    } else {
      console.log("   ✅ Sufficient balance");
    }
  } catch (error) {
    console.log("   ❌ Account NOT FUNDED");
    console.log("   Rahul needs XRP from faucet!");
  }

  console.log("");
  console.log("=".repeat(80));
  console.log("💡 SOLUTIONS:");
  console.log("=".repeat(80));
  console.log("");
  console.log("If Priya not funded:");
  console.log("   Go to: https://faucet.tequ.dev/");
  console.log("   Enter:", priya.xrplAddress);
  console.log("");
  console.log("If Rahul needs more XRP:");
  console.log("   Go to: https://faucet.tequ.dev/");
  console.log("   Enter:", rahul.xrplAddress);
  console.log("   (You can use faucet multiple times)");
  console.log("");
  console.log("Alternative: Reduce escrow amounts in createDemoLoan.js");
  console.log("   Change totalAmount from 30 to 15");
  console.log("   Change each milestone from 10 to 5");
  console.log("");

  await client.disconnect();
  await mongoose.disconnect();
  process.exit(0);
}

checkWalletStatus();
