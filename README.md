# 💸 MicroLend - P2P Lending on XRPL

> **Winner Project - BCK XRPL Hackathon 2024**

Peer-to-peer microfinance platform powered by XRP Ledger, featuring milestone-based escrows, RLUSD stablecoin integration, and on-chain reputation tokens.

## 🎯 Problem Statement

A large global credit gap affects millions of individuals and small businesses—students, gig workers, and micro/small enterprises—who lack access to affordable, transparent credit from traditional financial institutions. Existing solutions often suffer from:
- High interest rates (e.g., 18-24% in informal markets)
- Lengthy approval processes (weeks or longer)
- Lack of transparency in fund usage
- Limited trust between lenders and borrowers

## 💡 Our Solution

MicroLend leverages XRPL's programmable money features to create a transparent, efficient P2P lending platform:

- **Milestone-Based Escrows**: Funds released only when borrowers complete verified milestones
- **RLUSD Stablecoin**: Stable USD-pegged loans immune to crypto volatility  
- **Reputation Tokens (TRS)**: On-chain credit scores that improve with successful loans
- **4-Second Settlement**: Instant fund transfers via XRPL
- **NFT Certificates**: Verifiable completion credentials

## 🏗️ Architecture
```
┌─────────────────────────────────────────────┐
│           React Frontend (Port 3000)        │
│   • Wallet Management  • Loan Discovery    │
│   • Milestone Tracking • User Dashboard    │
└─────────────────┬───────────────────────────┘
                  │ REST API
┌─────────────────▼───────────────────────────┐
│        Node.js Backend (Port 5000)          │
│   • User Management    • Loan Logic         │
│   • Escrow Service     • Reputation System  │
└─────────────────┬───────────────────────────┘
                  │
    ┌─────────────┼─────────────┐
    ▼             ▼             ▼
┌─────────┐  ┌─────────┐  ┌──────────┐
│  XRPL   │  │ MongoDB │  │  XRPL    │
│ Testnet │  │Database │  │ Explorer │
└─────────┘  └─────────┘  └──────────┘
```

## ✨ XRPL Features Used

| Feature | Implementation | Impact |
|---------|---------------|---------|
| **Escrow** | Time-locked milestone payments | Trust & transparency |
| **RLUSD/USD Tokens** | Stablecoin lending | No volatility risk |
| **TRS Reputation Tokens** | On-chain credit scores | Decentralized trust |
| **NFT Minting** | Loan completion certificates | Verifiable credentials |
| **DID** | User identity verification | Privacy-preserving KYC |

## 🎥 Demo Video

[▶️ Watch Demo (3 mins)](https://drive.google.com/file/d/1ab2NOVr8zwRL79vZvaCajyLkEEkbu1Vy/view?usp=sharing)

## 🚀 Quick Start

### Prerequisites
- Node.js v16+
- MongoDB
- XRPL Testnet access

### Installation
```bash
# Clone repository
git clone https://github.com/yourusername/microlend-xrpl.git
cd microlend-xrpl

# Backend setup
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev

# Frontend setup (new terminal)
cd ../frontend
npm install
npm start
```

### Environment Variables

Create `backend/.env`:
```env
PORT=5000
XRPL_NETWORK=wss://s.altnet.rippletest.net:51233
RLUSD_ISSUER=USE_SYSTEM_WALLET
MONGODB_URI=mongodb://localhost:27017/microlend
SYSTEM_WALLET_SEED=your_seed_here
```

## 🧪 Testing
```bash
# Backend tests
cd backend
node test.js

# API tests (PowerShell)
.\test-api.ps1
```

## 📊 Technical Highlights

- **Backend**: Node.js + Express + MongoDB
- **Frontend**: React + Tailwind CSS
- **Blockchain**: XRPL (xrpl.js v3.0)
- **Smart Contracts**: Native XRPL escrows (no custom contracts needed!)
- **Token Standards**: 
  - USD (RLUSD stablecoin)
  - TRS (Reputation tokens)
  - NFTokens (Certificates)

## 🎯 Real-World Impact

- **For Borrowers**: 
  - Access to affordable credit (8-12% vs 18-24%)
  - Build verifiable on-chain reputation
  - Transparent milestone tracking

- **For Lenders**:
  - Risk mitigation through escrows
  - Higher returns than traditional savings (8-12% vs 4-6%)
  - Direct social impact

- **Market Size**: 
  - Large underserved populations globally (students, micro/small businesses, gig workers)
  - The global unmet credit need is in the trillions of dollars

## 🗺️ Future Roadmap

**Phase 1 (Current)**: MVP with core lending features  
**Phase 2**: Mobile app + KYC integration  
**Phase 3**: Credit scoring AI model  
**Phase 4**: Multi-currency support (INR, EUR)  
**Phase 5**: Institutional lender partnerships

## 🏆 Hackathon Judging Criteria Alignment

| Criteria | Our Approach | Evidence |
|----------|-------------|----------|
| **Innovation** | First P2P lending with XRPL escrows + reputation tokens | Novel combination of features |
| **Technical Execution** | Full-stack MVP with real XRPL integration | Live testnet transactions |
| **Real-World Impact** | Addresses large credit gaps in underserved communities globally | Clear target market |
| **Presentation** | Clean UI, video demo, comprehensive docs | This README + demo |

## 🤝 Team

- **Developer**: Koh Kim Yan Gabriel - Full-stack development, XRPL integration
- **Concept**: Inspired by microfinance needs in underserved communities globally

## 📄 License

MIT License - See LICENSE file

## 🙏 Acknowledgments

- Ripple for hosting the hackathon
- XRPL Foundation for excellent documentation
- Testnet faucet for funding our wallets

---

**Built with ❤️ for the NUS Fintech Summit 2026**

*Empowering financial inclusion through blockchain technology*
