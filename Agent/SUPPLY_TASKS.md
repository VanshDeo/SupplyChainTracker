# ✅ TASKS.md — Supply Chain Tracking dApp

Complete, dependency-ordered task breakdown for building and shipping the `stellar-supply` decentralized supply chain tracking dApp. Complete each phase before starting the next.

---

## Phase 1 — Environment Setup

- [ ] **T-001** Install Rust via `rustup` — verify with `rustc --version`
- [ ] **T-002** Add wasm target: `rustup target add wasm32-unknown-unknown`
  - Verify: `rustup target list --installed | grep wasm32`
- [ ] **T-003** Install Stellar CLI — verify with `stellar --version`
- [ ] **T-004** Install Node.js v20 LTS — verify with `node --version` and `npm --version`
- [ ] **T-005** Install Freighter browser extension (Chrome/Brave/Firefox)
  - Set network to **Testnet** inside Freighter settings
- [ ] **T-006** Generate deployer identity: `stellar keys generate deployer --network testnet`
  - Note public key: `stellar keys address deployer`
- [ ] **T-007** Create root directory `stellar-supply/` with subdirectories:
  - `contract/src/`, `frontend/src/`, `scripts/`
- [ ] **T-008** Initialize git: `git init`
- [ ] **T-009** Create `.gitignore`:
  - Entries: `target/`, `node_modules/`, `.env`, `*.wasm`

---

## Phase 2 — Smart Contract

### 2A — Scaffolding

- [ ] **T-101** Create `contract/Cargo.toml`
  - `name = "stellar-supply"`, `crate-type = ["cdylib"]`
  - `soroban-sdk = { version = "20.0.0", features = ["alloc"] }`
  - `[dev-dependencies]` with testutils feature
  - Full `[profile.release]` WASM optimization block
- [ ] **T-102** Create `contract/src/lib.rs` with `#![no_std]` declaration and empty contract skeleton
- [ ] **T-103** Verify compilation before adding any logic:
  - `cargo build --target wasm32-unknown-unknown --release` — must succeed cleanly

### 2B — Data Model

- [ ] **T-104** Define `ProductStatus` enum with `#[contracttype]` and `#[derive(Clone, PartialEq, Debug)]`
  - Variants: `Created`, `InTransit`, `AtWarehouse`, `OutForDelivery`, `Delivered`, `Returned`, `Disputed`
- [ ] **T-105** Define `StatusUpdate` struct with `#[contracttype]` and `#[derive(Clone)]`
  - Fields: `status: ProductStatus`, `updated_by: Address`, `timestamp: u64`, `note: String`
- [ ] **T-106** Define `Product` struct with `#[contracttype]` and `#[derive(Clone)]`
  - Fields: `id: String`, `name: String`, `owner: Address`, `current_status: ProductStatus`, `history: Vec<StatusUpdate>`, `registered_at: u64`
- [ ] **T-107** Define `DataKey` enum with `#[contracttype]`
  - Variants: `Product(String)`, `ProductIds`, `Authorized(String, Address)`
- [ ] **T-108** Define `SupplyError` enum with `#[contracterror]` and `#[derive(Copy, Clone, Debug, PartialEq)]`
  - Variants with codes: `ProductNotFound=1`, `ProductExists=2`, `Unauthorized=3`, `InvalidStatus=4`, `InvalidProductId=5`, `SameStatusUpdate=6`, `NoteLimitExceeded=7`

### 2C — Contract Functions

- [ ] **T-109** Implement `register_product(env: Env, owner: Address, id: String, name: String)`
  - Call `owner.require_auth()`
  - Validate `id.len() > 0 && id.len() <= 32` — panic `InvalidProductId` if not
  - Check `DataKey::Product(id.clone())` does not exist — panic `ProductExists` if it does
  - Build initial `StatusUpdate { status: Created, updated_by: owner.clone(), timestamp: env.ledger().timestamp(), note: "Product registered" }`
  - Build `Product` struct with `history: vec![initial_update]`, `registered_at: env.ledger().timestamp()`
  - Save to `DataKey::Product(id.clone())`
  - Append `id` to `DataKey::ProductIds` Vec (create if not exists)

