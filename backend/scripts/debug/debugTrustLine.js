const xrplClient = require("./xrplClient");
const rlusdService = require("./services/rlusdService");
require("dotenv").config();

async function debugTrustLine() {
  const userAddress = process.argv[2];

  if (!userAddress) {
    console.log("Usage: node debugTrustLine.js <user_address>");
    console.log("Example: node debugTrustLine.js rABC123...");
    process.exit(1);
  }

  try {
    await xrplClient.connect();
    rlusdService.initialize();

    console.log("\n🔍 DEBUGGING TRUST LINES\n");
    console.log("User Address:", userAddress);
    console.log("Expected Issuer:", rlusdService.rlusdIssuer);

    // Get all trust lines for user
    const lines = await xrplClient.getBalances(userAddress);

    console.log("\n📋 Trust Lines Found:", lines.length);

    if (lines.length === 0) {
      console.log("❌ NO TRUST LINES FOUND!");
    } else {
      console.log("\nDetails:");
      lines.forEach((line, i) => {
        console.log(`\n${i + 1}. Currency: ${line.currency}`);
        console.log(`   Issuer: ${line.account}`);
        console.log(`   Balance: ${line.balance}`);
        console.log(`   Limit: ${line.limit}`);
      });
    }

    // Check specifically for USD trust line
    const hasUSD = await xrplClient.hasRLUSDTrustLine(userAddress);
    console.log("\n✅ Has USD Trust Line?", hasUSD);

    // Check what the check is looking for
    console.log("\n🔎 Trust Line Check Details:");
    console.log("Looking for:");
    console.log("  Currency: USD");
    console.log("  Issuer:", rlusdService.rlusdIssuer);

    const usdLine = lines.find(
      (line) =>
        line.currency === "USD" && line.account === rlusdService.rlusdIssuer
    );

    if (usdLine) {
      console.log("\n✅ FOUND MATCHING USD TRUST LINE!");
      console.log("   This should work...");
    } else {
      console.log("\n❌ NO MATCHING USD TRUST LINE FOUND");
      console.log("\nPossible issues:");
      console.log("1. Trust line not created yet");
      console.log("2. Wrong issuer address");
      console.log("3. Currency code mismatch");
    }
  } catch (error) {
    console.error("\n❌ Error:", error.message);
  } finally {
    await xrplClient.disconnect();
    process.exit(0);
  }
}

debugTrustLine();
