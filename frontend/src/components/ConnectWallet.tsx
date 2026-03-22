import React from 'react';
import { useWallet } from '../hooks/useWallet';
import styles from './ConnectWallet.module.css';

export const ConnectWallet: React.FC = () => {
  const { publicKey, isConnected, isCorrectNetwork, connect, disconnect } = useWallet();

  const truncateKey = (key: string) => `${key.slice(0, 6)}...${key.slice(-4)}`;

  return (
    <div className={styles.container}>
      {!isConnected ? (
        <button className={styles.button} onClick={connect}>
          Connect Freighter
        </button>
      ) : (
        <div className={styles.connected}>
          <span className={styles.key}>{truncateKey(publicKey!)}</span>
          <button className={styles.disconnect} onClick={disconnect}>
            Disconnect
          </button>
        </div>
      )}
      {!isCorrectNetwork && (
        <div className={styles.warning}>
          ⚠️ Please switch to Stellar Testnet in Freighter
        </div>
      )}
    </div>
  );
};