- [ ] **T-110** Implement `update_status(env: Env, caller: Address, product_id: String, new_status: ProductStatus, note: String)`
  - Call `caller.require_auth()`
  - Load product — panic `ProductNotFound` if missing
  - Check `caller == product.owner` OR `DataKey::Authorized(product_id.clone(), caller.clone())` exists — panic `Unauthorized` if neither
  - Validate `note.len() <= 128` — panic `NoteLimitExceeded` if not
  - Validate `new_status != product.current_status` — panic `SameStatusUpdate` if same
  - Build new `StatusUpdate` with `env.ledger().timestamp()`
  - Push to `product.history`
  - Set `product.current_status = new_status`
  - Set `product.updated_at = env.ledger().timestamp()` (add `updated_at: u64` field to struct if needed)
  - Save updated product

- [ ] **T-111** Implement `grant_authorization(env: Env, owner: Address, product_id: String, updater: Address)`
  - Call `owner.require_auth()`
  - Load product — panic `ProductNotFound` if missing
  - Verify `owner == product.owner` — panic `Unauthorized` if not
  - Set `DataKey::Authorized(product_id, updater) = true` in persistent storage

- [ ] **T-112** Implement `revoke_authorization(env: Env, owner: Address, product_id: String, updater: Address)`
  - Call `owner.require_auth()`
  - Load product — panic `ProductNotFound` if missing
  - Verify `owner == product.owner` — panic `Unauthorized` if not
  - Remove `DataKey::Authorized(product_id, updater)` from persistent storage (use `.remove()`)

- [ ] **T-113** Implement `get_product(env: Env, product_id: String) -> Product`
  - Return product or panic `ProductNotFound`

- [ ] **T-114** Implement `get_all_products(env: Env) -> Vec<Product>`
  - Read `DataKey::ProductIds` — return empty Vec if not set
  - Map each ID to its `Product` struct

- [ ] **T-115** Implement `is_authorized(env: Env, product_id: String, address: Address) -> bool`
  - Check `DataKey::Authorized(product_id, address)` exists in storage
  - Return `true` if exists, `false` otherwise

- [ ] **T-116** Implement `get_history(env: Env, product_id: String) -> Vec<StatusUpdate>`
  - Load product, return `product.history`

### 2D — Unit Tests

- [ ] **T-117** Write `test_register_product`
  - Register product, verify ID stored, `current_status == Created`, `history.len() == 1`
- [ ] **T-118** Write `test_duplicate_product_fails`
  - Register same ID twice — second call panics `ProductExists`
- [ ] **T-119** Write `test_empty_id_fails`
  - Register with empty string ID — panics `InvalidProductId`
- [ ] **T-120** Write `test_update_status_by_owner`
  - Register, then owner updates to `InTransit` — verify status and history length
- [ ] **T-121** Write `test_update_status_by_authorized`
  - Register, grant auth to address B, B updates status — succeeds
- [ ] **T-122** Write `test_update_status_unauthorized`
  - Register, random address C tries to update — panics `Unauthorized`
- [ ] **T-123** Write `test_same_status_update_fails`
  - Register (status=Created), try to update to Created again — panics `SameStatusUpdate`
- [ ] **T-124** Write `test_grant_and_revoke_auth`
  - Grant auth → `is_authorized` returns true → revoke → `is_authorized` returns false
- [ ] **T-125** Write `test_revoke_auth_blocks_update`
  - Grant auth → address B updates successfully → revoke → B tries again → panics `Unauthorized`
- [ ] **T-126** Write `test_long_note_rejected`
  - Update with a 129-character note — panics `NoteLimitExceeded`
- [ ] **T-127** Write `test_full_lifecycle`
  - Register → InTransit → AtWarehouse → OutForDelivery → Delivered
  - Assert `history.len() == 5`, `current_status == Delivered`
- [ ] **T-128** Write `test_get_all_products`
  - Register 3 products, `get_all_products` returns all 3
- [ ] **T-129** Write `test_get_history`
  - Register + 2 status updates → `get_history` returns Vec of length 3
