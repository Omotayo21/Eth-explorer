import { Alchemy, Network } from 'alchemy-sdk';
import { useEffect, useState } from 'react';

import './App.css';

// Refer to the README doc for more information about using API
// keys in client-side code. You should never do this in production
// level code.
const settings = {
  apiKey: process.env.REACT_APP_ALCHEMY_API_KEY,
  network: Network.ETH_MAINNET,
};


// In this week's lessons we used ethers.js. Here we are using the
// Alchemy SDK is an umbrella library with several different packages.
//
// You can read more about the packages here:
//   https://docs.alchemy.com/reference/alchemy-sdk-api-surface-overview#api-surface
const alchemy = new Alchemy(settings);

function App() {
  const [blockNumber, setBlockNumber] = useState();
  const [block, setBlock] = useState();
  const [userQuery, setUserQuery] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [balance, setBalance] = useState(null);
  const [searchAccount, setSearchAccount] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Omotayo Explorer";
    async function getBlockData() {
      try {
        const latestBlockNumber = await alchemy.core.getBlockNumber();
        setBlockNumber(latestBlockNumber);
        const blockData = await alchemy.core.getBlockWithTransactions(latestBlockNumber);
        setBlock(blockData);
      } catch (err) {
        setError("Could not fetch the latest block data.");
      }
    }
    getBlockData();
  }, []);

  const handleSearch = async () => {
    setError("");
    try {
      const query = isNaN(userQuery) ? userQuery : parseInt(userQuery);
      const data = await alchemy.core.getBlockWithTransactions(query);
      if (data) {
        setBlock(data);
      } else {
        setError("No block found for that query.");
      }
    } catch (err) {
      setError("Invalid search query. Please enter a valid block number or hash.");
    }
  };

  const getReceipt = async (txHash) => {
    setError("");
    try {
      const txReceipt = await alchemy.core.getTransactionReceipt(txHash);
      setReceipt(txReceipt);
    } catch (err) {
      setError("Could not fetch transaction receipt.");
    }
  };

  const getAccountBalance = async (address) => {
    setError("");
    if (!address.startsWith("0x") || address.length !== 42) {
      setError("Invalid address format. Addresses must start with 0x and be 42 characters long.");
      return;
    }
    try {
      const balanceInWei = await alchemy.core.getBalance(address);
      setBalance((balanceInWei / 10**18).toFixed(4));
    } catch (err) {
      setError("Failed to fetch balance. Ensure the address is correct.");
    }
  };

  return (
    <div className="App">
      <header>
        <h1>Omotayo Explorer</h1>
        <p className="subtitle">Real-time Ethereum Mainnet Analytics</p>
      </header>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError("")} className="close-error">x</button>
        </div>
      )}

      <section className="search-section">
        <div className="search-container">
          <input 
            placeholder="Search Block Number or Hash..." 
            onChange={(e) => setUserQuery(e.target.value)} 
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button onClick={handleSearch}>Explore</button>
        </div>

        <div className="search-container">
          <input 
            placeholder="Verify Wallet Address (0x...)" 
            onChange={(e) => setSearchAccount(e.target.value)} 
            onKeyPress={(e) => e.key === 'Enter' && getAccountBalance(searchAccount)}
          />
          <button onClick={() => getAccountBalance(searchAccount)}>Check</button>
        </div>
      </section>

      <main className="dashboard-grid">
        <section className="col-left">
          <div className="card">
            <h3>Block Intelligence</h3>
            <div className="detail-row">
              <span className="label">Block Height</span>
              <span className="value">#{blockNumber}</span>
            </div>
            <div className="detail-row">
              <span className="label">Current Hash</span>
              <span className="value">{block?.hash}</span>
            </div>
            <div className="detail-row">
              <span className="label">Timestamp</span>
              <span className="value">{block ? new Date(block.timestamp * 1000).toLocaleTimeString() : "..."}</span>
            </div>
            <div className="detail-row">
              <span className="label">Transactions</span>
              <span className="value">{block?.transactions.length} items</span>
            </div>
          </div>

          {balance && (
            <div className="card" style={{marginTop: '20px', borderLeft: '4px solid var(--success)'}}>
              <h3>Wallet Profile</h3>
              <div className="detail-row">
                <span className="label">Address</span>
                <span className="value" style={{fontSize: '0.8rem'}}>{searchAccount}</span>
              </div>
              <div className="detail-row">
                <span className="label">Balance</span>
                <span className="value" style={{color: 'var(--success)', fontWeight: 'bold'}}>{balance} ETH</span>
              </div>
            </div>
          )}
        </section>

        <section className="col-right">
          <div className="card">
            <h3>Live Activity</h3>
            <div className="tx-list">
              {block?.transactions.slice(0, 8).map((tx) => (
                <div key={tx.hash} className="tx-item" onClick={() => getReceipt(tx.hash)}>
                  <div className="tx-header">
                    <span className="tx-hash">{tx.hash.substring(0, 16)}...</span>
                    <span className="tx-value">{(tx.value / 10**18).toFixed(4)} ETH</span>
                  </div>
                  <div className="tx-addresses">
                    <span>From: {tx.from}</span>
                    <span>To: {tx.to ? tx.to : "Contract Creation"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {receipt && (
        <div className="receipt-overlay" onClick={() => setReceipt(null)}>
          <div className="receipt-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Transaction Receipt</h3>
            <div className="detail-row">
              <span className="label">Status</span>
              <span className={`status-badge ${receipt.status === 1 ? 'status-success' : 'status-failed'}`}>
                {receipt.status === 1 ? "SUCCESS" : "FAILED"}
              </span>
            </div>
            <div className="detail-row">
              <span className="label">Gas Used</span>
              <span className="value">{receipt.gasUsed.toString()}</span>
            </div>
            <div className="detail-row">
              <span className="label">Gas Fee (ETH)</span>
              <span className="value" style={{color: 'var(--accent)'}}>
                {((receipt.gasUsed * receipt.effectiveGasPrice) / 10**18).toFixed(10)}
              </span>
            </div>
            <div className="detail-row">
              <span className="label">Block Confirms</span>
              <span className="value">{receipt.confirmations}</span>
            </div>
            <button 
              onClick={() => setReceipt(null)} 
              style={{width: '100%', marginTop: '20px', background: 'transparent', border: '1px solid var(--text-muted)'}}
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}



export default App;
