const express = require("express");
const router = express.Router();
const User = require("../models/User");
const xrplClient = require("../xrplClient");
const rlusdService = require("../services/rlusdService");
const reputationService = require("../services/reputationService");

// Register new user
router.post("/register", async (req, res) => {
  try {
    const { name, email, role } = req.body;

    const walletData = await xrplClient.createWallet();
    const wallet = xrplClient.importWallet(walletData.seed);
    await rlusdService.setupTrustLine(wallet);
    await reputationService.setupTrustTokenLine(wallet);

    const user = new User({
      xrplAddress: walletData.address,
      name,
      email,
      role: role || "both",
      did: `did:xrpl:${walletData.address}`,
      reputationScore: 0,
      seed: walletData.seed,
    });

    await user.save();

    // ✅ FIX: Make reputation optional
    try {
      await reputationService.issueTrustTokens(
        walletData.address,
        10,
        "welcome_bonus"
      );
      console.log("   ✅ Welcome bonus awarded");
    } catch (error) {
      console.log("   ⚠️  Welcome bonus failed (non-critical)");
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        address: walletData.address,
        seed: walletData.seed, // NOTE: returning raw seed so user can save it for future logins
        name: user.name,
        did: user.did,
      },
      message: "User created successfully. SAVE THIS SEED and keep it safe!",
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Import existing wallet
router.post("/import", async (req, res) => {
  try {
    const { seed, name, email, role } = req.body;

    if (!seed) {
      return res.status(400).json({
        success: false,
        error: "Wallet seed is required",
      });
    }

    const wallet = xrplClient.importWallet(seed);
    let user = await User.findOne({ xrplAddress: wallet.address });

    if (user) {
      return res.json({
        success: true,
        user: {
          id: user._id,
          address: wallet.address,
          name: user.name,
          did: user.did,
        },
        message: "Wallet imported successfully",
      });
    }

    user = new User({
      xrplAddress: wallet.address,
      name: name || "Anonymous",
      email,
      role: role || "both",
      did: `did:xrpl:${wallet.address}`,
      reputationScore: 0,
      seed: seed,
    });

    await user.save();
    await rlusdService.setupTrustLine(wallet);
    await reputationService.setupTrustTokenLine(wallet);

    res.json({
      success: true,
      user: {
        id: user._id,
        address: wallet.address,
        name: user.name,
        did: user.did,
      },
      message: "User imported and trust lines set up",
    });
  } catch (error) {
    console.error("Import error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ⭐ PUT THIS BEFORE THE /:address ROUTES ⭐
// Request testnet XRP from faucet
// Request testnet XRP - Custom amount
router.post("/:address/fund", async (req, res) => {
  try {
    const { address } = req.params;
    const { seed, amount } = req.body; // Add amount parameter

    if (!seed) {
      return res.status(400).json({
        success: false,
        error: "Wallet seed required",
      });
    }

    // Default to 1000 XRP if no amount specified
    const xrpAmount = amount || 1000;

    console.log(`💰 Funding request for ${address} - ${xrpAmount} XRP...`);

    // Import wallet
    const wallet = xrplClient.importWallet(seed);

    if (wallet.address !== address) {
      return res.status(400).json({
        success: false,
        error: "Seed does not match address",
      });
    }

    // Check current balance
    const accountInfo = await xrplClient.getAccountInfo(address);
    const currentBalance = accountInfo
      ? parseFloat(accountInfo.account_data.Balance) / 1000000
      : 0;

    let newBalance;
    let method;

    // If account has less than 10 XRP, use faucet first (to activate account)
    if (currentBalance < 10) {
      console.log("   Using faucet to activate account...");
      const fundResult = await xrplClient.client.fundWallet(wallet);
      newBalance = parseFloat(fundResult.balance);
      method = "faucet";
    } else if (xrpAmount !== 1000) {
      // For custom amounts, send from system wallet
      console.log("   Using system wallet for custom amount...");

      const systemWallet = xrplClient.importWallet(
        process.env.SYSTEM_WALLET_SEED
      );

      const payment = {
        TransactionType: "Payment",
        Account: systemWallet.address,
        Destination: address,
        Amount: (xrpAmount * 1000000).toString(), // Convert XRP to drops
      };

      const prepared = await xrplClient.client.autofill(payment);
      const signed = systemWallet.sign(prepared);
      const result = await xrplClient.client.submitAndWait(signed.tx_blob);

      if (result.result.meta.TransactionResult !== "tesSUCCESS") {
        throw new Error("Payment failed");
      }

      newBalance = currentBalance + xrpAmount;
      method = "system_wallet";
    } else {
      // Use faucet for standard 1000 XRP
      console.log("   Using faucet...");
      const fundResult = await xrplClient.client.fundWallet(wallet);
      newBalance = parseFloat(fundResult.balance);
      method = "faucet";
    }

    console.log(
      `✅ Funded ${xrpAmount} XRP via ${method}. New balance: ${newBalance} XRP`
    );

    res.json({
      success: true,
      balance: newBalance.toString(),
      amount: xrpAmount,
      method: method,
      message: `Wallet funded with ${xrpAmount} XRP`,
    });
  } catch (error) {
    console.error("Funding error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to fund wallet",
    });
  }
});

// Get user stats (BEFORE /:address to avoid conflicts)
router.get("/:address/stats", async (req, res) => {
  try {
    const user = await User.findOne({ xrplAddress: req.params.address })
      .populate("loansCreated")
      .populate("loansFunded");

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    const stats = {
      totalLoansCreated: user.loansCreated.length,
      totalLoansFunded: user.loansFunded.length,
      totalBorrowed: user.loansCreated.reduce(
        (sum, loan) => sum + loan.fundedAmount,
        0
      ),
      totalLent: user.loansFunded.reduce(
        (sum, loan) => sum + loan.fundedAmount,
        0
      ),
      completedLoans: user.loansCreated.filter(
        (loan) => loan.status === "completed"
      ).length,
      activeLoans: user.loansCreated.filter((loan) => loan.status === "active")
        .length,
      reputationScore: await reputationService.getReputationScore(
        user.xrplAddress
      ),
    };

    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get user profile (LAST - catches remaining /:address requests)
router.get("/:address", async (req, res) => {
  try {
    const user = await User.findOne({ xrplAddress: req.params.address })
      .populate("loansCreated")
      .populate("loansFunded");

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    const accountInfo = await xrplClient.getAccountInfo(user.xrplAddress);
    const rlusdBalance = await rlusdService.getRLUSDBalance(user.xrplAddress);
    const reputationScore = await reputationService.getReputationScore(
      user.xrplAddress
    );

    const userObj = user.toObject();
    // Do not leak seeds in profile responses
    if (userObj.seed) delete userObj.seed;

    res.json({
      success: true,
      user: {
        ...userObj,
        xrpBalance: accountInfo ? accountInfo.account_data.Balance : 0,
        rlusdBalance,
        liveReputationScore: reputationScore,
      },
    });
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
