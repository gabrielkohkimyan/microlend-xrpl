const xrplClient = require("./xrplClient");
const rlusdService = require("./services/rlusdService");
require("dotenv").config();

async function issueTestRLUSD() {
  try {
    console.log("🔗 Connecting to XRPL...");
    await xrplClient.connect();
    rlusdService.initialize();

    const systemWallet = xrplClient.importWallet(
      process.env.SYSTEM_WALLET_SEED
    );
    console.log("💵 RLUSD Issuer:", systemWallet.address);

    // Get recipient address from command line
    const recipientAddress = process.argv[2];

    if (!recipientAddress) {
      console.log(
        "\n❌ Usage: node issueTestRLUSD.js <recipient_address> [amount]"
      );
      console.log("   Example: node issueTestRLUSD.js rABC123... 1000\n");
      process.exit(1);
    }

    const amount = process.argv[3] || "1000";

    console.log(`\n💰 Issuing ${amount} RLUSD to ${recipientAddress}...`);

    // Send RLUSD from issuer (system wallet) to recipient
    const result = await rlusdService.sendRLUSD(
      systemWallet,
      recipientAddress,
      amount
    );

    console.log("\n✅ RLUSD issued successfully!");
    console.log("   TX Hash:", result.txHash);
    console.log("   Amount:", result.amount, "RLUSD");
    console.log("\n");
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await xrplClient.disconnect();
    process.exit(0);
  }
}

issueTestRLUSD();
