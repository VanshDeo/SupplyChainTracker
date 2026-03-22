#!/usr/bin/env bash
set -euo pipefail

# 1. Get deployer public key
DEPLOYER=$(stellar keys address deployer)

# 2. Curl Friendbot
echo "Funding account: $DEPLOYER"
curl -X GET "https://friendbot.stellar.org?addr=$DEPLOYER"

echo ""
echo "✅ Account funded: $DEPLOYER"
