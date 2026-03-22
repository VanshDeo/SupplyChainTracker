#!/usr/bin/env bash
set -euo pipefail

# 1. Build
echo "Building contract..."
cd contract
cargo build --target wasm32-unknown-unknown --release
cd ..

# 2. Optimize
echo "Optimizing contract..."
stellar contract optimize --wasm contract/target/wasm32-unknown-unknown/release/stellar_supply.wasm

# 3. Deploy
echo "Deploying contract..."
CONTRACT_ID=$(stellar contract deploy --wasm contract/target/wasm32-unknown-unknown/release/stellar_supply.optimized.wasm --network testnet --source deployer)

# 4. Save to .env
echo "VITE_CONTRACT_ID=$CONTRACT_ID" > frontend/.env
echo "VITE_NETWORK_PASSPHRASE=\"Test SDF Network ; September 2015\"" >> frontend/.env
echo "VITE_RPC_URL=\"https://soroban-testnet.stellar.org\"" >> frontend/.env
echo "VITE_HORIZON_URL=\"https://horizon-testnet.stellar.org\"" >> frontend/.env

echo "✅ Deployed: $CONTRACT_ID"
