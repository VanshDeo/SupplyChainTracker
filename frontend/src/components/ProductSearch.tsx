import React, { useState } from 'react';
import styles from './ProductSearch.module.css';

interface Props {
  onSearch: (id: string) => void;
  loading: boolean;
  error: string | null;
}

export const ProductSearch: React.FC<Props> = ({ onSearch, loading, error }) => {
  const [id, setId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (id.trim()) {
      onSearch(id.trim().toUpperCase());
    }
  };

  return (
    <div className={styles.container}>
      <h2>🔍 Track Your Shipment</h2>
      <form onSubmit={handleSubmit} className={styles.form}>
        <input
          type="text"
          placeholder="Enter Product ID (e.g. PROD-001)"
          value={id}
          onChange={(e) => setId(e.target.value)}
          className={styles.input}
          disabled={loading}
        />
        <button type="submit" className={styles.button} disabled={loading || !id.trim()}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>
      {error && <p className={styles.error}>❌ {error}</p>}
    </div>
  );
};
