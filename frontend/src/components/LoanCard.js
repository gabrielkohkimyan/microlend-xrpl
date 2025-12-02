import React from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, DollarSign, TrendingUp, User, Award } from "lucide-react";

const LoanCard = ({ loan, showActions = true }) => {
  const navigate = useNavigate();
  const fundingProgress = (loan.fundedAmount / loan.totalAmount) * 100;

  const categoryColors = {
    education: "bg-blue-100 text-blue-800 border-blue-300",
    business: "bg-green-100 text-green-800 border-green-300",
    medical: "bg-red-100 text-red-800 border-red-300",
    agriculture: "bg-yellow-100 text-yellow-800 border-yellow-300",
    other: "bg-gray-100 text-gray-800 border-gray-300",
  };

  const statusColors = {
    open: "bg-green-100 text-green-800",
    funded: "bg-blue-100 text-blue-800",
    active: "bg-purple-100 text-purple-800",
    completed: "bg-gray-100 text-gray-800",
  };

  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 border-b border-gray-200">
        <div className="flex justify-between items-start">
          <h3 className="text-xl font-bold text-gray-800 flex-1 pr-4">
            {loan.title}
          </h3>
          <div className="flex flex-col items-end space-y-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                categoryColors[loan.category]
              }`}
            >
              {loan.category}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                statusColors[loan.status]
              }`}
            >
              {loan.status}
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-6">
        <p className="text-gray-600 mb-4 line-clamp-2">{loan.description}</p>

        {/* Stats Grid */}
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
                {loan.interestRate}% APR
              </div>
            </div>
          </div>

          <div className="flex items-start space-x-2">
            <Calendar className="w-5 h-5 text-purple-600 mt-0.5" />
            <div>
              <div className="text-xs text-gray-500">Duration</div>
              <div className="font-bold text-gray-800">
                {loan.duration} months
              </div>
            </div>
          </div>

          <div className="flex items-start space-x-2">
            <Award className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <div className="text-xs text-gray-500">Milestones</div>
              <div className="font-bold text-gray-800">
                {loan.milestones.length} phases
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        {loan.status !== "open" && (
          <div className="mb-4">
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Progress</span>
              <span>{fundingProgress.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${fundingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Borrower Info */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <User size={16} />
            <span>By: {loan.borrower.name}</span>
          </div>

          {showActions && loan.status === "open" && (
            <button
              onClick={() => navigate(`/loan/${loan._id}`)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg"
            >
              View Details
            </button>
          )}

          {showActions &&
            (loan.status === "funded" || loan.status === "active") && (
              <button
                onClick={() => navigate(`/loan/${loan._id}`)}
                className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-2 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Track Progress
              </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default LoanCard;
