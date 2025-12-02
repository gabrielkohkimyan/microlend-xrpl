import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../utils/WalletContext";
import { loanAPI } from "../services/api";
import { PlusCircle, Trash2 } from "lucide-react";

const CreateLoan = () => {
  const navigate = useNavigate();
  const { user, wallet } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "education",
    totalAmount: "",
    interestRate: "",
    duration: "",
    milestones: [{ title: "", description: "", amount: "" }],
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleMilestoneChange = (index, field, value) => {
    const newMilestones = [...formData.milestones];
    newMilestones[index][field] = value;
    setFormData({ ...formData, milestones: newMilestones });
  };

  const addMilestone = () => {
    setFormData({
      ...formData,
      milestones: [
        ...formData.milestones,
        { title: "", description: "", amount: "" },
      ],
    });
  };

  const removeMilestone = (index) => {
    const newMilestones = formData.milestones.filter((_, i) => i !== index);
    setFormData({ ...formData, milestones: newMilestones });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Validate milestones sum to total
    const milestonesTotal = formData.milestones.reduce(
      (sum, m) => sum + parseFloat(m.amount || 0),
      0
    );
    const totalAmount = parseFloat(formData.totalAmount);

    if (Math.abs(milestonesTotal - totalAmount) > 0.01) {
      setError(
        `Milestones total ($${milestonesTotal}) must equal loan amount ($${totalAmount})`
      );
      setLoading(false);
      return;
    }

    try {
      const loanData = {
        borrowerAddress: wallet.address,
        borrowerName: user.name,
        title: formData.title,
        description: formData.description,
        category: formData.category,
        totalAmount: parseFloat(formData.totalAmount),
        interestRate: parseFloat(formData.interestRate),
        duration: parseInt(formData.duration),
        milestones: formData.milestones.map((m) => ({
          title: m.title,
          description: m.description,
          amount: parseFloat(m.amount),
        })),
      };

      const result = await loanAPI.create(loanData);

      if (result.success) {
        alert("✅ Loan request created successfully!");
        navigate("/my-loans");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create loan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">
          Create Loan Request
        </h1>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-lg p-8 space-y-6"
        >
          {/* Basic Info */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Loan Title
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Coding Bootcamp Fees"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="3"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Explain what you need the loan for..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Category
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="education">Education</option>
                <option value="business">Business</option>
                <option value="medical">Medical</option>
                <option value="agriculture">Agriculture</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Total Amount (USD)
              </label>
              <input
                type="number"
                name="totalAmount"
                value={formData.totalAmount}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="500"
                min="0"
                step="0.01"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Interest Rate (%)
              </label>
              <input
                type="number"
                name="interestRate"
                value={formData.interestRate}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="8"
                min="0"
                step="0.1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Duration (months)
              </label>
              <input
                type="number"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="6"
                min="1"
                required
              />
            </div>
          </div>

          {/* Milestones */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <label className="block text-sm font-semibold text-gray-700">
                Milestones
              </label>
              <button
                type="button"
                onClick={addMilestone}
                className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 font-semibold"
              >
                <PlusCircle size={18} />
                <span>Add Milestone</span>
              </button>
            </div>

            {formData.milestones.map((milestone, index) => (
              <div
                key={index}
                className="bg-gray-50 p-4 rounded-lg mb-4 relative"
              >
                {formData.milestones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMilestone(index)}
                    className="absolute top-2 right-2 text-red-600 hover:text-red-700"
                  >
                    <Trash2 size={18} />
                  </button>
                )}

                <div className="space-y-3">
                  <input
                    type="text"
                    value={milestone.title}
                    onChange={(e) =>
                      handleMilestoneChange(index, "title", e.target.value)
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder={`Milestone ${index + 1} Title`}
                    required
                  />

                  <input
                    type="text"
                    value={milestone.description}
                    onChange={(e) =>
                      handleMilestoneChange(
                        index,
                        "description",
                        e.target.value
                      )
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Description"
                  />

                  <input
                    type="number"
                    value={milestone.amount}
                    onChange={(e) =>
                      handleMilestoneChange(index, "amount", e.target.value)
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Amount (USD)"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>
            ))}

            <div className="text-sm text-gray-600 mt-2">
              Milestones Total: $
              {formData.milestones
                .reduce((sum, m) => sum + parseFloat(m.amount || 0), 0)
                .toFixed(2)}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Loan Request"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateLoan;
