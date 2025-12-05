const xrpl = require("xrpl");
const xrplClient = require("../xrplClient");
const USE_XRP_MODE = !process.env.RLUSD_ISSUER;

class RLUSDService {
  constructor() {
    this.rlusdIssuer = null;
  }

  initialize() {
    if (!this.rlusdIssuer) {
      try {
        this.rlusdIssuer = xrplClient.getRLUSDIssuer();
      } catch (error) {
        console.warn("⚠️  Could not initialize RLUSD issuer:", error.message);
      }
    }
  }

  // Setup RLUSD trust line for a wallet
  async setupTrustLine(wallet, limitAmount = "10000000") {
    this.initialize(); // Initialize only when needed
    try {
      if (USE_XRP_MODE) {
        console.log("⚠️  Running in XRP mode (no RLUSD trust line needed)");
        return { success: true, message: "XRP mode - no trust line needed" };
      }

      const trustSetTx = {
        TransactionType: "TrustSet",
        Account: wallet.address,
        LimitAmount: {
          currency: "USD",
          issuer: this.rlusdIssuer,
          value: limitAmount,
        },
      };

      const prepared = await xrplClient.client.autofill(trustSetTx);
      const signed = wallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult === "tesSUCCESS") {
        console.log("✅ RLUSD trust line created");
        return {
          success: true,
          txHash: result.result.hash,
          message: "Trust line created successfully",
        };
      } else {
        throw new Error("Trust line creation failed");
      }
    } catch (error) {
      console.error("Error setting up trust line:", error);
      throw error;
    }
  }

  // Send RLUSD payment
  async sendRLUSD(senderWallet, destinationAddress, amount) {
    try {
      console.log(`\n💸 Sending ${amount} USD...`);
      console.log(`   From: ${senderWallet.address}`);
      console.log(`   To: ${destinationAddress}`);

      // Check if destination has trust line
      const hasRLUSD = await xrplClient.hasRLUSDTrustLine(destinationAddress);
      if (!hasRLUSD) {
        console.log("⚠️  Destination does not have USD trust line!");
        throw new Error("Recipient must have USD trust line set up");
      }

      // Check sender XRP balance
      const senderInfo = await xrplClient.getAccountInfo(senderWallet.address);
      const senderXRP = parseInt(senderInfo.account_data.Balance) / 1000000;
      console.log(`   Sender XRP: ${senderXRP}`);

      if (senderXRP < 1) {
        throw new Error("Insufficient XRP for transaction fees");
      }

      const payment = {
        TransactionType: "Payment",
        Account: senderWallet.address,
        Destination: destinationAddress,
        Amount: {
          currency: "USD",
          value: amount.toString(),
          issuer: this.rlusdIssuer,
        },
      };

      console.log("   Preparing transaction...");
      const prepared = await xrplClient.client.autofill(payment);

      console.log("   Signing...");
      const signed = senderWallet.sign(prepared);

      console.log("   Submitting to ledger...");
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      console.log(`   Result: ${result.result.meta.TransactionResult}`);

      if (result.result.meta.TransactionResult === "tesSUCCESS") {
        console.log("✅ USD payment successful!");
        console.log(`   TX: ${result.result.hash}\n`);
        return {
          success: true,
          txHash: result.result.hash,
          amount: amount,
        };
      } else {
        throw new Error(
          `Transaction failed: ${result.result.meta.TransactionResult}`
        );
      }
    } catch (error) {
      console.error("❌ Error sending USD:", error.message);
      console.error("   Full error:", error);
      throw error;
    }
  }

  // Get RLUSD balance
  async getRLUSDBalance(address) {
    try {
      if (USE_XRP_MODE) {
        const accountInfo = await xrplClient.getAccountInfo(address);
        if (accountInfo) {
          const xrpBalance =
            parseInt(accountInfo.account_data.Balance) / 1000000;
          return xrpBalance;
        }
        return 0;
      }
      const lines = await xrplClient.getBalances(address);
      const rlusdLine = lines.find(
        (line) => line.currency === "USD" && line.account === this.rlusdIssuer
      );

      return rlusdLine ? parseFloat(rlusdLine.balance) : 0;
    } catch (error) {
      console.error("Error getting RLUSD balance:", error);
      return 0;
    }
  }

  // Request RLUSD from faucet (for testing)
  async requestRLUSDFromFaucet(walletAddress, amount = "1000") {
    try {
      // Note: This is a placeholder. In real scenario, you'd use tryrlusd.com
      // or have a funded system wallet to distribute RLUSD
      console.log(
        `⚠️  Manual step: Get RLUSD from tryrlusd.com for ${walletAddress}`
      );

      return {
        success: true,
        message: "Please visit tryrlusd.com to get testnet RLUSD",
        address: walletAddress,
      };
    } catch (error) {
      console.error("Error requesting RLUSD:", error);
      throw error;
    }
  }
}

module.exports = new RLUSDService();
