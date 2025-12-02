import React, { useState, useEffect } from "react";
import { loanAPI } from "../services/api";
import { useNavigate } from "react-router-dom";
import { DollarSign, Calendar, TrendingUp, User } from "lucide-react";
import WalletBalance from "../components/WalletBalance"; // ADD THIS

const Dashboard = () => {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const navigate = useNavigate();

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const result = await loanAPI.getOpen();
      setLoans(result.loans || []);
    } catch (error) {
      console.error("Error fetching loans:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLoans =
    filter === "all" ? loans : loans.filter((loan) => loan.category === filter);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading loans...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Available Loans
        </h1>

        {/* ADD THIS */}
        <WalletBalance />

        {/* Filter */}
        <div className="flex gap-4 mb-8 mt-6 flex-wrap">
          {["all", "education", "business", "medical", "agriculture"].map(
            (cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  filter === cat
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            )
          )}
        </div>

        {/* Rest of the component stays the same... */}

        {/* Loans Grid */}
        {filteredLoans.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-gray-600">No loans found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLoans.map((loan) => (
              <LoanCard
                key={loan._id}
                loan={loan}
                onClick={() => navigate(`/loan/${loan._id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const LoanCard = ({ loan, onClick }) => {
  const categoryColors = {
    education: "bg-blue-100 text-blue-800",
    business: "bg-green-100 text-green-800",
    medical: "bg-red-100 text-red-800",
    agriculture: "bg-yellow-100 text-yellow-800",
  };

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all cursor-pointer overflow-hidden border border-gray-200"
    >
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
        <div className="flex justify-between items-start">
          <h3 className="text-xl font-bold text-gray-800 flex-1">
            {loan.title}
          </h3>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              categoryColors[loan.category]
            }`}
          >
            {loan.category}
          </span>
        </div>
      </div>

      <div className="p-6">
        <p className="text-gray-600 mb-4 line-clamp-2">{loan.description}</p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-start space-x-2">
            <DollarSign className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <div className="text-xs text-gray-500">Amount</div>
              <div className="font-bold text-gray-800">${loan.totalAmount}</div>
            </div>
          </div>

          <div className="flex items-start space-x-2">
            <TrendingUp className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <div className="text-xs text-gray-500">Interest</div>
              <div className="font-bold text-gray-800">
                {loan.interestRate}%
              </div>
            </div>
          </div>

          <div className="flex items-start space-x-2">
            <Calendar className="w-5 h-5 text-purple-600 mt-0.5" />
            <div>
              <div className="text-xs text-gray-500">Duration</div>
              <div className="font-bold text-gray-800">{loan.duration}mo</div>
            </div>
          </div>

          <div className="flex items-start space-x-2">
            <User className="w-5 h-5 text-gray-600 mt-0.5" />
            <div>
              <div className="text-xs text-gray-500">Milestones</div>
              <div className="font-bold text-gray-800">
                {loan.milestones.length}
              </div>
            </div>
          </div>
        </div>

        <button className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition">
          View Details
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
