import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { WalletProvider, useWallet } from "./utils/WalletContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Connect from "./pages/Connect";
import Dashboard from "./pages/Dashboard";
import CreateLoan from "./pages/CreateLoan";
import LoanDetails from "./pages/LoanDetails";
import MyLoans from "./pages/MyLoans";

const ProtectedRoute = ({ children }) => {
  const { isConnected } = useWallet();
  return isConnected ? children : <Navigate to="/connect" />;
};

function AppContent() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/connect" element={<Connect />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/create-loan"
            element={
              <ProtectedRoute>
                <CreateLoan />
              </ProtectedRoute>
            }
          />
          <Route
            path="/loan/:loanId"
            element={
              <ProtectedRoute>
                <LoanDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-loans"
            element={
              <ProtectedRoute>
                <MyLoans />
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

function App() {
  return (
    <WalletProvider>
      <AppContent />
    </WalletProvider>
  );
}

export default App;
