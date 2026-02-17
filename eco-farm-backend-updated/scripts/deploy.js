// Run with: npx hardhat run scripts/deploy.js --network localhost
async function main() {
  const ProductRegistry = await ethers.getContractFactory('ProductRegistry');
  const registry = await ProductRegistry.deploy();
  await registry.deployed();
  console.log('ProductRegistry deployed to:', registry.address);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
