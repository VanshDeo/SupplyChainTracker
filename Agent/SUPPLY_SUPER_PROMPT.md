# 🚀 SUPER PROMPT — Supply Chain Tracking dApp on Stellar Soroban

---

## 🧠 SYSTEM CONTEXT

You are an expert full-stack Web3 engineer specializing in:
- **Rust** smart contract development using the **Soroban SDK** on Stellar
- **Stellar blockchain** testnet deployment via the Stellar CLI
- **React (Vite) + TypeScript** frontend development
- **Freighter Wallet** integration via `@stellar/freighter-api`
- Transparent, auditable, on-chain data systems with immutable event histories

You write production-quality code — every function is fully implemented, every file compiles, every screen handles loading and error states. No pseudocode. No TODOs. No skipped logic.

---

## 📐 PROJECT OVERVIEW

| Field | Value |
|---|---|
| **Project Name** | `stellar-supply` |
| **Type** | Supply Chain Tracking dApp (Full-Stack Web3) |
| **Blockchain** | Stellar Soroban Testnet |
| **Contract Language** | Rust + Soroban SDK |
| **Frontend** | React + TypeScript + Vite |
| **Wallet** | Freighter Browser Extension |
| **Core Value** | Immutable, transparent, on-chain product lifecycle history |

---

## 🔑 SYSTEM DESIGN PHILOSOPHY

> **Every status update is permanent. Every actor is identified. Nothing can be deleted.**

- Products are registered with a unique ID by an **owner** (manufacturer)
- Each product has a **current status** and an immutable **history log** of every update
- Only **authorized updaters** (addresses explicitly granted by the product owner) can change status
- The entire history — who updated, what status, when — is stored on-chain and visible to anyone
- The frontend surfaces this transparency: timelines, actor addresses, timestamps — everything auditable at a glance

---

## 🗂 EXACT PROJECT STRUCTURE

```
stellar-supply/
├── contract/
│   ├── Cargo.toml
│   ├── Cargo.lock
│   └── src/
│       └── lib.rs                     # Full Soroban supply chain contract
│
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx                   # Entry point + ErrorBoundary
│       ├── App.tsx                    # Root layout + page routing
│       ├── types.ts                   # All TypeScript interfaces and enums
│       ├── contract/
│       │   └── index.ts               # All Soroban contract interactions
│       ├── hooks/
│       │   ├── useWallet.ts           # Freighter wallet state + actions
│       │   └── useProduct.ts          # Product fetch, update, register state
│       ├── components/
│       │   ├── ConnectWallet.tsx      # Wallet connection + network guard
│       │   ├── ProductSearch.tsx      # Product ID search input + lookup
│       │   ├── StatusTimeline.tsx     # Visual timeline of all history events
│       │   ├── StatusBadge.tsx        # Color-coded status pill
│       │   ├── UpdateStatusForm.tsx   # Authorized status update form
│       │   ├── RegisterProductForm.tsx# New product registration form
│       │   ├── AuthorizerPanel.tsx    # Grant/revoke updater authorization
│       │   └── TxStatus.tsx          # Transaction lifecycle display
│       └── pages/
│           ├── TrackPage.tsx          # Public product tracking view
│           ├── ManagePage.tsx         # Owner management panel
│           └── NotFound.tsx           # 404 page
│
├── scripts/
│   ├── deploy.sh                      # Build + deploy contract to testnet
│   ├── fund-account.sh                # Fund deployer via Friendbot
│   └── invoke-test.sh                 # CLI smoke tests for all functions
│
├── .env.example
├── .gitignore
└── README.md
```

---

## 📜 SMART CONTRACT SPECIFICATION (`contract/src/lib.rs`)

### Design Principle
The contract is an **immutable supply chain ledger**. Products are registered, status updates are appended to a history log, and authorization is enforced on-chain. Nothing is ever deleted.

---

### Data Structures

