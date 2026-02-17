# Eco Farm Backend (Express + Supabase) - Updated
Includes endpoints for:
- profiles (get/update)
- user_roles (list/add/remove)
- products (public list, create/update/status/delete)
- product_events (create & list per product)

Setup:
1. Copy .env.example -> .env and fill SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
2. npm install
3. npm run dev

Chain quickstart (local):
1. Start a local chain (Hardhat node or Ganache). Example (Hardhat): `npx hardhat node`
2. In another terminal run `npm run chain:deploy` to compile and deploy the `ProductRegistry` contract to your local node. It will print the deployed address.
3. Copy the deployed contract address into your `.env` as `CONTRACT_ADDRESS=0x...` and set your account `PRIVATE_KEY` for signing.
4. Restart backend to pick up env vars and interact with contract.

Notes:
- Keep service role key secret.
- Ensure your Supabase SQL schema (tables, RLS policies, rpc has_role) exists as you provided.

Blockchain integration:
- A Solidity template contract is included in `contracts/ProductRegistry.sol` that emits events when a product is registered or a product event is added.
- You can compile and deploy this contract using Hardhat. Example: `npx hardhat compile` followed by `npx hardhat run scripts/deploy.js --network localhost` (make sure `CHAIN_RPC` points to your local dev node).
- After deployment, set `CONTRACT_ADDRESS` and `PRIVATE_KEY` in your `.env` to enable on-chain operations from the backend.

Endpoints:
- GET /api/products/:id/qr - returns a JSON with `qr` and `dataUrl` (PNG data URL) for the product.
- GET /api/products/:id/chain - fetch on-chain events for the product (if contract is configured).
- POST /api/events - create product events (will also attempt to emit on-chain events if contract configured).

Notes on role-based access:
- Farmer role is required to create products
- Distributor/retailer roles can update product status

Database schema changes (optional but recommended):
Run these in Supabase SQL editor if your tables don't already have the fields used by the backend:

```sql
ALTER TABLE products ADD COLUMN IF NOT EXISTS qr_code text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS tx_hash text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS contract_address text;
ALTER TABLE product_events ADD COLUMN IF NOT EXISTS tx_hash text;
```

This will let the backend store QR codes and on-chain tx metadata for easier lookup in the UI.

