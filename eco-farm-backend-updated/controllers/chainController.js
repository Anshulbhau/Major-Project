const { getProductEventsOnChain } = require('../blockchain/client');
const ethers = require('ethers');

exports.recentEvents = async (req, res) => {
  try {
    // For now, we require CHAIN_RPC & CONTRACT_ADDRESS
    if (!process.env.CHAIN_RPC || !process.env.CONTRACT_ADDRESS) return res.status(400).json({ error: 'Chain not configured' });
    const provider = new ethers.providers.JsonRpcProvider(process.env.CHAIN_RPC);
    const abi = require('../blockchain/abi/productRegistry.json');
    const iface = new ethers.utils.Interface(abi);
    const contractAddress = process.env.CONTRACT_ADDRESS;
    // Fetch logs for ProductEvent only in recent block range
    const latest = await provider.getBlockNumber();
    const fromBlock = Math.max(0, latest - 10000); // roughly last 10k blocks
    const eventAbi = abi.find(a => a.name === 'ProductEvent' && a.type === 'event');
    if (!eventAbi) return res.json({ events: [] });
    const topic0 = ethers.utils.id('ProductEvent(uint256,address,string,string,uint256,uint256)');
    const logs = await provider.getLogs({ address: contractAddress, topics: [topic0], fromBlock, toBlock: latest });
    const parsed = logs.map(l => iface.parseLog(l));
    res.json({ events: parsed });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || err });
  }
};