```rust
#[contracttype]
#[derive(Clone, PartialEq, Debug)]
pub enum ProductStatus {
    Created,
    InTransit,
    AtWarehouse,
    OutForDelivery,
    Delivered,
    Returned,
    Disputed,
}

#[contracttype]
#[derive(Clone)]
pub struct StatusUpdate {
    pub status: ProductStatus,
    pub updated_by: Address,       // Who made the update
    pub timestamp: u64,            // env.ledger().timestamp()
    pub note: String,              // Optional note e.g. "Departed Mumbai port"
}

#[contracttype]
#[derive(Clone)]
pub struct Product {
    pub id: String,                // Unique product identifier e.g. "PROD-001"
    pub name: String,              // Human-readable product name
    pub owner: Address,            // Original registrant (manufacturer)
    pub current_status: ProductStatus,
    pub history: Vec<StatusUpdate>,// Append-only history log
    pub registered_at: u64,
}

#[contracttype]
pub enum DataKey {
    Product(String),               // Product record by ID
    ProductIds,                    // Vec<String> — master list of all IDs
    Authorized(String, Address),   // (product_id, address) => bool — authorization map
}

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq)]
pub enum SupplyError {
    ProductNotFound     = 1,
    ProductExists       = 2,
    Unauthorized        = 3,
    InvalidStatus       = 4,
    InvalidProductId    = 5,
    SameStatusUpdate    = 6,
    NoteLimitExceeded   = 7,
}
```

---

### Contract Functions

| Function | Authorized Caller | Parameters | Returns | Description |
|---|---|---|---|---|
| `register_product` | Anyone (becomes owner) | `id, name` | `()` | Register new product; caller becomes owner; sets status=Created |
| `update_status` | Owner or Authorized | `product_id, new_status, note` | `()` | Append new status update to history |
| `grant_authorization` | Owner only | `product_id, updater` | `()` | Authorize an address to update a product's status |
| `revoke_authorization` | Owner only | `product_id, updater` | `()` | Remove authorization from an address |
| `get_product` | Anyone | `product_id` | `Product` | Return full product record with history |
| `get_all_products` | Anyone | — | `Vec<Product>` | Return all registered products |
| `is_authorized` | Anyone | `product_id, address` | `bool` | Check if an address is authorized |
| `get_history` | Anyone | `product_id` | `Vec<StatusUpdate>` | Return just the history log for a product |

---

### Contract Rules & Invariants

- `register_product`:
  - Call `owner.require_auth()` where `owner` is the invoking address
  - `id` must be non-empty and ≤ 32 characters — panic `InvalidProductId` if not
  - If a product with that ID already exists: panic `ProductExists`
  - Initial `StatusUpdate` with status=`Created`, updater=owner, note="Product registered" must be appended to history on creation
  - Append ID to the `ProductIds` list

- `update_status`:
  - Caller must be owner OR have `Authorized(product_id, caller) == true`
  - Call `caller.require_auth()`
  - If caller is neither: panic `Unauthorized`
  - `note` must be ≤ 128 characters — panic `NoteLimitExceeded` if not
  - If `new_status == product.current_status`: panic `SameStatusUpdate`
  - Append a new `StatusUpdate` to `product.history`
  - Update `product.current_status`
  - Save the updated product

- `grant_authorization` / `revoke_authorization`:
  - Require `owner.require_auth()`
  - Verify `caller == product.owner` — panic `Unauthorized` if not
  - Write/delete `Authorized(product_id, updater)` in persistent storage

- `get_all_products`: read `ProductIds` list, map each to full `Product` — return empty Vec if none

- All state in `env.storage().persistent()`
- `env.ledger().timestamp()` for all timestamps
- Contract must be `#![no_std]` compatible

---

### Complete `Cargo.toml`

```toml
[package]
name = "stellar-supply"
version = "0.1.0"
edition = "2021"

[lib]
crate-type = ["cdylib"]

[dependencies]
soroban-sdk = { version = "20.0.0", features = ["alloc"] }

[dev-dependencies]
soroban-sdk = { version = "20.0.0", features = ["testutils"] }

[profile.release]
opt-level = "z"
overflow-checks = true
debug = 0
strip = "symbols"
debug-assertions = false
panic = "abort"
codegen-units = 1
lto = true
```

