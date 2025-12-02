const mongoose = require("mongoose");
const Loan = require("./models/Loan");
const xrplClient = require("./xrplClient");
require("dotenv").config();

async function fixEscrowSequences() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await xrplClient.connect();

    console.log("\n🔧 Fixing missing escrow sequences...\n");

    const loans = await Loan.find({ status: { $in: ["funded", "active"] } });

    for (const loan of loans) {
      console.log(`\nLoan: ${loan.title}`);
      let updated = false;

      for (let i = 0; i < loan.milestones.length; i++) {
        const milestone = loan.milestones[i];

        if (!milestone.escrowSequence && milestone.escrowTxHash) {
          console.log(`  Milestone ${i + 1}: ${milestone.title}`);
          console.log(
            `    Retrieving from TX: ${milestone.escrowTxHash.substring(
              0,
              16
            )}...`
          );

          try {
            // Get transaction details from XRPL
            const txResponse = await xrplClient.client.request({
              command: "tx",
              transaction: milestone.escrowTxHash,
              binary: false,
            });

            if (txResponse.result && txResponse.result.Sequence) {
              const sequence = txResponse.result.Sequence;
              milestone.escrowSequence = sequence;
              console.log(`    ✅ Found sequence: ${sequence}`);
              updated = true;
            } else {
              console.log(`    ⚠️  Could not extract sequence`);
            }
          } catch (error) {
            console.log(`    ❌ Error: ${error.message}`);
          }
        } else if (milestone.escrowSequence) {
          console.log(
            `  Milestone ${i + 1}: Already has sequence ${
              milestone.escrowSequence
            }`
          );
        }
      }

      if (updated) {
        await loan.save();
        console.log(`  💾 Loan updated!`);
      }
    }

    console.log("\n✅ Done!\n");

    await xrplClient.disconnect();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

fixEscrowSequences();
