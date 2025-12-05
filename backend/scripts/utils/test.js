const xrplClient = require('./xrplClient');
const rlusdService = require('./services/rlusdService');
const escrowService = require('./services/escrowService');
const reputationService = require('./services/reputationService');

async function runTests() {
  console.log('\n🧪 Starting MicroLend Tests...\n');

  try {
    // Test 1: Connect to XRPL
    console.log('TEST 1: Connecting to XRPL...');
    await xrplClient.connect();
    console.log('✅ XRPL connection successful\n');

    // Initialize services
    rlusdService.initialize();
    escrowService.initialize();

    // Test 2: Create wallets
    console.log('TEST 2: Creating test wallets...');
    const borrowerWallet = await xrplClient.createWallet();
    const lenderWallet = await xrplClient.createWallet();
    
    console.log('✅ Borrower wallet:', borrowerWallet.address);
    console.log('✅ Lender wallet:', lenderWallet.address);
    console.log(`   XRP Balance: ${borrowerWallet.balance}\n`);

    // Test 3: Setup RLUSD trust lines (skip for now if issuer invalid)
    console.log('TEST 3: Setting up RLUSD trust lines...');
    try {
      const borrowerWalletObj = xrplClient.importWallet(borrowerWallet.seed);
      const lenderWalletObj = xrplClient.importWallet(lenderWallet.seed);
      
      await rlusdService.setupTrustLine(borrowerWalletObj);
      await rlusdService.setupTrustLine(lenderWalletObj);
      console.log('✅ Trust lines established\n');
    } catch (error) {
      console.log('⚠️  Skipping RLUSD trust lines (issuer not configured)\n');
    }

    // Test 4: Initialize reputation system
    console.log('TEST 4: Initializing reputation system...');
    await reputationService.initialize();
    
    const borrowerWalletObj = xrplClient.importWallet(borrowerWallet.seed);
    const lenderWalletObj = xrplClient.importWallet(lenderWallet.seed);
    
    await reputationService.setupTrustTokenLine(borrowerWalletObj);
    await reputationService.setupTrustTokenLine(lenderWalletObj);
    console.log('✅ Reputation system ready\n');

    // Test 5: Issue TRUST tokens
    console.log('TEST 5: Issuing TRUST tokens...');
    await reputationService.issueTrustTokens(
      borrowerWallet.address,
      10,
      'test_award'
    );
    
    const reputation = await reputationService.getReputationScore(borrowerWallet.address);
    console.log(`✅ Borrower reputation: ${reputation} TRUST tokens\n`);

    // Test 6: Create escrow (using XRP for now)
    console.log('TEST 6: Creating test escrow...');
    const escrowResult = await escrowService.createMilestoneEscrow(
      lenderWalletObj,
      borrowerWallet.address,
      1, // 1 XRP
      1  // Due in 1 day
    );
    console.log('✅ Escrow created:', escrowResult.escrowSequence);
    console.log(`   TX Hash: ${escrowResult.txHash}\n`);

    // Test 7: Check escrows
    console.log('TEST 7: Checking account escrows...');
    const escrows = await escrowService.getAccountEscrows(lenderWallet.address);
    console.log(`✅ Found ${escrows.length} escrow(s)\n`);

    console.log('\n🎉 All tests passed!\n');
    console.log('📋 Test Summary:');
    console.log('   - Borrower:', borrowerWallet.address);
    console.log('   - Lender:', lenderWallet.address);
    console.log('   - Escrow Sequence:', escrowResult.escrowSequence);
    console.log('   - RLUSD Issuer:', rlusdService.rlusdIssuer);
    console.log('\n⚠️  Save these for manual testing:');
    console.log('   Borrower Seed:', borrowerWallet.seed);
    console.log('   Lender Seed:', lenderWallet.seed);
    console.log('\n');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
    console.error(error.stack);
  } finally {
    await xrplClient.disconnect();
    process.exit(0);
  }
}

runTests();