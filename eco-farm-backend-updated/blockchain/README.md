Blockhain integration for Eco Farm Trace

This folder includes the smart contract used by the backend and a deploy script.

How to deploy locally
1. Start a local chain: `npx hardhat node` (or Ganache running at CHAIN_RPC)
2. Deploy: `npm run chain:deploy` (it will print the contract address)
3. Set `CONTRACT_ADDRESS` and `PRIVATE_KEY` in `.env`

Notes
- The backend will attempt to use CONTRACT_ADDRESS and PRIVATE_KEY when interacting with the chain. If they are not set, on-chain functions will be skipped and fall back to the DB-only mode.
- Events created on the product_events table are attempted to be mirrored on-chain (via `ProductEvent`). The backend stores transaction hashes in `product_events.tx_hash`.
