const xrpl = require("xrpl");

const seed = process.argv[2];

if (!seed) {
  console.log("Usage: node getAddress.js <your_seed>");
  process.exit(1);
}

try {
  const wallet = xrpl.Wallet.fromSeed(seed);
  console.log("\n✅ Wallet Info:");
  console.log("Address:", wallet.address);
  console.log("Seed:", seed);
  console.log("\n👆 Use the ADDRESS (starts with r) for debugging\n");
} catch (error) {
  console.error("Error:", error.message);
}