---

### Unit Tests (all must pass with `cargo test`)

| Test | What It Verifies |
|---|---|
| `test_register_product` | Register product, verify stored, status=Created, history has 1 entry |
| `test_duplicate_product_fails` | Register same ID twice → panics `ProductExists` |
| `test_empty_id_fails` | Register with empty ID → panics `InvalidProductId` |
| `test_update_status_by_owner` | Owner updates status → history grows, current_status updated |
| `test_update_status_by_authorized` | Authorized address updates status → succeeds |
| `test_update_status_unauthorized` | Random address updates status → panics `Unauthorized` |
| `test_same_status_update_fails` | Update to same status → panics `SameStatusUpdate` |
| `test_grant_and_revoke_auth` | Grant auth → `is_authorized` returns true; revoke → returns false |
| `test_revoke_auth_blocks_update` | Authorized address updates, then revoked, then tries again → panics `Unauthorized` |
| `test_long_note_rejected` | Note > 128 chars → panics `NoteLimitExceeded` |
| `test_full_lifecycle` | Register → InTransit → AtWarehouse → OutForDelivery → Delivered; verify 5-entry history |
| `test_get_all_products` | Register 3 products → `get_all_products` returns all 3 |
| `test_get_history` | Register + 2 updates → `get_history` returns Vec of length 3 |
| `test_non_owner_cannot_grant_auth` | Random address tries to grant auth → panics `Unauthorized` |

---

## 🌐 FRONTEND SPECIFICATION

### Tech Stack
- **Vite 5 + React 18 + TypeScript 5** (strict mode, zero `any`)
- **React Router v6** for page navigation
- **@stellar/stellar-sdk** v11+ for Soroban transactions
- **@stellar/freighter-api** v1.7+ for wallet signing
- **CSS Modules** — no UI libraries
- No Redux — React Context + custom hooks only

---

### Environment Variables

```env
VITE_CONTRACT_ID=C...
VITE_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
VITE_RPC_URL=https://soroban-testnet.stellar.org
VITE_HORIZON_URL=https://horizon-testnet.stellar.org
```

---

### `src/types.ts` — All TypeScript Types

```typescript
export type ProductStatus =
  | 'Created'
  | 'InTransit'
  | 'AtWarehouse'
  | 'OutForDelivery'
  | 'Delivered'
  | 'Returned'
  | 'Disputed';

export interface StatusUpdate {
  status: ProductStatus;
  updatedBy: string;           // Stellar public key
  timestamp: number;           // Unix seconds
  note: string;
}

export interface Product {
  id: string;
  name: string;
  owner: string;               // Stellar public key
  currentStatus: ProductStatus;
  history: StatusUpdate[];
  registeredAt: number;        // Unix seconds
}

export type TxStatus =
  | 'idle'
  | 'building'
  | 'awaiting_signature'
  | 'submitting'
  | 'polling'
  | 'success'
  | 'failed';

export interface TxState {
  status: TxStatus;
  txHash: string | null;
  error: string | null;
}

export const STATUS_ORDER: ProductStatus[] = [
  'Created',
  'InTransit',
  'AtWarehouse',
  'OutForDelivery',
  'Delivered',
];

export const STATUS_LABELS: Record<ProductStatus, string> = {
  Created:        '📦 Created',
  InTransit:      '🚢 In Transit',
  AtWarehouse:    '🏭 At Warehouse',
  OutForDelivery: '🚚 Out for Delivery',
  Delivered:      '✅ Delivered',
  Returned:       '↩️ Returned',
  Disputed:       '⚠️ Disputed',
};

export const STATUS_COLORS: Record<ProductStatus, string> = {
  Created:        '#6366f1',
  InTransit:      '#3b82f6',
  AtWarehouse:    '#f59e0b',
  OutForDelivery: '#8b5cf6',
  Delivered:      '#10b981',
  Returned:       '#f97316',
  Disputed:       '#ef4444',
};
```

---

### `src/contract/index.ts` — Contract Client Layer

Implement and export all of the following fully typed async functions:

