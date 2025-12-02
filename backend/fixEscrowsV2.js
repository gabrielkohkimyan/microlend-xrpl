const mongoose = require("mongoose");
const Loan = require("./models/Loan");
const xrplClient = require("./xrplClient");
require("dotenv").config();

async function fixEscrowSequencesV2() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await xrplClient.connect();

    console.log(
      "\n🔧 Fixing escrow sequences (Method 2: Direct Ledger Query)...\n"
    );

    const loans = await Loan.find({ status: { $in: ["funded", "active"] } });

    for (const loan of loans) {
      console.log(`\nLoan: ${loan.title}`);
      console.log(`  Lender: ${loan.lender.address}`);
      console.log(`  Borrower: ${loan.borrower.address}`);

      // Get all escrows from lender's account
      const escrowsResponse = await xrplClient.client.request({
        command: "account_objects",
        account: loan.lender.address,
        type: "escrow",
        ledger_index: "validated",
      });

      const allEscrows = escrowsResponse.result.account_objects || [];
      console.log(`  Found ${allEscrows.length} total escrow(s) from lender`);

      // Filter escrows to this borrower
      const matchingEscrows = allEscrows.filter(
        (e) => e.Destination === loan.borrower.address
      );
      console.log(`  Found ${matchingEscrows.length} escrow(s) to borrower\n`);

      if (matchingEscrows.length === 0) {
        console.log(
          "  ⚠️  No escrows found! They may have been released or cancelled.\n"
        );
        continue;
      }

      // Sort escrows by finish time (earliest first)
      matchingEscrows.sort((a, b) => a.FinishAfter - b.FinishAfter);

      let updated = false;

      // Match escrows to milestones
      for (let i = 0; i < loan.milestones.length; i++) {
        const milestone = loan.milestones[i];

        if (!milestone.escrowSequence && matchingEscrows[i]) {
          const escrow = matchingEscrows[i];
          const sequence = escrow.PreviousTxnLgrSeq;
          const amount = parseFloat(escrow.Amount) / 1000000; // Convert drops to XRP

          console.log(`  Milestone ${i + 1}: ${milestone.title}`);
          console.log(`    Expected amount: ${milestone.amount} XRP`);
          console.log(`    Escrow amount: ${amount} XRP`);
          console.log(`    Sequence: ${sequence}`);

          // Verify amount matches (with small tolerance)
          if (Math.abs(amount - milestone.amount) < 0.1) {
            milestone.escrowSequence = sequence;
            console.log(`    ✅ Matched and updated!\n`);
            updated = true;
          } else {
            console.log(`    ⚠️  Amount mismatch, skipping\n`);
          }
        } else if (milestone.escrowSequence) {
          console.log(
            `  Milestone ${i + 1}: Already has sequence ${
              milestone.escrowSequence
            }`
          );
        } else {
          console.log(`  Milestone ${i + 1}: No matching escrow found`);
        }
      }

      if (updated) {
        await loan.save();
        console.log(`  💾 Loan updated!\n`);
      }
    }

    console.log("✅ Done!\n");

    await xrplClient.disconnect();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    console.error(error.stack);
    process.exit(1);
  }
}

fixEscrowSequencesV2();
