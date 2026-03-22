#!/usr/bin/env bash
set -euo pipefail

# 1. Source CONTRACT_ID
if [ ! -f frontend/.env ]; then
  echo "Error: frontend/.env not found. Deploy first."
  exit 1
fi

source frontend/.env
CONTRACT_ID=$VITE_CONTRACT_ID

# 2. Smoke Tests
echo "--- SMOKE TESTS ---"

echo "1. Register Product..."
stellar contract invoke --id "$CONTRACT_ID" --network testnet --source deployer -- \
  register_product --owner "$(stellar keys address deployer)" --id "PROD-CLI-001" --name "CLI Test Widget"

echo "2. Get Product..."
stellar contract invoke --id "$CONTRACT_ID" --network testnet --source deployer -- \
  get_product --product_id "PROD-CLI-001"

echo "3. Update Status..."
stellar contract invoke --id "$CONTRACT_ID" --network testnet --source deployer -- \
  update_status --caller "$(stellar keys address deployer)" --product_id "PROD-CLI-001" \
  --new_status InTransit --note "Left factor via CLI"

echo "4. Get History..."
stellar contract invoke --id "$CONTRACT_ID" --network testnet --source deployer -- \
  get_history --product_id "PROD-CLI-001"

echo "5. Get All Products..."
stellar contract invoke --id "$CONTRACT_ID" --network testnet --source deployer -- \
  get_all_products

echo "✅ All smoke tests completed."
