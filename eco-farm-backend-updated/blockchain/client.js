const fs = require('fs');
const path = require('path');
const ethers = require('ethers');

const ABI_PATH = path.join(__dirname, './abi/productRegistry.json');
let abi = null;
try { abi = JSON.parse(fs.readFileSync(ABI_PATH)); } catch (e) { /* ignore */ }

function getProvider() {
  const rpc = process.env.CHAIN_RPC || 'http://127.0.0.1:8545';
  return new ethers.providers.JsonRpcProvider(rpc);
}

function getSigner(provider) {
  const pk = process.env.PRIVATE_KEY;
  if (!pk) return null;
  return new ethers.Wallet(pk, provider);
}

function getContract(signerOrProvider) {
  const address = process.env.CONTRACT_ADDRESS;
  if (!address || !abi) return null;
  return new ethers.Contract(address, abi, signerOrProvider);
}

async function getSignerAddress() {
  const provider = getProvider();
  const signer = getSigner(provider);
  if (!signer) return null;
  return signer.address; // ethers v5 Wallet has .address property
}

async function registerProductOnChain(productId, farmerAddress, metadata) {
  const provider = getProvider();
  const signer = getSigner(provider);
  const contract = getContract(signer || provider);
  if (!contract) {
    console.warn('No contract configured (CONTRACT_ADDRESS missing or ABI not found).');
    return null;
  }
  const tx = await contract.registerProduct(productId, farmerAddress, metadata);
  const receipt = await tx.wait();
  return { txHash: receipt.transactionHash, receipt };
}

async function addProductEventOnChain(productId, eventType, details, price) {
  const provider = getProvider();
  const signer = getSigner(provider);
  const contract = getContract(signer || provider);
  if (!contract) return null;
  const tx = await contract.addProductEvent(productId, eventType, details, price || 0);
  const receipt = await tx.wait();
  return { txHash: receipt.transactionHash, receipt };
}

async function getProductEventsOnChain(productId) {
  const provider = getProvider();
  const contract = getContract(provider);
  if (!contract) return []; // Return empty if no contract

  // As events are not stored in contract state, use provider to query logs
  // Build the filter for ProductEvent keyed by productId
  const eventAbi = abi.find(a => a.name === 'ProductEvent' && a.type === 'event');
  if (!eventAbi) return [];
  const topic = ethers.utils.id('ProductEvent(uint256,address,string,string,uint256,uint256)');
  // topic0 is event signature; topic1 is indexed productId (uint256 encoded to 32 bytes)
  const topic1 = ethers.utils.hexZeroPad(ethers.utils.hexlify(ethers.BigNumber.from(productId)), 32);
  const filter = {
    address: process.env.CONTRACT_ADDRESS,
    topics: [topic, topic1],
  };
  const logs = await provider.getLogs(filter);
  // decode logs
  const iface = new ethers.utils.Interface(abi);
  return logs.map(l => iface.parseLog(l));
}

module.exports = { registerProductOnChain, addProductEventOnChain, getProductEventsOnChain, getSignerAddress };
