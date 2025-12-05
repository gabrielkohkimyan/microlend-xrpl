const xrpl = require("xrpl");

async function checkAccounts() {
  const client = new xrpl.Client("wss://testnet.xrpl-labs.com");
  await client.connect();

  const borrowerAddress = process.argv[2];
  const lenderAddress = process.argv[3];

  if (!borrowerAddress || !lenderAddress) {
    console.log(
      "Usage: node checkAccounts.js <borrower_address> <lender_address>"
    );
    process.exit(1);
  }

  console.log("\n🔍 CHECKING ACCOUNTS\n");

  // Check Borrower
  console.log("Borrower:", borrowerAddress);
  try {
    const info = await client.request({
      command: "account_info",
      account: borrowerAddress,
      ledger_index: "validated",
    });
    const balance = parseFloat(
      xrpl.dropsToXrp(info.result.account_data.Balance)
    );
    console.log("   ✅ EXISTS on ledger");
    console.log("   Balance:", balance, "XRP");
  } catch (error) {
    console.log("   ❌ DOES NOT EXIST on ledger");
    console.log(
      "   This account needs to be funded at: https://faucet.tequ.dev/"
    );
  }

  console.log("");

  // Check Lender
  console.log("Lender:", lenderAddress);
  try {
    const info = await client.request({
      command: "account_info",
      account: lenderAddress,
      ledger_index: "validated",
    });
    const balance = parseFloat(
      xrpl.dropsToXrp(info.result.account_data.Balance)
    );
    console.log("   ✅ EXISTS on ledger");
    console.log("   Balance:", balance, "XRP");

    if (balance < 20) {
      console.log("   ⚠️  Balance is low - may not be enough for funding");
    }
  } catch (error) {
    console.log("   ❌ DOES NOT EXIST on ledger");
    console.log(
      "   This account needs to be funded at: https://faucet.tequ.dev/"
    );
  }

  console.log("");
  await client.disconnect();
  process.exit(0);
}

checkAccounts();
