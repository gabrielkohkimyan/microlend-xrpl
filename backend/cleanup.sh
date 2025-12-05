#!/bin/bash

echo "🧹 Cleaning up backend directory..."
echo ""

# Create organized folders
mkdir -p scripts/demo
mkdir -p scripts/debug
mkdir -p scripts/utils

echo "📁 Moving files to organized folders..."
echo ""

# Demo scripts
mv checkDemoLoan.js scripts/demo/ 2>/dev/null
mv completeDemoSetup.js scripts/demo/ 2>/dev/null
mv createDemoLoan.js scripts/demo/ 2>/dev/null
mv quickDemo.js scripts/demo/ 2>/dev/null
mv setupDemo.js scripts/demo/ 2>/dev/null
mv setupDemoReal.js scripts/demo/ 2>/dev/null
mv smartDemoLoan.js scripts/demo/ 2>/dev/null
mv hexSeedDemo.js scripts/demo/ 2>/dev/null
mv generateStandardSeeds.js scripts/demo/ 2>/dev/null
mv importWallets.js scripts/demo/ 2>/dev/null
echo "✅ Moved demo scripts"

# Debug scripts
mv checkEscrows.js scripts/debug/ 2>/dev/null
mv checkEscrowStatus.js scripts/debug/ 2>/dev/null
mv checkLoans.js scripts/debug/ 2>/dev/null
mv checkSystemWallet.js scripts/debug/ 2>/dev/null
mv checkWalletStatus.js scripts/debug/ 2>/dev/null
mv debugAccount.js scripts/debug/ 2>/dev/null
mv debugTrustLine.js scripts/debug/ 2>/dev/null
mv viewAllEscrows.js scripts/debug/ 2>/dev/null
mv testUserLoans.js scripts/debug/ 2>/dev/null
mv testNetwork.js scripts/debug/ 2>/dev/null
echo "✅ Moved debug scripts"

# Utility scripts
mv cleanupDemo.js scripts/utils/ 2>/dev/null
mv resetDatabase.js scripts/utils/ 2>/dev/null
mv deleteOldLoan.js scripts/utils/ 2>/dev/null
mv fixDemoSequences.js scripts/utils/ 2>/dev/null
mv fixEscrowSequences.js scripts/utils/ 2>/dev/null
mv fixEscrowsV2.js scripts/utils/ 2>/dev/null
mv manualFixEscrows.js scripts/utils/ 2>/dev/null
mv syncAmounts.js scripts/utils/ 2>/dev/null
mv fundSystemWallet.js scripts/utils/ 2>/dev/null
mv issueTestRLUSD.js scripts/utils/ 2>/dev/null
mv validateSeed.js scripts/utils/ 2>/dev/null
mv getAddress.js scripts/utils/ 2>/dev/null
mv createTestLoan.js scripts/utils/ 2>/dev/null
echo "✅ Moved utility scripts"

# Test files
mv test.js scripts/utils/ 2>/dev/null
mv test-api.ps1 scripts/utils/ 2>/dev/null
echo "✅ Moved test files"

echo ""
echo "✅ Cleanup complete!"
echo ""
echo "📂 New structure:"
echo "   backend/"
echo "   ├── server.js"
echo "   ├── xrplClient.js"
echo "   ├── package.json"
echo "   ├── models/"
echo "   ├── routes/"
echo "   ├── services/"
echo "   └── scripts/"
echo "       ├── demo/      (demo & setup scripts)"
echo "       ├── debug/     (checking & debugging)"
echo "       └── utils/     (cleanup & utilities)"
echo ""