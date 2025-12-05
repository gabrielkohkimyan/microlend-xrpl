import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useWallet } from "../utils/WalletContext";
import { loanAPI, userAPI } from "../services/api";
import {
  DollarSign,
  Calendar,
  TrendingUp,
  User,
  CheckCircle,
  Clock,
} from "lucide-react";

const LoanDetails = () => {
  const { loanId } = useParams();
  const { wallet } = useWallet();
  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [lenderSeed, setLenderSeed] = useState("");
  const [showFundModal, setShowFundModal] = useState(false);
  const [walletBalance, setWalletBalance] = useState(null);

  useEffect(() => {
    fetchLoan();
  }, [loanId]);

  useEffect(() => {
    if (wallet?.address) {
      fetchBalance();
    }
  }, [wallet]);

  const fetchLoan = async () => {
    try {
      const result = await loanAPI.getById(loanId);
      setLoan(result.loan);
    } catch (error) {
      console.error("Error fetching loan:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBalance = async () => {
    try {
      const result = await userAPI.getProfile(wallet.address);
      if (result.success) {
        setWalletBalance(result.user.xrpBalance / 1000000);
      }
    } catch (error) {
      console.error("Error fetching balance:", error);
    }
  };

  const handleRequestFunds = async () => {
    const seed = prompt("Enter your wallet seed to request testnet XRP:");
    if (!seed) return;

    try {
      const result = await userAPI.fundWallet(wallet.address, seed);
      if (result.success) {
        alert(`✅ Received 1000 XRP!\nNew balance: ${result.balance} XRP`);
        fetchBalance();
      }
    } catch (error) {
      alert("❌ Error: " + (error.response?.data?.error || error.message));
    }
  };

  const handleFund = async () => {
    if (!lenderSeed) {
      alert("Please enter your wallet seed");
      return;
    }

    setActionLoading(true);
    try {
      const result = await loanAPI.fund(loanId, {
        lenderAddress: wallet.address,
        lenderSeed: lenderSeed,
        lenderName: "Anonymous Lender",
      });

      if (result.success) {
        alert("✅ Loan funded successfully! Escrows created.");
        setShowFundModal(false);
        fetchLoan();
        fetchBalance();
      }
    } catch (error) {
      alert("❌ Error: " + (error.response?.data?.error || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteMilestone = async (milestoneIndex) => {
    const seed = prompt("Enter your wallet seed to release milestone:");
    if (!seed) return;

    // ✅ ADD: Log and clean seed
    console.log("Raw seed:", seed);
    console.log("Raw seed length:", seed.length);

    const cleanSeed = seed.trim();
    console.log("Clean seed:", cleanSeed);
    console.log("Clean seed length:", cleanSeed.length);

    try {
      const result = await loanAPI.completeMilestone(
        loanId,
        milestoneIndex,
        cleanSeed // Use cleaned seed
      );

      if (result.success) {
        alert("✅ Milestone completed!");
        fetchLoan();
      }
    } catch (error) {
      alert("❌ Error: " + (error.response?.data?.error || error.message));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading loan details...</div>
      </div>
    );
  }

  if (!loan) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-red-600">Loan not found</div>
      </div>
    );
  }

  const isBorrower = wallet?.address === loan.borrower.address;
  const isLender = wallet?.address === loan.lender?.address;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {loan.title}
              </h1>
              <p className="text-gray-600">{loan.description}</p>
            </div>
            <span
              className={`px-4 py-2 rounded-full text-sm font-semibold ${
                loan.status === "open"
                  ? "bg-green-100 text-green-800"
                  : loan.status === "funded"
                  ? "bg-blue-100 text-blue-800"
                  : loan.status === "active"
                  ? "bg-purple-100 text-purple-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {loan.status}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-6 mt-6">
            <div className="flex items-start space-x-2">
              <DollarSign className="w-6 h-6 text-green-600 mt-1" />
              <div>
                <div className="text-sm text-gray-500">Amount</div>
                <div className="text-xl font-bold text-gray-900">
                  ${loan.totalAmount}
                </div>
              </div>
            </div>

            <div className="flex items-start space-x-2">
              <TrendingUp className="w-6 h-6 text-blue-600 mt-1" />
              <div>
                <div className="text-sm text-gray-500">Interest</div>
                <div className="text-xl font-bold text-gray-900">
                  {loan.interestRate}%
                </div>
              </div>
            </div>

            <div className="flex items-start space-x-2">
              <Calendar className="w-6 h-6 text-purple-600 mt-1" />
              <div>
                <div className="text-sm text-gray-500">Duration</div>
                <div className="text-xl font-bold text-gray-900">
                  {loan.duration}mo
                </div>
              </div>
            </div>

            <div className="flex items-start space-x-2">
              <User className="w-6 h-6 text-gray-600 mt-1" />
              <div>
                <div className="text-sm text-gray-500">Borrower</div>
                <div className="text-sm font-semibold text-gray-900">
                  {loan.borrower.name}
                </div>
              </div>
            </div>
          </div>

          {/* Fund Button */}
          {loan.status === "open" && !isBorrower && (
            <button
              onClick={() => setShowFundModal(true)}
              className="w-full mt-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition"
            >
              Fund This Loan
            </button>
          )}
        </div>

        {/* Milestones */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Milestones</h2>

          <div className="space-y-4">
            {loan.milestones.map((milestone, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg p-4"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      {milestone.status === "released" ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <Clock className="w-5 h-5 text-gray-400" />
                      )}
                      <h3 className="font-bold text-gray-900">
                        {index + 1}. {milestone.title}
                      </h3>
                    </div>
                    <p className="text-gray-600 text-sm">
                      {milestone.description}
                    </p>
                  </div>
                  <div className="text-right ml-4">
                    <div className="text-lg font-bold text-gray-900">
                      ${milestone.amount}
                    </div>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        milestone.status === "released"
                          ? "bg-green-100 text-green-800"
                          : milestone.status === "completed"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {milestone.status}
                    </span>
                  </div>
                </div>

                {isBorrower &&
                  milestone.status === "pending" &&
                  loan.status !== "open" && (
                    <button
                      onClick={() => handleCompleteMilestone(index)}
                      disabled={actionLoading}
                      className="mt-3 w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50"
                    >
                      Complete Milestone
                    </button>
                  )}
              </div>
            ))}
          </div>
        </div>

        {/* Fund Modal */}
        {showFundModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-8 max-w-md w-full">
              <h3 className="text-2xl font-bold mb-4">Fund Loan</h3>

              {/* Balance Display */}
              <div
                className={`rounded-lg p-4 mb-4 ${
                  walletBalance && walletBalance >= loan.totalAmount + 10
                    ? "bg-green-50 border border-green-200"
                    : "bg-red-50 border border-red-200"
                }`}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-gray-700">
                    Your Balance:
                  </span>
                  <span className="text-xl font-bold text-gray-900">
                    {walletBalance !== null
                      ? `${walletBalance.toFixed(2)} XRP`
                      : "Loading..."}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Required:</span>
                  <span className="font-semibold text-gray-900">
                    {loan.totalAmount + 10} XRP (loan + reserve)
                  </span>
                </div>
              </div>

              {/* Insufficient Balance Warning */}
              {walletBalance !== null &&
                walletBalance < loan.totalAmount + 10 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <div className="font-semibold text-yellow-800 mb-2">
                      ⚠️ Insufficient Balance
                    </div>
                    <div className="text-sm text-yellow-700 mb-3">
                      You need{" "}
                      {(loan.totalAmount + 10 - walletBalance).toFixed(2)} more
                      XRP
                    </div>
                    <button
                      onClick={handleRequestFunds}
                      className="w-full bg-yellow-600 text-white py-2 rounded-lg font-semibold hover:bg-yellow-700 transition"
                    >
                      Get Testnet XRP (1000 XRP)
                    </button>
                  </div>
                )}

              <p className="text-gray-600 mb-4">
                You're about to fund ${loan.totalAmount} with{" "}
                {loan.milestones.length} milestone escrows.
              </p>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Your Wallet Seed
                </label>
                <input
                  type="password"
                  value={lenderSeed}
                  onChange={(e) => setLenderSeed(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="sEdXXXXXXXXXX..."
                />
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={() => setShowFundModal(false)}
                  className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFund}
                  disabled={
                    actionLoading ||
                    (walletBalance !== null &&
                      walletBalance < loan.totalAmount + 10)
                  }
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading ? "Funding..." : "Confirm Fund"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoanDetails;
