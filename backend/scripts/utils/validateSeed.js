const xrpl = require("xrpl");

const seed = process.argv[2];

if (!seed) {
  console.log("Usage: node validateSeed.js <seed>");
  process.exit(1);
}

console.log("\n🔍 Validating seed...\n");
console.log("Seed provided:", seed);
console.log("Seed length:", seed.length);
console.log("Seed bytes:", Buffer.from(seed).toString("hex"));

try {
  const wallet = xrpl.Wallet.fromSeed(seed);
  console.log("\n✅ Seed is VALID!");
  console.log("   Address:", wallet.address);
  console.log("   Public Key:", wallet.publicKey);
} catch (error) {
  console.log("\n❌ Seed is INVALID!");
  console.log("   Error:", error.message);
  console.log("\n💡 Valid seed format:");
  console.log("   - Must start with 's' (usually sEd or sn)");
  console.log("   - Must be exactly 29 characters");
  console.log("   - Must use base58 characters only");
}
