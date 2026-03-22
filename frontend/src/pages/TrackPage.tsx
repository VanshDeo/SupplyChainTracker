import React, { useState } from 'react';
import { ProductSearch } from '../components/ProductSearch';
import { StatusTimeline } from '../components/StatusTimeline';
import { StatusBadge } from '../components/StatusBadge';
import { UpdateStatusForm } from '../components/UpdateStatusForm';
import { useProduct } from '../hooks/useProduct';
import { useWallet } from '../hooks/useWallet';
import { Link } from 'react-router-dom';
import styles from './TrackPage.module.css';

export const TrackPage: React.FC = () => {
  const { publicKey } = useWallet();
  const { 
    product, 
    loading, 
    error, 
    searchProduct, 
    updateStatus, 
    txState 
  } = useProduct(publicKey);

  const isOwner = publicKey && product && publicKey === product.owner;
  const isAuthorized = publicKey && product && (isOwner || product.history.some(h => h.updatedBy === publicKey));
  // Note: contract provides is_authorized check, but for MVP we checking against history + owner

  return (
    <div className={styles.container}>
      <ProductSearch onSearch={searchProduct} loading={loading} error={error} />

      {product && (
        <div className={styles.result}>
          <div className={styles.header}>
            <div className={styles.titleGroup}>
              <h2 className={styles.productId}>{product.id}</h2>
              <h1 className={styles.name}>{product.name}</h1>
            </div>
            <StatusBadge status={product.currentStatus} />
          </div>

          <div className={styles.meta}>
            <p><strong>Owner:</strong> <span className={styles.address}>{product.owner}</span></p>
            <p><strong>Registered:</strong> {new Date(product.registeredAt * 1000).toLocaleDateString()}</p>
          </div>

          <div className={styles.section}>
            <h3>📋 Status Timeline</h3>
            <StatusTimeline history={product.history} />
          </div>

          {publicKey && (
            <div className={styles.actions}>
              <UpdateStatusForm 
                productId={product.id} 
                currentStatus={product.currentStatus}
                onSubmit={(status, note) => updateStatus(product.id, status, note)}
                txState={txState}
              />
              
              {isOwner && (
                <div className={styles.ownerLink}>
                  <Link to={`/manage?id=${product.id}`} className={styles.link}>
                    ⚙️ Manage Product Authorization
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!product && !loading && !error && (
        <div className={styles.welcome}>
          <div className={styles.icon}>📦</div>
          <h2>Welcome to Stellar Supply</h2>
          <p>Enter a Product ID above to view its immutable journey on the Stellar blockchain.</p>
        </div>
      )}
    </div>
  );
};
