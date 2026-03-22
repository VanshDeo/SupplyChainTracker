import React, { useState } from 'react';
import { TxState } from '../types';
import { TxStatus as TxStatusComponent } from './TxStatus';
import styles from './RegisterProductForm.module.css';

interface Props {
  onSubmit: (id: string, name: string) => Promise<void>;
  txState: TxState;
}

export const RegisterProductForm: React.FC<Props> = ({ onSubmit, txState }) => {
  const [id, setId] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (id && name) {
      await onSubmit(id.trim().toUpperCase(), name.trim());
      if (txState.status === 'success') {
        setId('');
        setName('');
      }
    }
  };

  const isPending = txState.status !== 'idle' && txState.status !== 'success' && txState.status !== 'failed';

  return (
    <div className={styles.container}>
      <h3>📦 Register New Product</h3>
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.field}>
          <label>Product ID (max 32 chars, A-Z, 0-9, -)</label>
          <input
            type="text"
            value={id}
            onChange={(e) => setId(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
            placeholder="PROD-001"
            className={styles.input}
            maxLength={32}
            disabled={isPending}
            required
          />
          <div className={styles.counter}>{id.length} / 32</div>
        </div>

        <div className={styles.field}>
          <label>Product Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Blue Wireless Headphones"
            className={styles.input}
            disabled={isPending}
            required
          />
        </div>

        <button
          type="submit"
          className={styles.button}
          disabled={isPending || !id || !name}
        >
          {isPending ? 'Registering...' : 'Register Product'}
        </button>
      </form>

      <div className={styles.txStatus}>
        <TxStatusComponent txState={txState} />
      </div>
    </div>
  );
};
