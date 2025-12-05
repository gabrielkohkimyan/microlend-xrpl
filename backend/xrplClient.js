const xrpl = require("xrpl");
require("dotenv").config();

class XRPLClient {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.rlusdIssuer = process.env.RLUSD_ISSUER;
  }

  async connect() {
    try {
      this.client = new xrpl.Client(process.env.XRPL_NETWORK);
      await this.client.connect();
      this.isConnected = true;
      console.log("✅ Connected to XRPL Testnet");
      return true;
    } catch (error) {
      console.error("❌ XRPL Connection Error:", error);
      return false;
    }
  }

  async disconnect() {
    if (this.client && this.isConnected) {
      await this.client.disconnect();
      this.isConnected = false;
      console.log("Disconnected from XRPL");
    }
  }

  // Create and fund a new wallet
  async createWallet() {
    try {
      const wallet = xrpl.Wallet.generate();
      console.log("Generated wallet:", wallet.address);

      // Fund from testnet faucet
      const fundResult = await this.client.fundWallet(wallet);

      console.log("✅ Wallet funded:", fundResult.balance, "XRP");

      return {
        address: wallet.address,
        seed: wallet.seed,
        publicKey: wallet.publicKey,
        balance: fundResult.balance,
      };
    } catch (error) {
      console.error("Error creating wallet:", error);
      throw error;
    }
  }

  // Import wallet from seed
  importWallet(seed) {
    return xrpl.Wallet.fromSeed(seed);
  }

  // Get account balance and info
  async getAccountInfo(address) {
    try {
      const response = await this.client.request({
        command: "account_info",
        account: address,
        ledger_index: "validated",
      });
      return response.result;
    } catch (error) {
      console.error("Error fetching account info:", error);
      return null;
    }
  }

  // Get account balances including RLUSD
  async getBalances(address) {
    try {
      const balances = await this.client.request({
        command: "account_lines",
        account: address,
        ledger_index: "validated",
      });

      return balances.result.lines;
    } catch (error) {
      console.error("Error fetching balances:", error);
      return [];
    }
  }

  // Check if account has RLUSD trust line
  // In xrplClient.js, replace the hasRLUSDTrustLine method:

  // Replace the hasRLUSDTrustLine method with this:

  async hasRLUSDTrustLine(address) {
    try {
      const lines = await this.getBalances(address);

      // Get the issuer dynamically if not set
      const issuer = this.rlusdIssuer || this.getRLUSDIssuer();

      return lines.some(
        (line) => line.currency === "USD" && line.account === issuer
      );
    } catch (error) {
      console.error("Error checking RLUSD trust line:", error);
      return false;
    }
  }

  getRLUSDIssuer() {
    if (process.env.RLUSD_ISSUER === "USE_SYSTEM_WALLET") {
      if (!process.env.SYSTEM_WALLET_SEED) {
        throw new Error("System wallet not configured");
      }

      try {
        const wallet = xrpl.Wallet.fromSeed(process.env.SYSTEM_WALLET_SEED);
        return wallet.address;
      } catch (error) {
        console.warn("⚠️  System wallet seed invalid, using placeholder");
        return "rXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX";
      }
    }
    return process.env.RLUSD_ISSUER;
  }
}

module.exports = new XRPLClient();
