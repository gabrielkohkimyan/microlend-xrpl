const xrplClient = require("../xrplClient");
const xrpl = require("xrpl");

class EscrowService {
  constructor() {
    this.rlusdIssuer = null;
  }

  // ✅ FIX: Only initialize when actually needed
  initialize() {
    if (!this.rlusdIssuer) {
      try {
        this.rlusdIssuer = xrplClient.getRLUSDIssuer();
      } catch (error) {
        console.warn("⚠️  Could not initialize RLUSD issuer:", error.message);
      }
    }
  }

  // Create escrow for milestone (RLUSD version)
  async createEscrow(
    senderAddress,
    senderSeed,
    recipientAddress,
    amount,
    finishAfter
  ) {
    this.initialize(); // Initialize only when needed
    try {
      console.log("\n🔐 Creating escrow...");
      console.log("   Sender:", senderAddress);
      console.log("   Recipient:", recipientAddress);
      console.log("   Amount:", amount, "XRP");
      console.log("   Finish After:", finishAfter, "seconds");

      const wallet = xrplClient.importWallet(senderSeed);

      // Calculate finish time (current time + finishAfter seconds)
      const finishTime = new Date();
      finishTime.setSeconds(finishTime.getSeconds() + finishAfter);
      const finishAfterRipple = toRippleTime(finishTime);

      console.log("   Finish Time (Ripple):", finishAfterRipple);
      console.log("   Finish Time (Date):", finishTime.toISOString());

      // Create escrow transaction
      const escrowCreate = {
        TransactionType: "EscrowCreate",
        Account: senderAddress,
        Destination: recipientAddress,
        Amount: xrpl.xrpToDrops(amount.toString()),
        FinishAfter: finishAfterRipple,
      };

      console.log("   Preparing transaction...");
      const prepared = await xrplClient.client.autofill(escrowCreate);
      console.log("   Fee:", xrpl.dropsToXrp(prepared.Fee), "XRP");

      console.log("   Signing transaction...");
      const signed = wallet.sign(prepared);

      console.log("   Submitting transaction...");
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult !== "tesSUCCESS") {
        throw new Error(
          `Escrow creation failed: ${result.result.meta.TransactionResult}`
        );
      }

      // Extract escrow sequence from transaction
      const sequence = result.result.Sequence;

      console.log("✅ Escrow created successfully!");
      console.log("   Sequence:", sequence);
      console.log("   Transaction Hash:", result.result.hash);

      return {
        success: true,
        sequence: sequence,
        txHash: result.result.hash,
        finishAfter: finishAfterRipple,
      };
    } catch (error) {
      console.error("❌ Escrow creation error:", error);
      throw error;
    }
  }

  // Release milestone escrow
  async finishEscrow(
    finisherAddress,
    finisherSeed,
    escrowOwner,
    escrowSequence
  ) {
    try {
      console.log("\n🔓 Finishing escrow...");
      console.log("   Escrow Owner:", escrowOwner);
      console.log("   Escrow Sequence:", escrowSequence);

      const wallet = xrplClient.importWallet(finisherSeed);

      const escrowFinish = {
        TransactionType: "EscrowFinish",
        Account: finisherAddress,
        Owner: escrowOwner,
        OfferSequence: escrowSequence,
      };

      console.log("   Preparing transaction...");
      const prepared = await xrplClient.client.autofill(escrowFinish);

      console.log("   Signing transaction...");
      const signed = wallet.sign(prepared);

      console.log("   Submitting transaction...");
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult !== "tesSUCCESS") {
        throw new Error(
          `Escrow finish failed: ${result.result.meta.TransactionResult}`
        );
      }

      console.log("✅ Escrow finished successfully!");
      console.log("   Transaction Hash:", result.result.hash);

      return {
        success: true,
        txHash: result.result.hash,
      };
    } catch (error) {
      console.error("❌ Escrow finish error:", error);
      throw error;
    }
  }

  // Release milestone escrow (wrapper for finishEscrow)
  async releaseMilestoneEscrow(borrowerSeed, lenderAddress, escrowSequence) {
    try {
      console.log("\n🔓 Releasing milestone escrow...");
      console.log("   Lender (escrow owner):", lenderAddress);
      console.log("   Escrow Sequence:", escrowSequence);

      // ✅ ADD: Clean and validate seed
      const cleanSeed = borrowerSeed.trim();
      console.log("   Seed length:", cleanSeed.length);

      let borrowerWallet;
      try {
        borrowerWallet = xrplClient.importWallet(cleanSeed);
        console.log("   Wallet address:", borrowerWallet.address);
      } catch (error) {
        console.error("   ❌ Seed validation failed:", error.message);
        throw new Error(`Invalid seed format: ${error.message}`);
      }

      const escrowFinish = {
        TransactionType: "EscrowFinish",
        Account: borrowerWallet.address,
        Owner: lenderAddress,
        OfferSequence: escrowSequence,
      };

      console.log("   Preparing transaction...");
      const prepared = await xrplClient.client.autofill(escrowFinish);

      console.log("   Signing transaction...");
      const signed = borrowerWallet.sign(prepared);

      console.log("   Submitting transaction...");
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult !== "tesSUCCESS") {
        throw new Error(
          `Escrow finish failed: ${result.result.meta.TransactionResult}`
        );
      }

      console.log("✅ Milestone escrow released successfully!");
      console.log("   Transaction Hash:", result.result.hash);

      return {
        success: true,
        txHash: result.result.hash,
      };
    } catch (error) {
      console.error("❌ Escrow release error:", error.message);

      // Better error messages
      if (error.message.includes("tecNO_TARGET")) {
        throw new Error(
          "Escrow not found. It may have already been released or cancelled."
        );
      } else if (error.message.includes("tecNO_PERMISSION")) {
        throw new Error(
          "Escrow is not yet ready to be released. Please wait for the time lock to expire."
        );
      } else {
        throw error;
      }
    }
  }

  async cancelEscrow(
    cancellerAddress,
    cancellerSeed,
    escrowOwner,
    escrowSequence
  ) {
    try {
      console.log("\n❌ Cancelling escrow...");
      console.log("   Escrow Owner:", escrowOwner);
      console.log("   Escrow Sequence:", escrowSequence);

      const wallet = xrplClient.importWallet(cancellerSeed);

      const escrowCancel = {
        TransactionType: "EscrowCancel",
        Account: cancellerAddress,
        Owner: escrowOwner,
        OfferSequence: escrowSequence,
      };

      console.log("   Preparing transaction...");
      const prepared = await xrplClient.client.autofill(escrowCancel);

      console.log("   Signing transaction...");
      const signed = wallet.sign(prepared);

      console.log("   Submitting transaction...");
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult !== "tesSUCCESS") {
        throw new Error(
          `Escrow cancel failed: ${result.result.meta.TransactionResult}`
        );
      }

      console.log("✅ Escrow cancelled successfully!");
      console.log("   Transaction Hash:", result.result.hash);

      return {
        success: true,
        txHash: result.result.hash,
      };
    } catch (error) {
      console.error("❌ Escrow cancel error:", error);
      throw error;
    }
  }

  // Get all escrows for an account
  async getAccountEscrows(address) {
    try {
      const escrows = await xrplClient.client.request({
        command: "account_objects",
        account: address,
        type: "escrow",
      });

      return escrows.result.account_objects || [];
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
        // ✅ FIX: In test mode, finishAfterDays is actually seconds
        const secondsUntilFinish = finishAfterDays; // It's already in seconds
        finishAfterRipple =
          Math.floor(Date.now() / 1000) + secondsUntilFinish - rippleEpoch;
        console.log(
          `   ⚡ TEST MODE: Escrow finishes in ${secondsUntilFinish} seconds`
        );
      } else {
        // Production: finish after specified days
        const secondsUntilFinish = finishAfterDays * 24 * 60 * 60; // Convert days to seconds
        finishAfterRipple =
          Math.floor(Date.now() / 1000) + secondsUntilFinish - rippleEpoch;
        console.log(
          `   📅 PRODUCTION: Escrow finishes in ${finishAfterDays} days`
        );
      }

      const escrowTx = {
        TransactionType: "EscrowCreate",
        Account: lenderWallet.address,
        Destination: borrowerAddress,
        Amount: xrpl.xrpToDrops(amountUSD.toString()),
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
        const sequence =
          result.result.tx_json?.Sequence ||
          result.result.Sequence ||
          prepared.Sequence;

        if (!sequence || isNaN(sequence)) {
          console.error(
            "❌ Failed to extract sequence from transaction result"
          );
          console.error("Full result:", JSON.stringify(result.result, null, 2));
          throw new Error("Could not extract escrow sequence");
        }

        console.log("✅ Escrow created successfully");
        console.log("   Sequence:", sequence);
        console.log("   Hash:", result.result.hash);

        return {
          success: true,
          escrowSequence: Number(sequence),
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
