import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../utils/WalletContext";
import { loanAPI } from "../services/api";
import { TrendingUp, TrendingDown, RefreshCw } from "lucide-react";

const MyLoans = () => {
  const navigate = useNavigate();
  const { wallet } = useWallet();
  const [borrowedLoans, setBorrowedLoans] = useState([]);
  const [lentLoans, setLentLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("borrowed");

  useEffect(() => {
    if (wallet?.address) {
      fetchAllLoans();
    }
  }, [wallet]);

  const fetchAllLoans = async () => {
    setLoading(true);
    console.log("🔄 Fetching loans for wallet:", wallet.address);

    try {
      // Fetch both borrowed and lent loans
      const [borrowedResult, lentResult] = await Promise.all([
        loanAPI.getUserLoans(wallet.address, "borrower").catch((err) => {
          console.error("❌ Error fetching borrowed loans:", err);
          return { loans: [] };
        }),
        loanAPI.getUserLoans(wallet.address, "lender").catch((err) => {
          console.error("❌ Error fetching lent loans:", err);
          return { loans: [] };
        }),
      ]);

      console.log("✅ Borrowed result:", borrowedResult);
      console.log("✅ Lent result:", lentResult);

      setBorrowedLoans(borrowedResult.loans || []);
      setLentLoans(lentResult.loans || []);

      console.log(
        `📊 Final state - Borrowed: ${
          borrowedResult.loans?.length || 0
        }, Lent: ${lentResult.loans?.length || 0}`
      );
    } catch (error) {
      console.error("❌ Critical error fetching loans:", error);
    } finally {
      setLoading(false);
    }
  };

  const currentLoans = tab === "borrowed" ? borrowedLoans : lentLoans;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">My Loans</h1>
          <button
            onClick={fetchAllLoans}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <RefreshCw size={18} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-4 mb-8">
          <button
            onClick={() => setTab("borrowed")}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold transition ${
              tab === "borrowed"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            <TrendingDown size={20} />
            <span>Borrowed ({borrowedLoans.length})</span>
          </button>

          <button
            onClick={() => setTab("lent")}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold transition ${
              tab === "lent"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            <TrendingUp size={20} />
            <span>Lent ({lentLoans.length})</span>
          </button>
        </div>

        {/* Loans List */}
        {loading ? (
          <div className="text-center py-12 bg-white rounded-xl shadow">
            <div className="text-xl text-gray-600">Loading...</div>
          </div>
        ) : currentLoans.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl shadow">
            <p className="text-xl text-gray-600 mb-4">
              No {tab === "borrowed" ? "borrowed" : "lent"} loans yet
            </p>
            {tab === "borrowed" && (
              <button
                onClick={() => navigate("/create-loan")}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Create Loan Request
              </button>
            )}
            {tab === "lent" && (
              <button
                onClick={() => navigate("/dashboard")}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Browse Loans to Fund
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-6">
            {currentLoans.map((loan) => (
              <LoanRow
                key={loan._id}
                loan={loan}
                navigate={navigate}
                tab={tab}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const LoanRow = ({ loan, navigate, tab }) => {
  const statusColors = {
    open: "bg-green-100 text-green-800",
    funded: "bg-blue-100 text-blue-800",
    active: "bg-purple-100 text-purple-800",
    completed: "bg-gray-100 text-gray-800",
  };

  const completedMilestones = loan.milestones.filter(
    (m) => m.status === "released"
  ).length;
  const progress = (completedMilestones / loan.milestones.length) * 100;

  return (
    <div
      onClick={() => navigate(`/loan/${loan._id}`)}
      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow cursor-pointer p-6"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-gray-900 mb-2">{loan.title}</h3>
          <p className="text-gray-600 mb-3 line-clamp-2">{loan.description}</p>

          <div className="flex flex-wrap gap-4 text-sm">
            <div>
              <span className="text-gray-500">Amount:</span>
              <span className="font-bold text-gray-900 ml-2">
                ${loan.totalAmount}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Status:</span>
              <span
                className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${
                  statusColors[loan.status]
                }`}
              >
                {loan.status}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Interest:</span>
              <span className="font-bold text-gray-900 ml-2">
                {loan.interestRate}%
              </span>
            </div>
            {tab === "borrowed" && loan.lender && (
              <div>
                <span className="text-gray-500">Lender:</span>
                <span className="font-semibold text-gray-900 ml-2">
                  {loan.lender.name}
                </span>
              </div>
            )}
            {tab === "lent" && (
              <div>
                <span className="text-gray-500">Borrower:</span>
                <span className="font-semibold text-gray-900 ml-2">
                  {loan.borrower.name}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="text-right ml-6">
          <div className="text-2xl font-bold text-blue-600">
            ${loan.totalAmount}
          </div>
          <div className="text-sm text-gray-500">{loan.duration} months</div>
        </div>
      </div>

      {/* Progress Bar */}
      {loan.status !== "open" && (
        <div className="mt-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>
              Progress: {completedMilestones}/{loan.milestones.length}{" "}
              milestones
            </span>
            <span>{progress.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {loan.fundedAt && (
        <div className="mt-3 text-xs text-gray-500">
          Funded: {new Date(loan.fundedAt).toLocaleDateString()}
        </div>
      )}
    </div>
  );
};

export default MyLoans;