- [ ] **T-130** Write `test_non_owner_cannot_grant_auth`
  - Random address tries to call `grant_authorization` — panics `Unauthorized`
- [ ] **T-131** Run all tests: `cargo test` — all 14 must show `ok`

---

## Phase 3 — Deployment Scripts

- [ ] **T-201** Write `scripts/fund-account.sh`
  - Get deployer public key, call Friendbot, print confirmation
  - `chmod +x scripts/fund-account.sh`
- [ ] **T-202** Write `scripts/deploy.sh`
  - Build → optimize → deploy → write `VITE_CONTRACT_ID` to `frontend/.env`
  - Print `"Deployed: <CONTRACT_ID>"`
  - `chmod +x scripts/deploy.sh`
- [ ] **T-203** Write `scripts/invoke-test.sh`
  - Source `CONTRACT_ID` from `frontend/.env`
  - Invoke all 6 read/write functions with sample data
  - Print each result
  - `chmod +x scripts/invoke-test.sh`
- [ ] **T-204** Run `./scripts/fund-account.sh` — confirm funded
- [ ] **T-205** Run `./scripts/deploy.sh` — confirm contract ID written to `.env`
- [ ] **T-206** Run `./scripts/invoke-test.sh` — confirm all 6 invocations succeed

---

## Phase 4 — Frontend Setup

- [ ] **T-301** Initialize Vite project: `npm create vite@latest frontend -- --template react-ts`
- [ ] **T-302** Install dependencies:
  - `npm install @stellar/stellar-sdk @stellar/freighter-api react-router-dom`
- [ ] **T-303** Configure `tsconfig.json`
  - `"strict": true`, `"moduleResolution": "bundler"`, `"target": "ES2020"`
- [ ] **T-304** Configure `vite.config.ts`
  - Add `@vitejs/plugin-react`
  - Add `Buffer` polyfill plugin for Stellar SDK compatibility
- [ ] **T-305** Create `frontend/.env` from `.env.example`, fill in testnet values
- [ ] **T-306** Create `frontend/src/types.ts`
  - Define all types: `ProductStatus`, `StatusUpdate`, `Product`, `TxStatus`, `TxState`
  - Export `STATUS_ORDER`, `STATUS_LABELS`, `STATUS_COLORS` constants
- [ ] **T-307** Verify dev server starts without errors: `npm run dev`

---

## Phase 5 — Contract Client Layer

- [ ] **T-401** Create `frontend/src/contract/index.ts` with imports and `ContractError` class
- [ ] **T-402** Implement `registerProduct(params)` — full tx lifecycle, return txHash
- [ ] **T-403** Implement `updateStatus(params)` — full tx lifecycle, return txHash
- [ ] **T-404** Implement `grantAuthorization(params)` — full tx lifecycle, return txHash
- [ ] **T-405** Implement `revokeAuthorization(params)` — full tx lifecycle, return txHash
- [ ] **T-406** Implement `getProduct(productId)` — simulate read, decode and return `Product`
- [ ] **T-407** Implement `getAllProducts()` — simulate read, decode and return `Product[]`
- [ ] **T-408** Implement `isAuthorized(productId, address)` — simulate read, return boolean
- [ ] **T-409** Implement `getHistory(productId)` — simulate read, return `StatusUpdate[]`
- [ ] **T-410** Add `onStatus` callback firing at each tx stage: `building → awaiting_signature → submitting → polling → success/failed`

---

## Phase 6 — React Hooks

- [ ] **T-501** Create `frontend/src/hooks/useWallet.ts`
  - Detect Freighter on mount, expose `connect`, `disconnect`, `publicKey`, `isConnected`, `isCorrectNetwork`
  - Validate network passphrase on connect
- [ ] **T-502** Create `frontend/src/hooks/useProduct.ts`
  - Implement `searchProduct(id)` — fetch product, handle not-found with friendly error
  - Implement `updateStatus(newStatus, note)` — manage `txState` through full lifecycle
  - Implement `registerProduct(id, name)` — manage `txState`
  - Implement `grantAuth(updater)` and `revokeAuth(updater)`
  - Implement `refresh()` — re-fetch current product
  - Return all state and actions

