import React, { useState } from 'react';
import { TxState } from '../types';
import { TxStatus as TxStatusComponent } from './TxStatus';
import styles from './AuthorizerPanel.module.css';

interface Props {
  productId: string;
  onGrant: (updater: string) => Promise<void>;
  onRevoke: (updater: string) => Promise<void>;
  txState: TxState;
}

export const AuthorizerPanel: React.FC<Props> = ({
  productId,
  onGrant,
  onRevoke,
  txState,
}) => {
  const [address, setAddress] = useState('');

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (address.length === 56 && address.startsWith('G')) {
      await onGrant(address);
      if (txState.status === 'success') {
        setAddress('');
      }
    }
  };

  const isPending = txState.status !== 'idle' && txState.status !== 'success' && txState.status !== 'failed';

  return (
    <div className={styles.container}>
      <h3>🔐 Authorized Updaters</h3>
      <p className={styles.description}>
        Grant other Stellar addresses permission to update the status of this product.
      </p>

      <form onSubmit={handleGrant} className={styles.grantForm}>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Stellar Public Key (G...)"
          className={styles.input}
          disabled={isPending}
          maxLength={56}
          required
        />
        <button
          type="submit"
          className={styles.button}
          disabled={isPending || address.length !== 56}
        >
          {isPending ? 'Granting...' : 'Grant'}
        </button>
      </form>

      <div className={styles.txStatus}>
        <TxStatusComponent txState={txState} />
      </div>
    </div>
  );
};
