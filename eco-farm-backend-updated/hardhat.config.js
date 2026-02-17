require('@nomicfoundation/hardhat-toolbox');
/*******************************************************************************
 * Minimal Hardhat config for the ProductRegistry contract
 */
module.exports = {
  solidity: "0.8.19",
  networks: {
    localhost: {
      url: process.env.CHAIN_RPC || 'http://127.0.0.1:8545'
    }
  }
};
