import React from 'react';
import { TxState, TxStatus as TxStatusType } from '../types';
import styles from './TxStatus.module.css';

interface Props {
  txState: TxState;
}

const STAGES: Record<TxStatusType, { label: string; order: number }> = {
  idle: { label: '', order: 0 },
  building: { label: '🏗️ Building transaction...', order: 1 },
  awaiting_signature: { label: '🖋️ Awaiting signature...', order: 2 },
  submitting: { label: '🚀 Submitting to network...', order: 3 },
  polling: { label: '⏳ Processing on ledger...', order: 4 },
  success: { label: '✅ Transaction confirmed', order: 5 },
  failed: { label: '❌ Transaction failed', order: 5 },
};

export const TxStatus: React.FC<Props> = ({ txState }) => {
  if (txState.status === 'idle') return null;

  const stage = STAGES[txState.status];
  const progress = (stage.order / 5) * 100;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.label}>{stage.label}</span>
        {txState.txHash && (
          <a
            href={`https://stellar.expert/explorer/testnet/tx/${txState.txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.link}
          >
            View on Explorer
          </a>
        )}
      </div>

      <div className={styles.bar}>
        <div
          className={`${styles.fill} ${txState.status === 'failed' ? styles.failed : ''} ${txState.status === 'success' ? styles.success : ''}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {txState.error && <p className={styles.error}>{txState.error}</p>}
    </div>
  );
};