---

## Phase 7 — Components

- [ ] **T-601** Create `ConnectWallet.tsx`
  - Connect/disconnect button, truncated key display, wrong-network banner
  - CSS Module: `ConnectWallet.module.css`
- [ ] **T-602** Create `ProductSearch.tsx`
  - Controlled input, uppercase enforcement, Enter key support
  - Loading state, "not found" inline error
  - CSS Module: `ProductSearch.module.css`
- [ ] **T-603** Create `StatusBadge.tsx`
  - Color-coded pill using `STATUS_COLORS` and `STATUS_LABELS`
  - Background at 15% opacity, text at full color
  - CSS Module: `StatusBadge.module.css`
- [ ] **T-604** Create `StatusTimeline.tsx`
  - Vertical timeline with connecting line via CSS `::before`
  - Colored dot per entry, pulsing animation on latest entry
  - Address truncation, locale-formatted timestamps, note display
  - Empty state message
  - CSS Module: `StatusTimeline.module.css`
- [ ] **T-605** Create `UpdateStatusForm.tsx`
  - Status dropdown (excludes current), note textarea with char counter
  - Disabled during in-flight tx, resets on success
  - Embeds `TxStatus` component
  - CSS Module: `UpdateStatusForm.module.css`
- [ ] **T-606** Create `RegisterProductForm.tsx`
  - ID input (uppercase, alphanumeric+hyphens, 32-char limit with counter) + name input
  - Validation before submit, disabled during tx
  - Embeds `TxStatus` component
  - CSS Module: `RegisterProductForm.module.css`
- [ ] **T-607** Create `AuthorizerPanel.tsx`
  - Address input for granting access
  - List of authorized addresses with "Revoke" per row
  - `TxStatus` for each in-flight operation
  - CSS Module: `AuthorizerPanel.module.css`
- [ ] **T-608** Create `TxStatus.tsx`
  - Step indicator showing current stage
  - Success: green check + tx hash link to Stellar Expert
  - Failure: red X + error message
  - Hidden when status is `idle`
  - CSS Module: `TxStatus.module.css`

---

## Phase 8 — Pages

- [ ] **T-701** Create `frontend/src/pages/TrackPage.tsx`
  - `ProductSearch` at top
  - On search result: product header (ID, name, owner, registered date), `StatusBadge` for current status
  - `StatusTimeline` with full history
  - If wallet connected + (owner or authorized): render `UpdateStatusForm` below timeline
  - If wallet connected + owner: show "Manage Product" link to `/manage`
  - Empty state before any search
- [ ] **T-702** Create `frontend/src/pages/ManagePage.tsx`
  - Redirect to `/` if wallet not connected
  - "Register New Product" toggle → shows `RegisterProductForm`
  - Grid/list of all products owned by connected wallet
  - Click product → select it; show `AuthorizerPanel` for selected product
  - Show `UpdateStatusForm` for selected product (owner always authorized)
- [ ] **T-703** Create `frontend/src/pages/NotFound.tsx`
  - "404 — Page not found" with a link back to `/`
- [ ] **T-704** Create `frontend/src/App.tsx`
  - React Router `BrowserRouter` + `Routes`
  - Route `/` → `TrackPage`
  - Route `/manage` → `ManagePage`
  - Route `*` → `NotFound`
  - Sticky header: app title + nav links (`Track`, `Manage`) + `ConnectWallet`
  - Wallet context provided at root level
- [ ] **T-705** Create `frontend/src/main.tsx`
  - Render `<App />` into `#root` wrapped in `ErrorBoundary`

---

## Phase 9 — Integration & QA

- [ ] **T-801** Start dev server: `npm run dev`
- [ ] **T-802** Track page loads with empty search state — no errors in console
- [ ] **T-803** Search for `PROD-TEST` — verify "Product not found" error shown
- [ ] **T-804** Connect Freighter — verify truncated key in header, correct network
- [ ] **T-805** Register a new product from Manage page — verify all 5 tx stages show in `TxStatus`
- [ ] **T-806** Navigate to Track page, search the registered product — verify `Created` status in timeline
- [ ] **T-807** Update status to `InTransit` with a note — verify timeline grows, status badge updates
- [ ] **T-808** Complete full lifecycle: InTransit → AtWarehouse → OutForDelivery → Delivered
  - Verify timeline shows 5 entries with correct timestamps and actor addresses
