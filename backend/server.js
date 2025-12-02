const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bodyParser = require("body-parser");
require("dotenv").config();

const xrplClient = require("./xrplClient");
const reputationService = require("./services/reputationService");

// Import routes
const userRoutes = require("./routes/users");
const loanRoutes = require("./routes/loans");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use("/api/users", userRoutes);
app.use("/api/loans", loanRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    xrpl: xrplClient.isConnected,
    timestamp: new Date().toISOString(),
  });
});

// Root route
app.get("/", (req, res) => {
  res.json({
    name: "MicroLend API",
    version: "1.0.0",
    description: "P2P Lending Platform on XRPL",
    endpoints: {
      users: "/api/users",
      loans: "/api/loans",
      health: "/health",
    },
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    error: err.message || "Internal server error",
  });
});

// Initialize and start server
async function startServer() {
  try {
    console.log("\n🚀 Starting MicroLend Server...\n");

    // Connect to MongoDB
    console.log("📦 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB connected\n");

    // Connect to XRPL
    console.log("🔗 Connecting to XRPL Testnet...");
    await xrplClient.connect();
    console.log("✅ XRPL connected\n");

    // Initialize services
    console.log("💵 Initializing RLUSD service...");
    const rlusdService = require("./services/rlusdService");
    rlusdService.initialize();
    console.log("✅ RLUSD service ready\n");

    console.log("📦 Initializing escrow service...");
    const escrowService = require("./services/escrowService");
    escrowService.initialize();
    console.log("✅ Escrow service ready\n");

    // Initialize reputation service
    console.log("🏆 Initializing reputation system...");
    await reputationService.initialize();
    console.log("✅ Reputation system ready\n");

    // Start Express server
    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}\n`);
      console.log(`📍 API: http://localhost:${PORT}`);
      console.log(`📍 Health: http://localhost:${PORT}/health\n`);
      console.log("🎯 Ready to accept requests!\n");
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n\n🛑 Shutting down gracefully...");

  await xrplClient.disconnect();
  await mongoose.connection.close();

  console.log("✅ Cleanup complete. Goodbye!\n");
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;
