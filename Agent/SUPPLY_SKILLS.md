# 🛠 SKILLS.md — Supply Chain Tracking dApp

All technical skill domains required to build, test, and deploy the `stellar-supply` decentralized supply chain tracking dApp on Stellar Soroban.

---

## 1. Rust — Soroban Smart Contract Development

**Proficiency Required:** Intermediate–Advanced

### What You Need to Know

#### Soroban SDK Macros
- `#[contract]` — marks the contract entry struct
- `#[contractimpl]` — marks the implementation block exported on-chain
- `#[contracttype]` — enables on-chain serialization for enums and structs; required on ALL custom types used in storage or function signatures
- `#[contracterror]` — defines typed error codes returned to callers; each variant gets an integer discriminant

#### Soroban Types
- `Address` — represents a Stellar account or contract; call `.require_auth()` to enforce signature
- `String` — Soroban's on-chain string (from `soroban_sdk::String`, not `std::string::String`)
- `Vec<T>` — growable on-chain list supporting `.push_back()`, `.get()`, `.len()`
- `u32`, `u64` — unsigned integers for counters and timestamps
- `bool` — for authorization flags
- `Env` — the execution environment; access storage, ledger, crypto, and events through it

#### On-Chain Storage Patterns
- `env.storage().persistent()` — survives ledger TTL; used for all product and authorization state
- `env.storage().persistent().get::<K, V>(&key)` — returns `Option<V>`
- `env.storage().persistent().set(&key, &value)` — write value
- `env.storage().persistent().has(&key)` — existence check
- Custom `DataKey` enum with `#[contracttype]` as the universal key type

#### Authorization Patterns
- `address.require_auth()` — halts execution if the address has not authorized this invocation; must be called inside the contract, not outside
- Multi-role pattern: check caller identity against product's `owner` field; also check `Authorized(product_id, caller)` in storage
- Product ownership: stored in the `Product` struct; compared against caller to distinguish owner from authorized third party

#### Append-Only History Pattern
- Load `Vec<StatusUpdate>` from storage
- `.push_back()` the new entry
- Write the entire Vec back to storage
- This is the core immutability guarantee — no delete or update operations are ever performed on existing history entries

#### Input Validation on Chain
- Validate string length with `.len()` before any state mutation
- Use `if id.len() == 0 || id.len() > 32 { panic!(...) }` pattern
- Return typed errors via `#[contracterror]` rather than raw panics where possible

#### Ledger Timestamp
- `env.ledger().timestamp()` returns the current ledger close time as Unix seconds (`u64`)
- Use for `registered_at`, `timestamp` in `StatusUpdate`

#### Unit Testing with Soroban Testutils
- `Env::default()` — creates a clean in-memory test environment
- `env.ledger().set_timestamp(n)` — set a custom timestamp for time-sensitive tests
- `Address::generate(&env)` — creates a mock address with automatic auth
- Register contract: `env.register_contract(None, SupplyChainContract {})`
- Generate client: `SupplyChainContractClient::new(&env, &contract_id)`
- Test panics: use `#[should_panic]` or `std::panic::catch_unwind` pattern
- Test the full status lifecycle in a single test function

### Tools & Commands
```bash
cargo build --target wasm32-unknown-unknown --release
cargo test
cargo test -- --nocapture    # see println! during tests
rustup target add wasm32-unknown-unknown
```

---

## 2. Supply Chain Domain Knowledge

**Proficiency Required:** Basic

### What You Need to Know
- Understand the standard physical journey of a product:
  `Manufacturer → Carrier → Warehouse → Last-mile Carrier → Customer`
- Understand why immutability matters: disputes, audits, insurance claims, regulatory compliance
- Know the difference between actor roles:
  - **Owner/Manufacturer**: the entity that registers a product on-chain; has full admin rights
  - **Authorized Updater**: a logistics partner (carrier, warehouse operator) granted permission to log status updates for a specific product only
  - **Public Observer**: anyone who can look up a product's full history without any wallet or permission
