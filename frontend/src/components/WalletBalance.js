import React, { useState, useEffect } from "react";
import { useWallet } from "../utils/WalletContext";
import { userAPI } from "../services/api";
import { Wallet, RefreshCw } from "lucide-react";

const WalletBalance = () => {
  const { wallet, user } = useWallet();
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fundLoading, setFundLoading] = useState(false);

  useEffect(() => {
    if (wallet?.address) {
      fetchBalance();
    }
  }, [wallet]);

  const fetchBalance = async () => {
    setLoading(true);
    try {
      const result = await userAPI.getProfile(wallet.address);
      if (result.success) {
        setBalance(result.user.xrpBalance / 1000000); // Convert drops to XRP
      }
    } catch (error) {
      console.error("Error fetching balance:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFund = async () => {
    const seed = prompt("Enter your wallet seed to request testnet XRP:");
    if (!seed) return;

    setFundLoading(true);
    try {
      const result = await userAPI.fundWallet(wallet.address, seed);
      if (result.success) {
        alert(`✅ ${result.message}\nNew balance: ${result.balance} XRP`);
        fetchBalance(); // Refresh balance
      }
    } catch (error) {
      alert("❌ Error: " + (error.response?.data?.error || error.message));
    } finally {
      setFundLoading(false);
    }
  };

  if (!wallet) return null;

  return (
    <div className="bg-white rounded-lg shadow p-4 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <Wallet className="w-6 h-6 text-blue-600" />
        <div>
          <div className="text-sm text-gray-500">Balance</div>
          <div className="text-xl font-bold text-gray-900">
            {loading
              ? "Loading..."
              : balance !== null
              ? `${balance.toFixed(2)} XRP`
              : "N/A"}
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <button
          onClick={fetchBalance}
          disabled={loading}
          className="p-2 text-gray-600 hover:text-blue-600 transition"
          title="Refresh balance"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
        </button>

        <button
          onClick={handleFund}
          disabled={fundLoading}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition disabled:opacity-50 flex items-center space-x-1"
        >
          {fundLoading ? (
            <span>Requesting...</span>
          ) : (
            <>
              <span>Get Testnet XRP</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default WalletBalance;
