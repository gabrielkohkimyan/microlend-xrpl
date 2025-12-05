const xrplClient = require("./xrplClient");
const rlusdService = require("./services/rlusdService");
require("dotenv").config();

async function checkSystemWallet() {
  try {
    console.log("🔍 Checking system wallet...\n");

    await xrplClient.connect();
    rlusdService.initialize();

    const systemWallet = xrplClient.importWallet(
      process.env.SYSTEM_WALLET_SEED
    );

    console.log("System Wallet Address:", systemWallet.address);

    // Get account info
    const accountInfo = await xrplClient.getAccountInfo(systemWallet.address);

    if (accountInfo) {
      const xrpBalance = parseInt(accountInfo.account_data.Balance) / 1000000;
      console.log("XRP Balance:", xrpBalance, "XRP");

      if (xrpBalance < 10) {
        console.log("⚠️  LOW XRP! Need to fund system wallet.");
      } else {
        console.log("✅ XRP balance is good");
      }
    } else {
      console.log("❌ System wallet not found on ledger!");
      console.log("   Need to fund it from testnet faucet");
    }

    // Check trust lines
    const balances = await xrplClient.getBalances(systemWallet.address);
    console.log("\nTrust lines:", balances.length);

    console.log("\nSystem wallet is the USD issuer.");
    console.log("It creates USD when sending to users.\n");
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await xrplClient.disconnect();
    process.exit(0);
  }
}

checkSystemWallet();
