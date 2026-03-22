import React, { useEffect, useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useProduct } from '../hooks/useProduct';
import { RegisterProductForm } from '../components/RegisterProductForm';
import { AuthorizerPanel } from '../components/AuthorizerPanel';
import { StatusBadge } from '../components/StatusBadge';
import { getAllProducts } from '../contract';
import { Product } from '../types';
import styles from './ManagePage.module.css';

export const ManagePage: React.FC = () => {
  const { publicKey, isConnected } = useWallet();
  const { registerProduct, grantAuth, revokeAuth, txState } = useProduct(publicKey);
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (publicKey) {
      loadMyProducts();
    }
  }, [publicKey]);

  const loadMyProducts = async () => {
    setLoading(true);
    try {
      const all = await getAllProducts();
      setMyProducts(all.filter(p => p.owner === publicKey));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className={styles.unauthorized}>
        <h2>🔐 Wallet Required</h2>
        <p>Please connect your Freighter wallet to manage your products.</p>
      </div>
    );
  }

  const selectedProduct = myProducts.find(p => p.id === selectedProductId);

  return (
    <div className={styles.container}>
      <header className={styles.pageHeader}>
        <h1>⚙️ Manage Products</h1>
        <button 
          className={styles.toggleBtn} 
          onClick={() => setShowRegister(!showRegister)}
        >
          {showRegister ? 'Close' : '+ Register New Product'}
        </button>
      </header>

      {showRegister && (
        <div className={styles.registerOverlay}>
          <RegisterProductForm 
            onSubmit={async (id, name) => {
              await registerProduct(id, name);
              await loadMyProducts();
              setShowRegister(false);
            }} 
            txState={txState} 
          />
        </div>
      )}

      <div className={styles.grid}>
        <div className={styles.list}>
          <h3>Your Products</h3>
          {loading ? (
            <p>Loading...</p>
          ) : myProducts.length === 0 ? (
            <p className={styles.empty}>You haven't registered any products yet.</p>
          ) : (
            <div className={styles.items}>
              {myProducts.map(p => (
                <div 
                  key={p.id} 
                  className={`${styles.item} ${selectedProductId === p.id ? styles.selected : ''}`}
                  onClick={() => setSelectedProductId(p.id)}
                >
                  <div className={styles.itemInfo}>
                    <span className={styles.itemId}>{p.id}</span>
                    <span className={styles.itemName}>{p.name}</span>
                  </div>
                  <StatusBadge status={p.currentStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.detail}>
          {selectedProduct ? (
            <div className={styles.detailContent}>
              <div className={styles.detailHeader}>
                <h2>{selectedProduct.name}</h2>
                <p className={styles.detailId}>{selectedProduct.id}</p>
              </div>

              <div className={styles.panel}>
                <AuthorizerPanel 
                  productId={selectedProduct.id}
                  onGrant={(updater) => grantAuth(selectedProduct.id, updater)}
                  onRevoke={(updater) => revokeAuth(selectedProduct.id, updater)}
                  txState={txState}
                />
              </div>
            </div>
          ) : (
            <div className={styles.noSelection}>
              <p>Select a product to manage its authorizations.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