- [ ] **T-809** Grant authorization to a second Freighter account
  - Switch wallets, verify the second account can update status
- [ ] **T-810** Revoke authorization, switch back to second wallet, attempt update — verify "Unauthorized" error
- [ ] **T-811** Try updating to the same status — verify `SameStatusUpdate` error shown
- [ ] **T-812** Enter a note longer than 128 chars — verify char counter turns red and submit is blocked
- [ ] **T-813** Switch Freighter to wrong network — verify warning banner appears
- [ ] **T-814** Test Track page without any wallet connected — verify full read-only functionality works
- [ ] **T-815** Test at 375px mobile width — all pages readable and functional
- [ ] **T-816** Run `npm run build` — verify zero TypeScript errors

---

## Phase 10 — Documentation & Polish

- [ ] **T-901** Write complete `README.md`:
  - Project description and transparency model explanation
  - System diagram (ASCII): Customer → Search → Soroban / Manufacturer → Register/Update → Soroban
  - Actor roles table: Owner vs Authorized Updater vs Public Observer
  - Prerequisites: Rust, Stellar CLI, Node 20+, Freighter
  - Step-by-step local setup
  - Contract deployment instructions (fund → deploy → smoke test)
  - Frontend run instructions
  - How to run contract unit tests
  - Status lifecycle diagram (Created → InTransit → ... → Delivered)
  - Environment variable reference table
- [ ] **T-902** Add JSDoc comments to all exported functions in `contract/index.ts`
- [ ] **T-903** Add JSDoc comments to both custom hooks
- [ ] **T-904** Remove all debug `console.log` statements from the entire frontend
- [ ] **T-905** Final `.gitignore` audit — `.env`, `target/`, `node_modules/` excluded
- [ ] **T-906** Final commit: `feat: complete stellar-supply chain tracking dApp`

---

## Task Summary Table

| Phase | Task Range | Count | Description |
|---|---|---|---|
| Phase 1 | T-001 → T-009 | 9 | Environment setup |
| Phase 2 | T-101 → T-131 | 31 | Smart contract + 14 unit tests |
| Phase 3 | T-201 → T-206 | 6 | Deployment scripts + testnet |
| Phase 4 | T-301 → T-307 | 7 | Frontend project setup |
| Phase 5 | T-401 → T-410 | 10 | Contract client layer |
| Phase 6 | T-501 → T-502 | 2 | React hooks |
| Phase 7 | T-601 → T-608 | 8 | Shared components |
| Phase 8 | T-701 → T-705 | 5 | Pages + routing |
| Phase 9 | T-801 → T-816 | 16 | Integration & QA |
| Phase 10 | T-901 → T-906 | 6 | Documentation & polish |
| **TOTAL** | | **100 tasks** | **Full project lifecycle** |

---

## ✔️ Definition of Done

A task is complete when ALL of the following are true:
1. Code compiles without errors (Rust) or TypeScript violations
2. All related unit tests pass (`cargo test`)
3. Feature works end-to-end on Stellar Testnet in the browser
4. No `console.log` debug statements remain in frontend code
5. Change is committed with a meaningful commit message

---

## 🚦 Critical Path — Fastest Working Demo

Complete these tasks in order for the fastest path to a live, working dApp:

```
T-001 → T-006     Environment
T-101 → T-116     Contract logic (skip tests)
T-201 → T-206     Deploy to testnet
T-301 → T-307     Frontend setup
T-401 → T-409     Contract client
T-501 → T-502     Hooks
T-601 → T-604     Core components (Connect, Search, Badge, Timeline)
T-605             UpdateStatusForm
T-701             TrackPage (MVP)
T-801 → T-808     Core QA
```

Then circle back for T-117–T-131 (tests), T-606–T-608 + T-702–T-705 (Manage page), and T-901–T-906 (docs).
