import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../utils/WalletContext';
import { ArrowRight, Shield, Zap, Globe } from 'lucide-react';

const Home = () => {
  const navigate = useNavigate();
  const { isConnected } = useWallet();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
        <div className="text-center">
          <h1 className="text-6xl font-bold text-gray-900 mb-6">
            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">MicroLend</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Peer-to-peer lending powered by XRPL blockchain. 
            Get funded with milestone-based escrows and build your reputation on-chain.
          </p>
          
          <div className="flex justify-center space-x-4">
            {isConnected ? (
              <>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
                >
                  <span>Browse Loans</span>
                  <ArrowRight size={20} />
                </button>
                <button
                  onClick={() => navigate('/create-loan')}
                  className="flex items-center space-x-2 bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-50 transition-all shadow-lg border-2 border-blue-600"
                >
                  <span>Create Loan</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate('/connect')}
                className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
              >
                <span>Get Started</span>
                <ArrowRight size={20} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-24 grid md:grid-cols-3 gap-8">
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <Shield className="w-12 h-12 text-blue-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Secure Escrows</h3>
            <p className="text-gray-600">Funds locked in XRPL escrows until milestones completed</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <Zap className="w-12 h-12 text-yellow-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Instant Settlement</h3>
            <p className="text-gray-600">4-second transaction finality on XRP Ledger</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <Globe className="w-12 h-12 text-green-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">USD Stablecoin</h3>
            <p className="text-gray-600">Borrow and lend in stable USD-backed tokens</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;