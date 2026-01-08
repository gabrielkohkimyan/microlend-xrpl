const express = require("express");
const router = express.Router();
const Loan = require("../models/Loan");
const User = require("../models/User");
const xrplClient = require("../xrplClient");
const escrowService = require("../services/escrowService");
const rlusdService = require("../services/rlusdService");
const reputationService = require("../services/reputationService");

// Create new loan request
router.post("/create", async (req, res) => {
  try {
    const {
      borrowerAddress,
      borrowerName,
      title,
      description,
      category,
      totalAmount,
      interestRate,
      duration,
      milestones,
    } = req.body;

    // Validate borrower exists
    let borrower = await User.findOne({ xrplAddress: borrowerAddress });
    if (!borrower) {
      return res.status(400).json({
        success: false,
        error: "Borrower not found. Please register first.",
      });
    }

    // Validate milestones sum to total amount
    const milestonesTotal = milestones.reduce((sum, m) => sum + m.amount, 0);
    if (Math.abs(milestonesTotal - totalAmount) > 0.01) {
      return res.status(400).json({
        success: false,
        error: `Milestone amounts (${milestonesTotal}) must sum to total amount (${totalAmount})`,
      });
    }

    const loan = new Loan({
      borrower: {
        address: borrowerAddress,
        name: borrowerName || borrower.name,
        did: borrower.did,
      },
      title,
      description,
      category,
      totalAmount,
      interestRate,
      duration,
      milestones: milestones.map((m) => ({
        ...m,
        status: "pending",
      })),
      status: "open",
    });

    await loan.save();

    // Add to user's loans
    borrower.loansCreated.push(loan._id);
    await borrower.save();

    // ✅ FIX: Make reputation tokens optional (non-blocking)
    try {
      await reputationService.issueTrustTokens(
        borrowerAddress,
        5,
        "loan_creation"
      );
      console.log("   ✅ Reputation tokens awarded");
    } catch (error) {
      console.log(
        "   ⚠️  Reputation token award failed (non-critical):",
        error.message
      );
      // Continue anyway - reputation is not critical for demo
    }

    res.json({
      success: true,
      loanId: loan._id,
      loan: loan,
    });
  } catch (error) {
    console.error("Loan creation error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get all open loans
router.get("/open", async (req, res) => {
  try {
    const { category, minAmount, maxAmount, sortBy } = req.query;

    let query = { status: "open" };

    // Apply filters
    if (category && category !== "all") {
      query.category = category;
    }
    if (minAmount) {
      query.totalAmount = { ...query.totalAmount, $gte: parseFloat(minAmount) };
    }
    if (maxAmount) {
      query.totalAmount = { ...query.totalAmount, $lte: parseFloat(maxAmount) };
    }

    let loans = await Loan.find(query);

    // Apply sorting
    if (sortBy === "amount_high") {
      loans = loans.sort((a, b) => b.totalAmount - a.totalAmount);
    } else if (sortBy === "amount_low") {
      loans = loans.sort((a, b) => a.totalAmount - b.totalAmount);
    } else if (sortBy === "interest_high") {
      loans = loans.sort((a, b) => b.interestRate - a.interestRate);
    } else {
      loans = loans.sort((a, b) => b.createdAt - a.createdAt); // newest first
    }

    res.json({
      success: true,
      count: loans.length,
      loans,
    });
  } catch (error) {
    console.error("Error fetching loans:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Fund a loan (creates escrows for all milestones)
router.post("/:loanId/fund", async (req, res) => {
  try {
    const { loanId } = req.params;
    const { lenderAddress, lenderSeed, lenderName } = req.body;

    const loan = await Loan.findById(loanId);

    if (!loan) {
      return res.status(404).json({
        success: false,
        error: "Loan not found",
      });
    }

    if (loan.status !== "open") {
      return res.status(400).json({
        success: false,
        error: "Loan is not available for funding",
      });
    }

    // ✅ CRITICAL CHECK 1: Verify borrower account exists
    console.log(`\n🔍 Checking accounts...`);
    console.log(`   Borrower: ${loan.borrower.address}`);

    let borrowerInfo;
    try {
      borrowerInfo = await xrplClient.getAccountInfo(loan.borrower.address);
      if (!borrowerInfo || !borrowerInfo.account_data) {
        throw new Error("Account not found");
      }
      const borrowerBalance =
        parseFloat(borrowerInfo.account_data.Balance) / 1000000;
      console.log(`   ✅ Borrower account EXISTS (${borrowerBalance} XRP)`);
    } catch (error) {
      console.log(`   ❌ Borrower account DOES NOT EXIST`);
      return res.status(400).json({
        success: false,
        error: `Borrower's wallet is not activated on XRPL`,
        details: `The borrower (${loan.borrower.address}) needs to fund their wallet first at https://faucet.tequ.dev/`,
        borrowerAddress: loan.borrower.address,
      });
    }

    // ✅ CRITICAL CHECK 2: Verify lender wallet
    console.log(`   Lender: ${lenderAddress}`);

    const lenderWallet = xrplClient.importWallet(lenderSeed);

    if (lenderWallet.address !== lenderAddress) {
      return res.status(400).json({
        success: false,
        error: "Seed does not match lender address",
      });
    }

    // ✅ CRITICAL CHECK 3: Verify lender account exists and has funds
    let accountInfo;
    try {
      accountInfo = await xrplClient.getAccountInfo(lenderAddress);
      if (!accountInfo || !accountInfo.account_data) {
        throw new Error("Account not found");
      }
    } catch (error) {
      console.log(`   ❌ Lender account DOES NOT EXIST`);
      return res.status(400).json({
        success: false,
        error: `Your wallet is not activated on XRPL`,
        details: `You need to fund your wallet first at https://faucet.tequ.dev/`,
        lenderAddress: lenderAddress,
      });
    }

    const xrpBalance = parseFloat(accountInfo.account_data.Balance) / 1000000;
    const ownerCount = accountInfo.account_data.OwnerCount || 0;
    const baseReserve = 10;
    const ownerReserve = ownerCount * 2;
    const escrowReserve = loan.milestones.length * 2; // 2 XRP per escrow
    const totalReserve = baseReserve + ownerReserve + escrowReserve;
    const totalNeeded = loan.totalAmount + totalReserve;

    console.log(`   ✅ Lender account EXISTS`);
    console.log(`   Balance: ${xrpBalance} XRP`);
    console.log(
      `   Total needed: ${totalNeeded} XRP (${loan.totalAmount} loan + ${totalReserve} reserves)`
    );

    if (xrpBalance < totalNeeded) {
      return res.status(400).json({
        success: false,
        error: `Insufficient XRP balance`,
        details: `Need ${totalNeeded} XRP (${
          loan.totalAmount
        } for loan + ${totalReserve} for reserves), have ${xrpBalance.toFixed(
          2
        )} XRP`,
        needed: totalNeeded,
        current: xrpBalance,
      });
    }

    console.log(`\n💰 Funding loan ${loanId}...`);
    console.log(`   Amount: ${loan.totalAmount} XRP`);
    console.log(`   Milestones: ${loan.milestones.length}`);

    // Create escrows for each milestone
    const escrowResults = [];

    for (let i = 0; i < loan.milestones.length; i++) {
      const milestone = loan.milestones[i];

      // ✅ FIX: Calculate finish time in seconds for test mode
      const isTestMode = process.env.TEST_MODE === "true";
      let daysUntilDue;

      if (isTestMode) {
        // Test mode: 30 seconds + 10 seconds per milestone
        daysUntilDue = 30 + i * 10; // This will be interpreted as seconds
      } else {
        // Production: 30 days per milestone
        daysUntilDue = (i + 1) * 30;
      }

      console.log(
        `\n   📦 Creating escrow ${i + 1}/${loan.milestones.length}...`
      );
      console.log(`      Amount: ${milestone.amount} XRP`);
      console.log(
        `      Due in: ${
          isTestMode ? daysUntilDue + " seconds" : daysUntilDue + " days"
        }`
      );

      try {
        const escrowResult = await escrowService.createMilestoneEscrow(
          lenderWallet,
          loan.borrower.address,
          milestone.amount,
          daysUntilDue,
          isTestMode // ✅ PASS testMode parameter
        );

        milestone.escrowSequence = parseInt(escrowResult.escrowSequence);
        milestone.escrowTxHash = escrowResult.txHash;
        milestone.dueDate = escrowResult.finishDate;

        console.log(`      ✅ Escrow created: Seq ${milestone.escrowSequence}`);

        // Wait between escrows
        if (i < loan.milestones.length - 1) {
          console.log(`      ⏳ Waiting 2 seconds before next escrow...`);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }

        escrowResults.push(escrowResult);
      } catch (error) {
        console.error(`      ❌ Escrow ${i + 1} failed:`, error.message);
        throw new Error(`Failed to create escrow ${i + 1}: ${error.message}`);
      }
    }

    // Update loan status
    loan.lender = {
      address: lenderAddress,
      name: lenderName || "Anonymous Lender",
    };
    loan.fundedAmount = loan.totalAmount;
    loan.status = "funded";
    loan.fundedAt = new Date();
    loan.fundingTxHash = escrowResults[0].txHash;

    await loan.save();

    // ⭐ FIX: Update both borrower and lender user records ⭐
    const borrower = await User.findOne({ xrplAddress: loan.borrower.address });
    if (borrower && !borrower.loansCreated.includes(loan._id)) {
      borrower.loansCreated.push(loan._id);
      await borrower.save();
    }

    let lender = await User.findOne({ xrplAddress: lenderAddress });
    if (!lender) {
      // Create lender profile if doesn't exist
      lender = new User({
        xrplAddress: lenderAddress,
        name: lenderName || "Anonymous Lender",
        role: "lender",
        did: `did:xrpl:${lenderAddress}`,
        reputationScore: 0,
      });
    }

    if (!lender.loansFunded.includes(loan._id)) {
      lender.loansFunded.push(loan._id);
    }
    await lender.save();

    // Award reputation tokens
    try {
      await reputationService.issueTrustTokens(
        lenderAddress,
        20,
        "loan_funding"
      );
      console.log("   ✅ Lender reputation awarded");
    } catch (error) {
      console.log("   ⚠️  Reputation award failed (non-critical)");
    }

    console.log(`\n✅ Loan funded successfully!\n`);

    res.json({
      success: true,
      message: "Loan funded successfully",
      escrows: escrowResults,
      loan: loan,
    });
  } catch (error) {
    console.error("Funding error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Complete a milestone
router.post("/:loanId/milestone/:milestoneIndex/complete", async (req, res) => {
  try {
    const { loanId, milestoneIndex } = req.params;
    const { borrowerSeed, proofUrl } = req.body;

    console.log(
      `\n🎯 Completing milestone ${
        parseInt(milestoneIndex) + 1
      } for loan ${loanId}`
    );

    // ✅ ADD: Validate and clean seed
    if (!borrowerSeed || typeof borrowerSeed !== "string") {
      return res.status(400).json({
        success: false,
        error: "Borrower seed is required",
      });
    }
    

    const cleanSeed = borrowerSeed.trim();
    console.log(`   Seed length: ${cleanSeed.length} characters`);

    if (cleanSeed.length < 25 || cleanSeed.length > 35) {
      return res.status(400).json({
        success: false,
        error: `Invalid seed format (length: ${cleanSeed.length})`,
      });
    }

    const loan = await Loan.findById(loanId);

    if (!loan) {
      return res.status(404).json({
        success: false,
        error: "Loan not found",
      });
    }

    const milestone = loan.milestones[milestoneIndex];

    if (!milestone) {
      return res.status(404).json({
        success: false,
        error: "Milestone not found",
      });
    }

    console.log(`   Milestone: ${milestone.title}`);
    console.log(`   Current status: ${milestone.status}`);
    console.log(`   Escrow sequence: ${milestone.escrowSequence}`);

    if (milestone.status !== "pending") {
      return res.status(400).json({
        success: false,
        error: `Milestone status is ${milestone.status}, not pending`,
      });
    }

    if (!milestone.escrowSequence) {
      console.log("   No saved sequence, trying to find it...");
      milestone.escrowSequence =
        await escrowService.getEscrowSequenceByDestination(
          loan.lender.address,
          loan.borrower.address
        );

      if (milestone.escrowSequence) {
        console.log(`   Found sequence: ${milestone.escrowSequence}`);
        await loan.save();
      }
    }

    // ✅ FIX: Import with cleaned seed and better error handling
    let borrowerWallet;
    try {
      borrowerWallet = xrplClient.importWallet(cleanSeed);
      console.log(`   Wallet imported: ${borrowerWallet.address}`);
    } catch (error) {
      console.error(`   ❌ Seed import failed:`, error.message);
      return res.status(400).json({
        success: false,
        error: `Invalid wallet seed: ${error.message}`,
        hint: "Please check that you're using the correct seed",
      });
    }

    if (borrowerWallet.address !== loan.borrower.address) {
      return res.status(400).json({
        success: false,
        error: "Invalid borrower credentials - address mismatch",
        expected: loan.borrower.address,
        received: borrowerWallet.address,
      });
    }

    console.log(`   Releasing escrow...`);

    // Release escrow
    const releaseResult = await escrowService.releaseMilestoneEscrow(
      cleanSeed, // ✅ Use cleaned seed
      loan.lender.address,
      milestone.escrowSequence
    );

    // ... rest of the completion logic

    // Update milestone status
    milestone.status = "released";
    milestone.completedAt = new Date();
    milestone.releaseTxHash = releaseResult.txHash;

    if (proofUrl) {
      milestone.proofUrl = proofUrl;
    }

    // Check if all milestones completed
    const allCompleted = loan.milestones.every((m) => m.status === "released");

    if (allCompleted) {
      loan.status = "completed";
      loan.completedAt = new Date();

      // Mint completion NFT
      try {
        const nftResult = await reputationService.mintCompletionNFT(
          borrowerWallet,
          loan
        );
        loan.completionNFTHash = nftResult.txHash;
        console.log(`   🎨 Completion NFT minted!`);
      } catch (error) {
        console.error("NFT minting failed (non-critical):", error);
      }

      // Award completion reputation
      try {
        await reputationService.issueTrustTokens(
          loan.borrower.address,
          50,
          "loan_completion"
        );
        await reputationService.issueTrustTokens(
          loan.lender.address,
          30,
          "successful_lending"
        );
        console.log("   ✅ Completion reputation awarded");
      } catch (error) {
        console.log("   ⚠️  Reputation award failed (non-critical)");
      }

      console.log(`   🎉 Loan fully completed!`);
    } else {
      loan.status = "active";

      // Award milestone completion reputation
      try {
        await reputationService.issueTrustTokens(
          loan.borrower.address,
          15,
          "milestone_completion"
        );
        console.log("   ✅ Milestone reputation awarded");
      } catch (error) {
        console.log("   ⚠️  Reputation award failed (non-critical)");
      }

      console.log(`   ✅ Milestone completed!`);
    }

    await loan.save();

    res.json({
      success: true,
      message: allCompleted ? "Loan completed!" : "Milestone completed!",
      txHash: releaseResult.txHash,
      loan: loan,
    });
  } catch (error) {
    console.error("Milestone completion error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get loan details
router.get("/:loanId", async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.loanId);

    if (!loan) {
      return res.status(404).json({
        success: false,
        error: "Loan not found",
      });
    }

    // Get borrower reputation
    const borrowerReputation = await reputationService.getReputationScore(
      loan.borrower.address
    );

    res.json({
      success: true,
      loan: {
        ...loan.toObject(),
        borrowerReputation,
      },
    });
  } catch (error) {
    console.error("Error fetching loan:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get user's loans (as borrower or lender)
router.get("/user/:address", async (req, res) => {
  try {
    const { address } = req.params;
    const { role } = req.query; // 'borrower' or 'lender'

    console.log(`\n📋 Fetching loans for ${address} as ${role}...`);

    let query = {};
    if (role === "borrower") {
      query["borrower.address"] = address;
    } else if (role === "lender") {
      query["lender.address"] = address;
    } else {
      // Get both
      query = {
        $or: [{ "borrower.address": address }, { "lender.address": address }],
      };
    }

    const loans = await Loan.find(query).sort({ createdAt: -1 });

    console.log(`   Found ${loans.length} loan(s)`);
    loans.forEach((loan) => {
      console.log(`     - ${loan.title} (${loan.status})`);
    });

    res.json({
      success: true,
      count: loans.length,
      loans,
    });
  } catch (error) {
    console.error("Error fetching user loans:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