- Understand why **transparency** (anyone can read) + **access control** (only authorized parties can write) is the core value proposition of a blockchain supply chain system
- Know the full status lifecycle and what each status means in physical terms:
  - `Created` — product registered by manufacturer
  - `InTransit` — en route to next destination
  - `AtWarehouse` — arrived at intermediate storage
  - `OutForDelivery` — with last-mile delivery agent
  - `Delivered` — received by end customer
  - `Returned` — customer returning the product
  - `Disputed` — status contested by a party

---

## 3. Stellar CLI — Testnet Operations

**Proficiency Required:** Intermediate

### What You Need to Know
- Generate and manage deployer identities:
  - `stellar keys generate deployer --network testnet`
  - `stellar keys address deployer`
  - `stellar keys ls`
- Fund accounts via Stellar Friendbot HTTP API
- Build and optimize WASM binaries:
  - `cargo build --target wasm32-unknown-unknown --release`
  - `stellar contract optimize --wasm <path>`
- Deploy to testnet and capture the contract ID:
  - `stellar contract deploy --wasm <path> --network testnet --source deployer`
- Invoke contract functions from CLI with typed arguments:
  - String args: `--arg-name "value"`
  - Enum args: `--arg-name StatusVariant`
  - Address args: `--arg-name GABCD...`
- Read and interpret XDR-encoded return values from CLI output
- Pipe outputs and parse contract IDs in bash scripts

---

## 4. Stellar JavaScript SDK

**Proficiency Required:** Advanced

### What You Need to Know

#### Transaction Construction
- `TransactionBuilder` — set source account, fee, network passphrase, timeout
- `Operation.invokeContractFunction` (via `Contract.call(...)`) — build a Soroban invocation
- Argument encoding:
  - `xdr.ScVal.scvString(Buffer.from('PROD-001'))` for strings
  - `new Address(pubkey).toScVal()` for addresses
  - Custom enum encoding: `xdr.ScVal.scvVec([xdr.ScVal.scvSymbol('InTransit')])`
  - `nativeToScVal` for primitive types

#### Transaction Lifecycle
1. `server.simulateTransaction(tx)` — get resource fees + footprint
2. `SorobanRpc.assembleTransaction(tx, sim)` — apply footprint to transaction
3. `signTransaction(xdr, { networkPassphrase })` via Freighter — user signs
4. `server.sendTransaction(signed)` — submit, get initial hash
5. Poll `server.getTransaction(hash)` every 2s — check `SUCCESS`, `FAILED`, `NOT_FOUND`

#### Reading Contract State (Read-Only)
- Simulate a read call without submitting a real transaction
- Use `sim.result?.retval` to get the return value from simulation
- Decode with `scValToNative` for primitive types
- Decode structs manually by parsing `xdr.ScMap` fields

#### Error Handling
- Parse `sim.error` for simulation failures
- Parse `txResult.resultMetaXdr` for on-chain execution errors
- Extract `SupplyError` integer codes from Soroban error envelopes
- Map error codes to user-readable messages

### Tools
- `@stellar/stellar-sdk` v11+
- Soroban RPC: `https://soroban-testnet.stellar.org`
- Stellar Expert: `https://stellar.expert/explorer/testnet`

---

## 5. Freighter Wallet Integration

**Proficiency Required:** Intermediate

### What You Need to Know
- `isConnected()` — check if Freighter is installed and user has previously connected
- `requestAccess()` — prompt user to allow access; returns `{ publicKey }` or throws
- `getPublicKey()` — get current connected public key
- `getNetworkDetails()` — returns `{ networkPassphrase, network, networkUrl }`
- `signTransaction(xdr, { networkPassphrase })` — present signing popup to user; returns signed XDR or throws if user rejects
- Handle the "user rejected" case gracefully — show a non-alarming message
- Handle "Freighter not installed" — show install link, not an error

---

## 6. React + TypeScript Frontend

**Proficiency Required:** Intermediate–Advanced

### TypeScript
- Strict mode: `"strict": true`, no `any`, no implicit `any`
- Discriminated union types for `ProductStatus` and `TxStatus`
- All shared interfaces in a single `types.ts` file
- Type-safe `Record<ProductStatus, string>` for `STATUS_LABELS` and `STATUS_COLORS`

