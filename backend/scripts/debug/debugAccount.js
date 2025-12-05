const xrplClient = require("./xrplClient");
const xrpl = require("xrpl");

async function debug() {
  const address = process.argv[2];

  if (!address) {
    console.log("Usage: node debugAccount.js <address>");
    process.exit(1);
  }

  try {
    await xrplClient.connect();

    console.log("\n🔍 Checking account:", address);
    console.log("=".repeat(60));

    // Get account info
    const accountInfo = await xrplClient.client.request({
      command: "account_info",
      account: address,
      ledger_index: "validated",
    });

    const account = accountInfo.result.account_data;

    console.log("\n💰 Balance:", xrpl.dropsToXrp(account.Balance), "XRP");
    console.log("📊 Sequence:", account.Sequence);
    console.log("🏷️  Owner Count:", account.OwnerCount);
    console.log("🔒 Flags:", account.Flags);

    // Decode flags
    const flags = [];
    if (account.Flags & 0x00100000)
      flags.push(
        "lsfDepositAuth (Requires authorization for incoming payments)"
      );
    if (account.Flags & 0x00010000)
      flags.push("lsfDisallowXRP (Cannot receive XRP)");
    if (account.Flags & 0x00040000)
      flags.push("lsfRequireDestTag (Requires destination tag)");

    if (flags.length > 0) {
      console.log("\n⚠️  Account Flags:");
      flags.forEach((f) => console.log("   -", f));
    } else {
      console.log("\n✅ No restrictive flags set");
    }

    // Calculate reserves
    const baseReserve = 10; // XRP
    const ownerReserve = 2; // XRP per object
    const totalReserve = baseReserve + account.OwnerCount * ownerReserve;
    const availableBalance =
      parseFloat(xrpl.dropsToXrp(account.Balance)) - totalReserve;

    console.log("\n💵 Reserves:");
    console.log("   Base Reserve:", baseReserve, "XRP");
    console.log(
      "   Owner Reserve:",
      ownerReserve,
      "XRP x",
      account.OwnerCount,
      "=",
      account.OwnerCount * ownerReserve,
      "XRP"
    );
    console.log("   Total Reserve:", totalReserve, "XRP");
    console.log("   Available Balance:", availableBalance.toFixed(2), "XRP");

    await xrplClient.disconnect();
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    await xrplClient.disconnect();
  }
}

debug();
