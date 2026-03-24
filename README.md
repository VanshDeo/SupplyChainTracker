# Stellar Supply Chain Tracker 🚀

A decentralized, transparent supply chain tracking application built on the **Stellar Testnet** using **Soroban Smart Contracts** and a premium **React (Vite)** frontend.

## 🌟 Overview
The Stellar Supply Chain Tracker allows businesses and consumers to meticulously track the lifecycle of a product on the immutable Stellar blockchain. From registration to delivery, every status update is cryptographically signed, timestamped, and visible to anyone in the world.

### Key Features
- **Register Products**: Create immutable records of new products on the blockchain.
- **Role-based Authorization**: Owners can grant or revoke updating permissions to specific addresses (e.g., manufacturers, distributors).
- **Track Status Timeline**: View the precise, immutable timeline of a product's journey (`REGISTERED`, `IN_TRANSIT`, `DELIVERED`, etc.).
- **Premium UI/UX**: Features a highly polished, responsive glassmorphic dark-mode dashboard built with CSS modules and React.

---

## 📸 Previews

### Contract Address : 
CA5BWPWO4ZVBKHLW3LVDBMGVPCGT4BXOCQ3EYDIWPK5JQYUOL43AST3O

### Dashboard Preview
![Dashboard Preview](./screenshots/Dashboard%20image.png)

### Stellar Labs Contract View
![Stellar Labs Preview](./screenshots/Stellar%20image.png)

*(Note: Ensure the `screenshots/` directory is pushed to your Git repository for these images to render correctly on GitHub).*

---

## ⛓️ Smart Contract Details
- **Network**: Stellar Testnet
- **Deployed Contract ID**: `CA5BWPWO4ZVBKHLW3LVDBMGVPCGT4BXOCQ3EYDIWPK5JQYUOL43AST3O`
- **Explorer Link**: [View on Stellar Expert](https://stellar.expert/explorer/testnet/contract/CA5BWPWO4ZVBKHLW3LVDBMGVPCGT4BXOCQ3EYDIWPK5JQYUOL43AST3O)

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [Rust](https://www.rust-lang.org/) & Cargo (for smart contract compilation)
- [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools)
- **Freighter Wallet** browser extension configured for the **Stellar Testnet**.

### 1. Smart Contract Configuration (Optional)
The smart contracts are located in the `contract/` directory. If you want to deploy your own instance of the contract instead of using the pre-deployed one above, you can run the deployment script:

```bash
# from the root of the project
./scripts/deploy.sh
```
*Note: This script automatically compiles the Rust WASM, optimizes it, deploys it to Testnet, and writes the resulting Contract ID directly to your `frontend/.env` file!*

### 2. Frontend Setup
The shiny new frontend dashboard lives in the `frontend/` directory.

```bash
cd frontend
npm install
npm run dev
```

The application will start a local dev server, typically on `http://localhost:5173`. Open it in your browser and connect your Freighter wallet to interact with the tracking system!

---

## 🛠️ Built With
- **[Soroban](https://soroban.stellar.org/)**: Next-generations smart contracts on Stellar.
- **[Stellar SDK](https://github.com/stellar/js-stellar-sdk)**: Javascript library for interacting with the Stellar Network.
- **[React](https://reactjs.org/) & [Vite](https://vitejs.dev/)**: Lightning fast modern frontend stack.
