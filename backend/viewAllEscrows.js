const xrplClient = require("./xrplClient");
const mongoose = require("mongoose");
const Loan = require("./models/Loan");
require("dotenv").config();

async function viewAllEscrows() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await xrplClient.connect();

    const loan = await Loan.findOne({ status: { $in: ["funded", "active"] } });

    console.log("\n📊 LOAN DATA:");
    console.log("=".repeat(60));
    console.log(`Title: ${loan.title}`);
    console.log(`Lender: ${loan.lender.address}`);
    console.log(`Borrower: ${loan.borrower.address}`);
    console.log(`\nMilestones in Database:`);
    loan.milestones.forEach((m, i) => {
      console.log(
        `  ${i + 1}. ${m.title}: ${m.amount} XRP (Seq: ${
          m.escrowSequence || "NONE"
        })`
      );
    });

    console.log("\n\n🔍 ESCROWS ON LEDGER:");
    console.log("=".repeat(60));

    const response = await xrplClient.client.request({
      command: "account_objects",
      account: loan.lender.address,
      type: "escrow",
      ledger_index: "validated",
    });

    const allEscrows = response.result.account_objects || [];
    const matchingEscrows = allEscrows.filter(
      (e) => e.Destination === loan.borrower.address
    );

    matchingEscrows.sort((a, b) => a.FinishAfter - b.FinishAfter);

    console.log(`Found ${matchingEscrows.length} escrow(s) to borrower:\n`);

    matchingEscrows.forEach((escrow, i) => {
      const amount = parseFloat(escrow.Amount) / 1000000;
      const finishDate = new Date((escrow.FinishAfter + 946684800) * 1000);

      console.log(`Escrow ${i + 1}:`);
      console.log(`  Amount: ${amount} XRP`);
      console.log(`  Sequence: ${escrow.PreviousTxnLgrSeq}`);
      console.log(`  Finish After: ${finishDate.toLocaleString()}`);
      console.log("");
    });

    console.log("\n💡 MANUAL MATCHING REQUIRED:");
    console.log("=".repeat(60));
    console.log("Copy the sequences below and run the manual fix:\n");

    matchingEscrows.forEach((escrow, i) => {
      const amount = parseFloat(escrow.Amount) / 1000000;
      console.log(
        `Milestone ${i + 1} (${amount} XRP): sequence ${
          escrow.PreviousTxnLgrSeq
        }`
      );
    });

    console.log("\n");

    await xrplClient.disconnect();
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

viewAllEscrows();
