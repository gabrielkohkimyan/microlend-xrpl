import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useWallet } from "../utils/WalletContext";
import { userAPI } from "../services/api";
import { Wallet, LogOut, User, PlusCircle, List } from "lucide-react";

const Navbar = () => {
  const { isConnected, user, wallet, disconnectWallet } = useWallet();
  const navigate = useNavigate();
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    if (wallet?.address) {
      fetchBalance();
    }
  }, [wallet]);

  const fetchBalance = async () => {
    try {
      const result = await userAPI.getProfile(wallet.address);
      if (result.success) {
        setBalance(result.user.xrpBalance / 1000000);
      }
    } catch (error) {
      console.error("Error fetching balance:", error);
    }
  };

  const handleDisconnect = () => {
    disconnectWallet();
    navigate("/");
  };

  return (
    <nav className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <div className="text-2xl font-bold">💸 MicroLend</div>
          </Link>

          <div className="flex items-center space-x-6">
            {isConnected ? (
              <>
                <Link
                  to="/dashboard"
                  className="hover:text-blue-200 transition flex items-center space-x-1"
                >
                  <List size={18} />
                  <span>Browse</span>
                </Link>

                <Link
                  to="/create-loan"
                  className="hover:text-blue-200 transition flex items-center space-x-1"
                >
                  <PlusCircle size={18} />
                  <span>Create</span>
                </Link>

                <Link
                  to="/my-loans"
                  className="hover:text-blue-200 transition flex items-center space-x-1"
                >
                  <User size={18} />
                  <span>My Loans</span>
                </Link>

                <div className="flex items-center space-x-3 border-l border-blue-400 pl-6">
                  <div className="text-right">
                    <div className="text-sm font-semibold">{user?.name}</div>
                    <div className="text-xs text-blue-200">
                      {balance !== null
                        ? `${balance.toFixed(2)} XRP`
                        : user?.address?.substring(0, 8) + "..."}
                    </div>
                  </div>

                  <button
                    onClick={handleDisconnect}
                    className="flex items-center space-x-1 bg-blue-500 hover:bg-blue-600 px-3 py-2 rounded-lg transition"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              </>
            ) : (
              <Link
                to="/connect"
                className="flex items-center space-x-2 bg-white text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-lg font-semibold transition"
              >
                <Wallet size={18} />
                <span>Connect</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
