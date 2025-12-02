import React, { createContext, useState, useContext, useEffect } from "react";

const WalletContext = createContext();

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error("useWallet must be used within WalletProvider");
  }
  return context;
};

export const WalletProvider = ({ children }) => {
  const [wallet, setWallet] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedWallet = localStorage.getItem("microlend_wallet");
    const savedUser = localStorage.getItem("microlend_user");

    if (savedWallet && savedUser) {
      setWallet(JSON.parse(savedWallet));
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const connectWallet = (walletData, userData) => {
    setWallet(walletData);
    setUser(userData);
    localStorage.setItem("microlend_wallet", JSON.stringify(walletData));
    localStorage.setItem("microlend_user", JSON.stringify(userData));
  };

  const disconnectWallet = () => {
    setWallet(null);
    setUser(null);
    localStorage.removeItem("microlend_wallet");
    localStorage.removeItem("microlend_user");
  };

  return (
    <WalletContext.Provider
      value={{
        wallet,
        user,
        isConnected: !!wallet,
        connectWallet,
        disconnectWallet,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};