### React Patterns
- Functional components only with typed props interfaces
- Custom hooks for all business logic — components are pure UI
- React Context for wallet state (passed to all pages)
- `useEffect` for data fetching on mount and when dependencies change
- `useCallback` on event handlers passed to child components
- React Router v6: `<Routes>`, `<Route>`, `useNavigate()`, `useParams()`

### Async State Management
- Three-state model per async operation: `loading | data | error`
- `TxState` as a full status machine for transaction lifecycle
- Disable interactive elements during in-flight operations
- Refresh data automatically after successful mutations

### Timeline UI Pattern
- Vertical timeline with CSS using `::before` pseudo-element for the connecting line
- Colored dots per status using inline `style={{ backgroundColor: STATUS_COLORS[status] }}`
- Pulse animation on the latest entry using `@keyframes` in CSS Module
- Timestamp formatting: `new Date(timestamp * 1000).toLocaleString()`
- Address truncation utility: `addr.slice(0, 6) + '...' + addr.slice(-4)`

### Form Validation
- Controlled inputs with `useState`
- Product ID: enforce `/^[A-Z0-9-]{1,32}$/` pattern; convert to uppercase on change
- Note: max 128 chars with live character counter `(note.length)/128`
- Shares: not needed for this project
- Stellar address: validate starts with `G` and is 56 chars before submitting

### Routing Strategy
- `/` → `TrackPage` (public, no wallet required)
- `/manage` → `ManagePage` (requires wallet connection)
- `*` → `NotFound`
- Redirect from `/manage` to `/` with a toast if wallet not connected

---

## 7. Transparency & Audit UX Design

**Proficiency Required:** Basic–Intermediate

### What You Need to Know
- Design for two distinct user personas:
  1. **Public observer / customer** — just wants to see their shipment status; no wallet, no friction
  2. **Supply chain operator / owner** — needs to register, update, and manage products; requires wallet
- The Track page must be fully functional without a wallet — search by product ID, see full timeline
- Every data point on the timeline must be sourced from on-chain data — no off-chain caching that could be disputed
- Show actor addresses (truncated) next to each timeline entry — this is the accountability feature
- Show the full timestamp (date + time) — precision matters for delivery disputes
- Notes on status updates add human context — show them prominently
- Status badges must be instantly recognizable — use both color AND an emoji label

---

## 8. Web3 Security Practices

**Proficiency Required:** Intermediate

### What You Need to Know
- `require_auth()` on every mutating contract function — no exceptions
- Owner-only operations (grant/revoke auth) must verify `caller == product.owner` on-chain
- Frontend validates network passphrase before any transaction
- Product IDs validated both client-side and on-chain
- Never commit `.env` — use `.env.example` with placeholder values
- Deployer keys stored in Stellar CLI identity store, never in code

---

## 9. Bash Scripting & DevOps

**Proficiency Required:** Basic–Intermediate

### What You Need to Know
- `set -euo pipefail` — fail fast on any error
- Fund, deploy, and smoke-test the full contract lifecycle in three clean scripts
- Capture the deployed contract ID from Stellar CLI stdout and write it to `frontend/.env`
- Invoke multi-argument contract functions with correct type annotations
- Test the full happy path (register → update → query) in `invoke-test.sh`

---

## Skill Summary Table

| # | Domain | Level | Primary Tools |
|---|---|---|---|
| 1 | Rust / Soroban SDK | Intermediate–Advanced | `soroban-sdk`, `cargo` |
| 2 | Supply Chain Domain | Basic | Lifecycle knowledge, actor roles |
| 3 | Stellar CLI & Testnet | Intermediate | `stellar` CLI, Friendbot |
| 4 | Stellar JS SDK | Advanced | `stellar-sdk`, Soroban RPC |
| 5 | Freighter Wallet | Intermediate | `@stellar/freighter-api` |
| 6 | React + TypeScript | Intermediate–Advanced | Vite, React 18, React Router v6 |
| 7 | Transparency UX Design | Basic–Intermediate | Timeline UI, dual-persona design |
| 8 | Web3 Security | Intermediate | Auth model, key hygiene |
| 9 | Bash Scripting | Basic–Intermediate | `deploy.sh`, `invoke-test.sh` |
