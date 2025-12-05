const https = require("https");
const http = require("http");

console.log("\n🔍 Testing network connectivity...\n");

// Test 1: Basic internet
console.log("1️⃣ Testing basic internet (google.com)...");
https
  .get("https://www.google.com", (res) => {
    console.log(`   ✅ Internet works (Status: ${res.statusCode})\n`);

    // Test 2: Can reach XRPL domain
    console.log("2️⃣ Testing XRPL domain (testnet.xrpl-labs.com)...");
    https
      .get("https://testnet.xrpl-labs.com", (res) => {
        console.log(
          `   ✅ Can reach XRPL domain (Status: ${res.statusCode})\n`
        );

        console.log("3️⃣ Network looks good! Issue might be WebSocket ports.\n");
        console.log("💡 Possible solutions:");
        console.log(
          "   1. Check if corporate firewall is blocking WebSocket connections"
        );
        console.log("   2. Try on different network (mobile hotspot)");
        console.log("   3. Use VPN if available");
        console.log("   4. Continue with offline demo (manual transactions)\n");
      })
      .on("error", (err) => {
        console.log(`   ❌ Cannot reach XRPL domain: ${err.message}\n`);
        console.log(
          "💡 You might be on a restricted network. Try mobile hotspot.\n"
        );
      });
  })
  .on("error", (err) => {
    console.log(`   ❌ No internet connection: ${err.message}\n`);
  });

// Try WebSocket test
setTimeout(() => {
  console.log("4️⃣ Testing WebSocket connection...");
  const WebSocket = require("ws");

  const ws = new WebSocket("wss://testnet.xrpl-labs.com");

  ws.on("open", () => {
    console.log("   ✅ WebSocket connection works!\n");
    ws.close();
  });

  ws.on("error", (err) => {
    console.log("   ❌ WebSocket blocked:", err.message);
    console.log("\n🔥 DIAGNOSIS: WebSocket connections are being blocked.");
    console.log("\n💡 Solutions:");
    console.log("   1. Switch to mobile hotspot");
    console.log("   2. Use VPN");
    console.log("   3. Ask IT to whitelist: *.xrpl-labs.com, *.rippletest.net");
    console.log("   4. Use alternative: Create demo with pre-recorded data\n");
  });

  setTimeout(() => {
    ws.close();
  }, 5000);
}, 2000);