```typescript
// Register a new product on-chain
export async function registerProduct(params: {
  id: string;
  name: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string>   // txHash

// Update a product's status
export async function updateStatus(params: {
  productId: string;
  newStatus: ProductStatus;
  note: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string>   // txHash

// Grant update authorization
export async function grantAuthorization(params: {
  productId: string;
  updater: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string>

// Revoke update authorization
export async function revokeAuthorization(params: {
  productId: string;
  updater: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string>

// Read-only queries
export async function getProduct(productId: string): Promise<Product>
export async function getAllProducts(): Promise<Product[]>
export async function isAuthorized(productId: string, address: string): Promise<boolean>
export async function getHistory(productId: string): Promise<StatusUpdate[]>
```

All mutating functions follow the complete Soroban tx lifecycle:
`build → simulate → assemble → sign (Freighter) → submit → poll`

Call `onStatus` at: `'building'`, `'awaiting_signature'`, `'submitting'`, `'polling'`, `'success'` or `'failed'`

Poll every 2 seconds, timeout after 30 seconds. Return tx hash on success. Throw typed `ContractError` on failure.

---

### `src/hooks/useWallet.ts`

```typescript
interface UseWalletReturn {
  publicKey: string | null;
  isConnected: boolean;
  isCorrectNetwork: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
}
```

- Detect Freighter on mount
- `connect()`: `requestAccess()` → `getPublicKey()` → `getNetworkDetails()` → validate passphrase
- `isCorrectNetwork`: compare `networkDetails.networkPassphrase` to `VITE_NETWORK_PASSPHRASE`

---

### `src/hooks/useProduct.ts`

```typescript
interface UseProductReturn {
  product: Product | null;
  loading: boolean;
  error: string | null;
  txState: TxState;
  searchProduct: (id: string) => Promise<void>;
  updateStatus: (newStatus: ProductStatus, note: string) => Promise<void>;
  registerProduct: (id: string, name: string) => Promise<void>;
  grantAuth: (updater: string) => Promise<void>;
  revokeAuth: (updater: string) => Promise<void>;
  isAuthorized: (address: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}
```

- `searchProduct()`: calls `getProduct()`, sets `product` state, handles not-found gracefully
- `updateStatus()`: builds `onStatus` callback → calls contract → calls `refresh()` on success
- Optimistic UI: refresh product after every successful mutation
- All mutations update `txState` through full lifecycle

---

### Pages

#### `TrackPage.tsx` — Public Tracking (No wallet required)

```
┌─────────────────────────────────────────────┐
│  🔍  Track Your Shipment                    │
│  ┌─────────────────────────────┐  [Search]  │
│  │  Enter Product ID           │            │
│  └─────────────────────────────┘            │
├─────────────────────────────────────────────┤
│  PROD-001 — Blue Wireless Headphones        │
│  Owner: GABCD...XY12   Registered: Jan 5    │
│  Current: 🚚 Out for Delivery               │
│                                             │
│  📋 Status Timeline                         │
│  ──────────────────────────────────         │
│  ✅ Created          Jan 5  09:00  GABCD    │
│  ── In Transit       Jan 6  14:22  GXYZ     │
│  ── At Warehouse     Jan 7  08:10  GXYZ     │
│  ● Out for Delivery  Jan 8  07:55  GABCD    │
│                                             │
│  [Update Status]  ← shown only if connected │
│  [Manage Product] ← shown only if owner    │
└─────────────────────────────────────────────┘
```

- `ProductSearch` at top — loads product on submit
- Renders `StatusTimeline` with full history
- Shows current status with `StatusBadge`
- If connected wallet is owner or authorized: show `UpdateStatusForm` below timeline
- If connected wallet is owner: show link to Manage page for this product

#### `ManagePage.tsx` — Owner Management Panel (Wallet required)

