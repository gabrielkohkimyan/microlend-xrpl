const xrplClient = require('./xrplClient');
require('dotenv').config();

async function fundSystemWallet() {
  try {
    console.log('🔗 Connecting to XRPL...');
    await xrplClient.connect();

    const systemSeed = process.env.SYSTEM_WALLET_SEED;
    console.log('\n📝 System wallet seed found');

    console.log('💼 Importing system wallet...');
    const wallet = xrplClient.importWallet(systemSeed);
    console.log('✅ System wallet address:', wallet.address);

    console.log('\n💰 Funding from testnet faucet...');
    const fundResult = await xrplClient.client.fundWallet(wallet);
    
    console.log('\n✅ System wallet funded successfully!');
    console.log('   Address:', wallet.address);
    console.log('   Balance:', fundResult.balance, 'XRP');
    console.log('\n🎉 Ready to issue reputation tokens!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await xrplClient.disconnect();
    process.exit(0);
  }
}

fundSystemWallet();