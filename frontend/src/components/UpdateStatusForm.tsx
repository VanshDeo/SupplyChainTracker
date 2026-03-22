import React, { useState } from 'react';
import { ProductStatus, TxState, STATUS_ORDER, STATUS_LABELS } from '../types';
import { TxStatus as TxStatusComponent } from './TxStatus';
import styles from './UpdateStatusForm.module.css';

interface Props {
  productId: string;
  currentStatus: ProductStatus;
  onSubmit: (status: ProductStatus, note: string) => Promise<void>;
  txState: TxState;
}

export const UpdateStatusForm: React.FC<Props> = ({
  productId,
  currentStatus,
  onSubmit,
  txState,
}) => {
  const [newStatus, setNewStatus] = useState<ProductStatus | ''>('');
  const [note, setNote] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStatus && note.length <= 128) {
      await onSubmit(newStatus as ProductStatus, note);
      if (txState.status === 'success') {
        setNewStatus('');
        setNote('');
      }
    }
  };

  const isPending = txState.status !== 'idle' && txState.status !== 'success' && txState.status !== 'failed';

  return (
    <div className={styles.container}>
      <h3>🔄 Update Status</h3>
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.field}>
          <label>New Status</label>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as ProductStatus)}
            className={styles.select}
            disabled={isPending}
            required
          >
            <option value="" disabled>Select status...</option>
            {STATUS_ORDER.filter(s => s !== currentStatus).map(s => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
            <option value="Returned">{STATUS_LABELS['Returned']}</option>
            <option value="Disputed">{STATUS_LABELS['Disputed']}</option>
          </select>
        </div>

        <div className={styles.field}>
          <label>Note (optional)</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Package arrived at Mumbai hub"
            className={styles.textarea}
            disabled={isPending}
            maxLength={128}
          />
          <div className={`${styles.counter} ${note.length > 120 ? styles.warning : ''}`}>
            {note.length} / 128
          </div>
        </div>

        <button
          type="submit"
          className={styles.button}
          disabled={isPending || !newStatus}
        >
          {isPending ? 'Updating...' : 'Update Status'}
        </button>
      </form>

      <div className={styles.txStatus}>
        <TxStatusComponent txState={txState} />
      </div>
    </div>
  );
};