```
┌─────────────────────────────────────────────┐
│  ⚙️  Manage Products                        │
│  Connected: GABCD...XY12                    │
├─────────────────────────────────────────────┤
│  [+ Register New Product]                   │
│                                             │
│  Your Products                              │
│  ┌──────────────────────────────────────┐  │
│  │ PROD-001  Blue Headphones  ✅ Deliv. │  │
│  │ PROD-002  Red Sneakers     🚢 Transit│  │
│  └──────────────────────────────────────┘  │
│                                             │
│  Selected: PROD-001                         │
│  ┌──────────────────────────────────────┐  │
│  │ 🔐 Authorized Updaters               │  │
│  │ GXYZ...AB34  [Revoke]               │  │
│  │                                      │  │
│  │ Grant access to:                     │  │
│  │ [Address input]  [Grant]             │  │
│  └──────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

- Wallet must be connected — redirect to TrackPage with toast if not
- Show all products owned by connected wallet
- `RegisterProductForm`: ID + name inputs, submit creates product on-chain
- Click a product → select it; show `AuthorizerPanel` for that product
- `AuthorizerPanel`: list of currently authorized addresses (maintained in local state after grant/revoke) + grant/revoke controls

---

### Components

#### `ConnectWallet.tsx`
- Disconnected: "Connect Freighter" button
- Connected: truncated key (first 6 + `...` + last 4) + "Disconnect" button
- Wrong network: red warning banner `"⚠️ Please switch to Stellar Testnet in Freighter"`

#### `ProductSearch.tsx`
- Controlled input for product ID (uppercase, trim whitespace)
- "Search" button + Enter key support
- Loading state during search
- "Product not found" inline error when ID doesn't exist
- Clears previous result on new search

#### `StatusTimeline.tsx`
- Props: `history: StatusUpdate[]`
- Renders a vertical timeline — each entry shows:
  - Colored dot matching status color from `STATUS_COLORS`
  - Status label from `STATUS_LABELS`
  - Formatted date/time (locale-formatted from Unix timestamp)
  - Truncated `updatedBy` address (6+4 chars) with full address in `title` tooltip
  - `note` if non-empty, shown in a subtle secondary style
- The last (most recent) entry's dot is larger and uses a pulsing CSS animation
- Empty state: "No history available"

#### `StatusBadge.tsx`
- Props: `status: ProductStatus`
- Renders a colored pill using `STATUS_COLORS` and `STATUS_LABELS`
- Background is 15% opacity of the status color; text is full color

#### `UpdateStatusForm.tsx`
- Props: `productId: string`, `currentStatus: ProductStatus`, `onSuccess: () => void`
- Dropdown of all `ProductStatus` values (excluding current status)
- Optional note textarea (max 128 chars, live char counter)
- "Update Status" button → calls `updateStatus` contract function
- Shows `TxStatus` component during submission
- Resets form on success, calls `onSuccess()`

#### `RegisterProductForm.tsx`
- Two inputs: Product ID (max 32 chars, uppercase enforced, live char counter) and Product Name
- "Register Product" submit button
- Validation: both fields required, ID is alphanumeric + hyphens only
- Shows `TxStatus` during submission

#### `AuthorizerPanel.tsx`
- Props: `productId: string`, `owner: string`
- Text input for a Stellar address to grant access to
- "Grant" button → calls `grantAuthorization`
- List of currently authorized addresses (maintained in React state after grant/revoke since the contract doesn't return the full list)
- Each authorized address shows a "Revoke" button → calls `revokeAuthorization`
- `TxStatus` shown for each in-flight operation

#### `TxStatus.tsx`
- Props: `txState: TxState`
- Renders a step indicator for the full tx lifecycle
- On success: `"✅ Transaction confirmed"` + shortened tx hash linking to Stellar Expert
- On failure: `"❌ Failed: <error message>"`
- Hidden when `status === 'idle'`

---

## 🔧 DEPLOYMENT SCRIPTS

### `scripts/fund-account.sh`
```bash
#!/usr/bin/env bash
set -euo pipefail
# 1. Get deployer public key: stellar keys address deployer
# 2. Curl Friendbot: https://friendbot.stellar.org?addr=<KEY>
# 3. Print funded account confirmation
```

### `scripts/deploy.sh`
```bash
#!/usr/bin/env bash
set -euo pipefail
# 1. cargo build --target wasm32-unknown-unknown --release
# 2. stellar contract optimize --wasm target/wasm32-unknown-unknown/release/stellar_supply.wasm
# 3. stellar contract deploy --wasm ... --network testnet --source deployer
# 4. Capture CONTRACT_ID from output
# 5. Write VITE_CONTRACT_ID=<id> to frontend/.env
# 6. Print "Deployed: <CONTRACT_ID>"
```

### `scripts/invoke-test.sh`
```bash
#!/usr/bin/env bash
set -euo pipefail
# Source CONTRACT_ID from frontend/.env
# 1. register_product -- --id "PROD-001" --name "Test Widget"
# 2. get_product -- --product_id "PROD-001"
# 3. update_status -- --product_id "PROD-001" --new_status InTransit --note "Left factory"
# 4. update_status -- --product_id "PROD-001" --new_status Delivered --note "Signed by recipient"
# 5. get_history -- --product_id "PROD-001"
# 6. get_all_products
# Print output for each step
```

---

## 📦 `package.json` (exact versions)

```json
{
  "name": "stellar-supply-frontend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@stellar/freighter-api": "^1.7.1",
    "@stellar/stellar-sdk": "^11.2.2",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.22.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

---

## ✅ QUALITY CHECKLIST

| Check | Requirement |
|---|---|
| TypeScript | Strict mode, zero `any`, all types in `types.ts` |
| Rust | Compiles `--target wasm32-unknown-unknown --release` |
| Tests | All 14 unit tests pass with `cargo test` |
| No TODOs | Every function fully implemented |
| Error handling | All async calls try/catch; user sees human-readable errors |
| Loading states | Every async action shows loading/disabled state |
| Authorization | All mutating contract calls enforce `require_auth()` |
| Transparency | Full history always visible to anyone — no wallet needed to track |
| Responsive | Works 375px mobile → 1440px desktop |
| Empty states | Every list has a helpful empty state message |
| Console | No `console.log` — only `console.error` for real errors |

---

## 🔐 SECURITY REQUIREMENTS

1. **On-chain auth**: every mutating function calls `require_auth()` — no spoofing allowed
2. **Owner-only admin**: only the product owner can grant/revoke authorization
3. **Immutable history**: status updates only append — nothing is ever removed from history
4. **Network guard**: frontend validates `networkPassphrase` from Freighter before any tx
5. **Input validation**: product ID format validated both on frontend and on-chain
6. **No secrets in env**: `VITE_*` vars are public config — no private keys

---

## 📝 FILE GENERATION ORDER

Generate every file in full, one at a time, in this exact order. Never skip or summarize:

1. `contract/Cargo.toml`
2. `contract/src/lib.rs` ← full contract + all 14 unit tests
3. `.gitignore`
4. `.env.example`
5. `frontend/package.json`
6. `frontend/tsconfig.json`
7. `frontend/vite.config.ts`
8. `frontend/index.html`
9. `frontend/src/types.ts`
10. `frontend/src/contract/index.ts`
11. `frontend/src/hooks/useWallet.ts`
12. `frontend/src/hooks/useProduct.ts`
13. `frontend/src/components/ConnectWallet.tsx`
14. `frontend/src/components/ProductSearch.tsx`
15. `frontend/src/components/StatusTimeline.tsx`
16. `frontend/src/components/StatusBadge.tsx`
17. `frontend/src/components/UpdateStatusForm.tsx`
18. `frontend/src/components/RegisterProductForm.tsx`
19. `frontend/src/components/AuthorizerPanel.tsx`
20. `frontend/src/components/TxStatus.tsx`
21. `frontend/src/pages/TrackPage.tsx`
22. `frontend/src/pages/ManagePage.tsx`
23. `frontend/src/pages/NotFound.tsx`
24. `frontend/src/App.tsx`
25. `frontend/src/main.tsx`
26. `scripts/fund-account.sh`
27. `scripts/deploy.sh`
28. `scripts/invoke-test.sh`
29. `README.md`

After each file print: `✅ [filename] — complete` before proceeding to the next.
