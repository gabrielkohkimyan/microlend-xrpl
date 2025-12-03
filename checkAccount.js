const xrplClient = require('./xrplClient');

async function check() {
  const address = process.argv[2];
  
  try {
    await xrplClient.connect();
    
    const account = await xrplClient.client.request({
      command: 'account_info',
      account: address,
      ledger_index: 'validated'
    });
    
    console.log('Account Info:');
    console.log(JSON.stringify(account.result, null, 2));
    
    await xrplClient.disconnect();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

check();
