const xrpl = require("xrpl");
const xrplClient = require("../xrplClient");

class ReputationService {
  constructor() {
    this.systemWallet = null;
    this.currencyCode = "TRS"; // Changed from 'TRUST' to 'TRS'
  }

  async initialize() {
    try {
      const seed = process.env.SYSTEM_WALLET_SEED;

      if (!seed) {
        console.warn(
          "⚠️  SYSTEM_WALLET_SEED not set - reputation tokens disabled"
        );
        return;
      }

      console.log("🔑 Loading system wallet...");
      this.systemWallet = xrplClient.importWallet(seed);
      console.log("✅ Reputation system initialized");
      console.log("   Address:", this.systemWallet.address);
    } catch (error) {
      console.error("❌ Reputation initialization failed:", error.message);
      console.warn("⚠️  Continuing without reputation tokens...");
      this.systemWallet = null;
    }
  }

  // Issue TRS (reputation) tokens to user
  async issueTrustTokens(userAddress, amount, reason) {
    try {
      // ✅ ADD: Skip if disabled
      if (process.env.DISABLE_REPUTATION === "true") {
        console.log(
          `   ⏭️  Reputation disabled - skipping ${amount} tokens for ${reason}`
        );
        return { success: true, skipped: true };
      }

      if (!this.systemWallet) {
        throw new Error("System wallet not initialized");
      }

      console.log(`Issuing ${amount} TRS tokens to ${userAddress}`);

      const payment = {
        TransactionType: "Payment",
        Account: this.systemWallet.address,
        Destination: userAddress,
        Amount: {
          currency: this.currencyCode, // 'TRS'
          value: amount.toString(),
          issuer: this.systemWallet.address,
        },
        Memos: [
          {
            Memo: {
              MemoType: xrpl.convertStringToHex("reputation_award"),
              MemoData: xrpl.convertStringToHex(reason),
            },
          },
        ],
      };

      const prepared = await xrplClient.client.autofill(payment);
      const signed = this.systemWallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult === "tesSUCCESS") {
        console.log("✅ TRS tokens issued");
        return {
          success: true,
          txHash: result.result.hash,
          amount: amount,
        };
      } else {
        throw new Error("Token issuance failed");
      }
    } catch (error) {
      console.error("Error issuing TRS tokens:", error);
      throw error;
    }
  }

  // Setup trust line for TRS tokens
  async setupTrustTokenLine(wallet) {
    try {
      if (!this.systemWallet) {
        throw new Error("System wallet not initialized");
      }

      const trustSetTx = {
        TransactionType: "TrustSet",
        Account: wallet.address,
        LimitAmount: {
          currency: this.currencyCode, // 'TRS'
          issuer: this.systemWallet.address,
          value: "1000000",
        },
      };

      const prepared = await xrplClient.client.autofill(trustSetTx);
      const signed = wallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      return result.result.meta.TransactionResult === "tesSUCCESS";
    } catch (error) {
      console.error("Error setting up TRS token line:", error);
      throw error;
    }
  }

  // Get reputation score (TRS token balance)
  async getReputationScore(address) {
    try {
      if (!this.systemWallet) return 0;

      const lines = await xrplClient.getBalances(address);
      const trustLine = lines.find(
        (line) =>
          line.currency === this.currencyCode &&
          line.account === this.systemWallet.address
      );

      return trustLine ? parseFloat(trustLine.balance) : 0;
    } catch (error) {
      console.error("Error getting reputation score:", error);
      return 0;
    }
  }

  // Mint completion NFT
  async mintCompletionNFT(borrowerWallet, loanData) {
    try {
      const metadata = {
        type: "loan_completion_certificate",
        loanTitle: loanData.title,
        amount: loanData.totalAmount,
        completedDate: new Date().toISOString(),
        borrower: loanData.borrower.name,
      };

      const nftMintTx = {
        TransactionType: "NFTokenMint",
        Account: borrowerWallet.address,
        URI: xrpl.convertStringToHex(JSON.stringify(metadata)),
        Flags: 8, // Transferable
        NFTokenTaxon: 0,
      };

      const prepared = await xrplClient.client.autofill(nftMintTx);
      const signed = borrowerWallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult === "tesSUCCESS") {
        console.log("✅ Completion NFT minted");
        return {
          success: true,
          txHash: result.result.hash,
        };
      }
    } catch (error) {
      console.error("Error minting NFT:", error);
      throw error;
    }
  }
}

module.exports = new ReputationService();
