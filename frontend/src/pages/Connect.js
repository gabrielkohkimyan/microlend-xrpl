import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../utils/WalletContext";
import { userAPI } from "../services/api";
import { Wallet, UserPlus, Key } from "lucide-react";

const Connect = () => {
  const navigate = useNavigate();
  const { connectWallet } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("new"); // 'new' or 'import'

  // New wallet form
  const [newWalletForm, setNewWalletForm] = useState({
    name: "",
    email: "",
    role: "both",
  });

  // Import wallet form
  const [importForm, setImportForm] = useState({
    seed: "",
    name: "",
    email: "",
    role: "both",
  });

  const handleCreateWallet = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await userAPI.register(newWalletForm);

      if (result.success) {
        connectWallet(
          { address: result.user.address, seed: result.user.seed },
          {
            name: result.user.name,
            address: result.user.address,
            did: result.user.did,
          }
        );

        alert(
          `✅ Wallet Created!\n\n⚠️ SAVE THIS SEED:\n${result.user.seed}\n\nYou'll need it to access your wallet later!`
        );
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create wallet");
    } finally {
      setLoading(false);
    }
  };

  const handleImportWallet = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await userAPI.import(
        importForm.seed,
        importForm.name,
        importForm.email,
        importForm.role
      );

      if (result.success) {
        connectWallet(
          { address: result.user.address, seed: importForm.seed },
          {
            name: result.user.name,
            address: result.user.address,
            did: result.user.did,
          }
        );

        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to import wallet");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Connect Wallet
          </h1>
          <p className="text-gray-600">
            Create new or import existing XRPL wallet
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setMode("new")}
            className={`flex-1 py-3 rounded-lg font-semibold transition ${
              mode === "new"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <UserPlus className="inline mr-2" size={20} />
            New Wallet
          </button>
          <button
            onClick={() => setMode("import")}
            className={`flex-1 py-3 rounded-lg font-semibold transition ${
              mode === "import"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <Key className="inline mr-2" size={20} />
            Import Wallet
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {/* New Wallet Form */}
        {mode === "new" && (
          <form
            onSubmit={handleCreateWallet}
            className="bg-white rounded-xl shadow-lg p-6 space-y-4"
          >
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Name
              </label>
              <input
                type="text"
                value={newWalletForm.name}
                onChange={(e) =>
                  setNewWalletForm({ ...newWalletForm, name: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter your name"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={newWalletForm.email}
                onChange={(e) =>
                  setNewWalletForm({ ...newWalletForm, email: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="your@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Role
              </label>
              <select
                value={newWalletForm.role}
                onChange={(e) =>
                  setNewWalletForm({ ...newWalletForm, role: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="both">Both (Borrower & Lender)</option>
                <option value="borrower">Borrower Only</option>
                <option value="lender">Lender Only</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create Wallet"}
            </button>
          </form>
        )}

        {/* Import Wallet Form */}
        {mode === "import" && (
          <form
            onSubmit={handleImportWallet}
            className="bg-white rounded-xl shadow-lg p-6 space-y-4"
          >
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Wallet Seed
              </label>
              <input
                type="password"
                value={importForm.seed}
                onChange={(e) =>
                  setImportForm({ ...importForm, seed: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                placeholder="sEdXXXXXXXXXXXXXXXXXXXXXXX"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Name
              </label>
              <input
                type="text"
                value={importForm.name}
                onChange={(e) =>
                  setImportForm({ ...importForm, name: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Enter your name"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition disabled:opacity-50"
            >
              {loading ? "Importing..." : "Import Wallet"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Connect;
