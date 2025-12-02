const xrpl = require("xrpl");
const xrplClient = require("../xrplClient");

class EscrowService {
  constructor() {
    this.rlusdIssuer = null;
  }

  initialize() {
    this.rlusdIssuer = xrplClient.getRLUSDIssuer();
  }

  // Create escrow for milestone (RLUSD version)
  async createMilestoneEscrow(
    lenderWallet,
    borrowerAddress,
    amountUSD,
    finishAfterDays
  ) {
    try {
      console.log(
        `Creating escrow: ${amountUSD} RLUSD from ${lenderWallet.address} to ${borrowerAddress}`
      );

      // Calculate finish time (Ripple epoch = seconds since Jan 1, 2000)
      const rippleEpoch = 946684800;
      const finishDate = new Date();
      finishDate.setDate(finishDate.getDate() + finishAfterDays);
      const finishAfterRipple =
        Math.floor(finishDate.getTime() / 1000) - rippleEpoch;

      // Note: XRPL doesn't support escrow for issued currencies yet
      // So we'll use a workaround: Send to escrow wallet, then programmatic release
      // For demo, we'll use XRP escrow but document RLUSD equivalent

      const escrowTx = {
        TransactionType: "EscrowCreate",
        Account: lenderWallet.address,
        Destination: borrowerAddress,
        Amount: xrpl.xrpToDrops(amountUSD), // Using XRP equivalent for escrow
        FinishAfter: finishAfterRipple,
        Memos: [
          {
            Memo: {
              MemoType: xrpl.convertStringToHex("microlend_milestone"),
              MemoData: xrpl.convertStringToHex(
                JSON.stringify({
                  rlusdAmount: amountUSD,
                  timestamp: new Date().toISOString(),
                })
              ),
            },
          },
        ],
      };

      const prepared = await xrplClient.client.autofill(escrowTx);
      const signed = lenderWallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult === "tesSUCCESS") {
        console.log("✅ Escrow created successfully");
        return {
          success: true,
          escrowSequence: result.result.Sequence,
          txHash: result.result.hash,
          finishDate: finishDate,
        };
      } else {
        throw new Error(
          "Escrow creation failed: " + result.result.meta.TransactionResult
        );
      }
    } catch (error) {
      console.error("Error creating escrow:", error);
      throw error;
    }
  }

  // Release milestone escrow
  async releaseMilestoneEscrow(borrowerWallet, lenderAddress, escrowSequence) {
    try {
      console.log(`\n🔓 Attempting to release escrow...`);
      console.log(`   Owner (Lender): ${lenderAddress}`);
      console.log(`   Beneficiary (Borrower): ${borrowerWallet.address}`);
      console.log(`   Escrow Sequence: ${escrowSequence}`);

      if (!escrowSequence) {
        throw new Error("Escrow sequence number is missing");
      }

      // Check if escrow still exists
      const escrows = await this.getAccountEscrows(lenderAddress);
      const targetEscrow = escrows.find(
        (e) => e.PreviousTxnLgrSeq === escrowSequence
      );

      if (!targetEscrow) {
        console.log("   ⚠️  Escrow not found on ledger");
        console.log("   Possible reasons:");
        console.log("     - Already released");
        console.log("     - Cancelled");
        console.log("     - Expired");

        // Mark as released anyway since escrow doesn't exist
        return {
          success: true,
          txHash: null,
          message: "Escrow not found (may have been released already)",
        };
      }

      // Check if it's ready to finish
      const now = Math.floor(Date.now() / 1000);
      const rippleEpoch = 946684800;
      const nowRippleTime = now - rippleEpoch;
      const finishAfter = targetEscrow.FinishAfter;

      if (nowRippleTime < finishAfter) {
        const waitSeconds = finishAfter - nowRippleTime;
        const waitMinutes = Math.ceil(waitSeconds / 60);
        throw new Error(
          `Escrow cannot be released yet. Wait ${waitMinutes} minute(s). Finish time: ${new Date(
            (finishAfter + rippleEpoch) * 1000
          ).toLocaleString()}`
        );
      }

      console.log("   ✅ Escrow is ready to finish");

      const finishTx = {
        TransactionType: "EscrowFinish",
        Account: borrowerWallet.address,
        Owner: lenderAddress,
        OfferSequence: parseInt(escrowSequence),
      };

      const prepared = await xrplClient.client.autofill(finishTx);
      const signed = borrowerWallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      const txResult = result.result.meta.TransactionResult;
      console.log("   Transaction result:", txResult);

      if (txResult === "tesSUCCESS") {
        console.log("✅ Escrow released successfully");
        return {
          success: true,
          txHash: result.result.hash,
        };
      } else if (txResult === "tecNO_TARGET") {
        return {
          success: true,
          txHash: null,
          message: "Escrow already released",
        };
      } else {
        throw new Error("Escrow release failed: " + txResult);
      }
    } catch (error) {
      console.error("❌ Error releasing escrow:", error.message);
      throw error;
    }
  }

  // Cancel escrow (if needed before finish time)
  async cancelEscrow(ownerWallet, escrowSequence) {
    try {
      const cancelTx = {
        TransactionType: "EscrowCancel",
        Account: ownerWallet.address,
        Owner: ownerWallet.address,
        OfferSequence: escrowSequence,
      };

      const prepared = await xrplClient.client.autofill(cancelTx);
      const signed = ownerWallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      return result.result.meta.TransactionResult === "tesSUCCESS";
    } catch (error) {
      console.error("Error cancelling escrow:", error);
      throw error;
    }
  }

  // Get all escrows for an account
  async getAccountEscrows(address) {
    try {
      const response = await xrplClient.client.request({
        command: "account_objects",
        account: address,
        type: "escrow",
        ledger_index: "validated",
      });

      return response.result.account_objects || [];
    } catch (error) {
      console.error("Error fetching escrows:", error);
      return [];
    }
  }

  // Find escrow by destination (fallback if sequence is lost)
  async findEscrowByDestination(ownerAddress, destinationAddress) {
    try {
      const escrows = await this.getAccountEscrows(ownerAddress);

      // Find escrows to this destination
      const matchingEscrows = escrows.filter(
        (e) => e.Destination === destinationAddress
      );

      if (matchingEscrows.length === 0) {
        return null;
      }

      // Return the oldest pending escrow (FIFO)
      return matchingEscrows[0];
    } catch (error) {
      console.error("Error finding escrow:", error);
      return null;
    }
  }

  // Get escrow sequence from account escrows
  async getEscrowSequenceByDestination(ownerAddress, destinationAddress) {
    try {
      const escrows = await this.getAccountEscrows(ownerAddress);
      console.log(`   Found ${escrows.length} total escrow(s) for owner`);

      // Find matching escrow
      const matching = escrows.filter(
        (e) => e.Destination === destinationAddress
      );
      console.log(`   Found ${matching.length} escrow(s) to destination`);

      if (matching.length > 0) {
        // Return the sequence of the first (oldest) matching escrow
        const sequence = matching[0].PreviousTxnLgrSeq;
        console.log(`   Using sequence: ${sequence}`);
        return sequence;
      }

      return null;
    } catch (error) {
      console.error("Error getting escrow sequence:", error);
      return null;
    }
  }

  async createMilestoneEscrow(
    lenderWallet,
    borrowerAddress,
    amountUSD,
    finishAfterDays,
    testMode = false
  ) {
    try {
      console.log(
        `Creating escrow: ${amountUSD} XRP from ${lenderWallet.address} to ${borrowerAddress}`
      );

      const rippleEpoch = 946684800;
      let finishAfterRipple;

      if (testMode) {
        // For testing: finish in 10 seconds
        finishAfterRipple = Math.floor(Date.now() / 1000) + 10 - rippleEpoch;
        console.log("   ⚡ TEST MODE: Escrow finishes in 10 seconds");
      } else {
        // Production: finish after specified days
        const finishDate = new Date();
        finishDate.setDate(finishDate.getDate() + finishAfterDays);
        finishAfterRipple =
          Math.floor(finishDate.getTime() / 1000) - rippleEpoch;
      }

      const escrowTx = {
        TransactionType: "EscrowCreate",
        Account: lenderWallet.address,
        Destination: borrowerAddress,
        Amount: xrpl.xrpToDrops(amountUSD),
        FinishAfter: finishAfterRipple,
        Memos: [
          {
            Memo: {
              MemoType: xrpl.convertStringToHex("microlend_milestone"),
              MemoData: xrpl.convertStringToHex(
                JSON.stringify({
                  rlusdAmount: amountUSD,
                  timestamp: new Date().toISOString(),
                })
              ),
            },
          },
        ],
      };

      const prepared = await xrplClient.client.autofill(escrowTx);
      const signed = lenderWallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult === "tesSUCCESS") {
        console.log("✅ Escrow created successfully");
        return {
          success: true,
          escrowSequence: result.result.Sequence,
          txHash: result.result.hash,
          finishDate: new Date((finishAfterRipple + rippleEpoch) * 1000),
        };
      } else {
        throw new Error(
          "Escrow creation failed: " + result.result.meta.TransactionResult
        );
      }
    } catch (error) {
      console.error("Error creating escrow:", error);
      throw error;
    }
  }
}

module.exports = new EscrowService();
