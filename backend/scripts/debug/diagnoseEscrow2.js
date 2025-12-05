const mongoose = require("mongoose");
const User = require("../../models/User");
const xrpl = require("xrpl");
require("dotenv").config();

async function diagnoseEscrow2() {
  await mongoose.connect(process.env.MONGODB_URI);

  const client = new xrpl.Client("wss://testnet.xrpl-labs.com");
  await client.connect();

  const lender = await User.findOne({ name: "Rahul Investor" });
  if (!lender) {
    console.log("❌ Rahul not found");
    process.exit(1);
  }

  const lenderSeed = process.argv[2];
  if (!lenderSeed) {
    console.log("Usage: node diagnoseEscrow2.js <lender_seed>");
    process.exit(1);
  }

  const lenderWallet = xrpl.Wallet.fromSeed(lenderSeed);
  const borrower = await User.findOne({ name: "Priya Student" });

  console.log("\n🔍 DIAGNOSING ESCROW 2 ISSUE\n");
  console.log("Lender:", lender.xrplAddress);
  console.log("Wallet from seed:", lenderWallet.address);
  console.log(
    "Match:",
    lenderWallet.address === lender.xrplAddress ? "✅" : "❌"
  );
  console.log("");

  // Get initial state
  const info = await client.request({
    command: "account_info",
    account: lender.xrplAddress,
    ledger_index: "validated",
  });

  const balance = xrpl.dropsToXrp(info.result.account_data.Balance);
  const ownerCount = info.result.account_data.OwnerCount;
  const reserve = 10 + ownerCount * 2;
  const available = balance - reserve;

  console.log("📊 BEFORE ANY ESCROWS:");
  console.log("   Balance:", balance, "XRP");
  console.log("   Owner Count:", ownerCount);
  console.log("   Reserve:", reserve, "XRP");
  console.log("   Available:", available, "XRP");
  console.log("");

  // Try escrow 1
  console.log("🧪 TEST: Creating Escrow 1 (5 XRP)...");
  const rippleEpoch = 946684800;
  const finishAfter1 = Math.floor(Date.now() / 1000) + 30 - rippleEpoch;

  const escrow1 = {
    TransactionType: "EscrowCreate",
    Account: lenderWallet.address,
    Destination: borrower.xrplAddress,
    Amount: xrpl.xrpToDrops("5"),
    FinishAfter: finishAfter1,
  };

  const prepared1 = await client.autofill(escrow1);
  console.log("   Fee:", xrpl.dropsToXrp(prepared1.Fee), "XRP");

  const signed1 = lenderWallet.sign(prepared1);
  const result1 = await client.submitAndWait(signed1.tx_blob);

  console.log("   Result:", result1.result.meta.TransactionResult);

  if (result1.result.meta.TransactionResult === "tesSUCCESS") {
    console.log("   ✅ Escrow 1 SUCCESS");
    console.log("   Sequence:", result1.result.tx_json.Sequence);
    console.log("   Hash:", result1.result.hash);
  } else {
    console.log("   ❌ Escrow 1 FAILED");
    process.exit(1);
  }

  // Wait 2 seconds
  console.log("\n⏳ Waiting 2 seconds...\n");
  await new Promise((r) => setTimeout(r, 2000));

  // Check state after escrow 1
  const info2 = await client.request({
    command: "account_info",
    account: lender.xrplAddress,
    ledger_index: "validated",
  });

  const balance2 = xrpl.dropsToXrp(info2.result.account_data.Balance);
  const ownerCount2 = info2.result.account_data.OwnerCount;
  const reserve2 = 10 + ownerCount2 * 2;
  const available2 = balance2 - reserve2;

  console.log("📊 AFTER ESCROW 1:");
  console.log("   Balance:", balance2, "XRP (was", balance, ")");
  console.log("   Owner Count:", ownerCount2, "(was", ownerCount, ")");
  console.log("   Reserve:", reserve2, "XRP (was", reserve, ")");
  console.log(
    "   Available:",
    available2,
    "XRP (was",
    available.toFixed(2),
    ")"
  );
  console.log("   Cost:", (balance - balance2).toFixed(4), "XRP");
  console.log("");

  // Try escrow 2
  console.log("🧪 TEST: Creating Escrow 2 (5 XRP)...");
  console.log("   Available:", available2, "XRP");
  console.log("   Need: ~7 XRP (5 + 2 reserve)");

  if (available2 < 7) {
    console.log("   ❌ PROBLEM FOUND! Not enough available XRP");
    console.log("   Missing:", (7 - available2).toFixed(2), "XRP");
    console.log(
      "\n💡 SOLUTION: Get more XRP from faucet or reduce escrow amounts\n"
    );
    process.exit(1);
  }

  const finishAfter2 = Math.floor(Date.now() / 1000) + 35 - rippleEpoch;

  const escrow2 = {
    TransactionType: "EscrowCreate",
    Account: lenderWallet.address,
    Destination: borrower.xrplAddress,
    Amount: xrpl.xrpToDrops("5"),
    FinishAfter: finishAfter2,
  };

  try {
    const prepared2 = await client.autofill(escrow2);
    console.log("   Fee:", xrpl.dropsToXrp(prepared2.Fee), "XRP");

    const signed2 = lenderWallet.sign(prepared2);
    const result2 = await client.submitAndWait(signed2.tx_blob);

    console.log("   Result:", result2.result.meta.TransactionResult);

    if (result2.result.meta.TransactionResult === "tesSUCCESS") {
      console.log("   ✅ Escrow 2 SUCCESS!");
    } else {
      console.log(
        "   ❌ Escrow 2 FAILED:",
        result2.result.meta.TransactionResult
      );
      console.log("\n📋 Full result:");
      console.log(JSON.stringify(result2.result, null, 2));
    }
  } catch (error) {
    console.log("   ❌ Exception:", error.message);
  }

  await client.disconnect();
  await mongoose.disconnect();
  process.exit(0);
}

diagnoseEscrow2();
