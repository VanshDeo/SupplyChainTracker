import { useState, useCallback } from 'react';
import { Product, ProductStatus, TxState, StatusUpdate } from '../types';
import * as contract from '../contract';

export function useProduct(signerPublicKey: string | null) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txState, setTxState] = useState<TxState>({
    status: 'idle',
    txHash: null,
    error: null,
  });

  const updateTx = (update: Partial<TxState>) => {
    setTxState((prev) => ({ ...prev, ...update }));
  };

  const searchProduct = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await contract.getProduct(id);
      setProduct(result);
    } catch (e: any) {
      setError(e.message || 'Product not found');
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (product) {
      await searchProduct(product.id);
    }
  }, [product, searchProduct]);

  const registerProduct = async (id: string, name: string) => {
    if (!signerPublicKey) throw new Error('Wallet not connected');
    updateTx({ status: 'idle', error: null, txHash: null });
    try {
      const hash = await contract.registerProduct({
        id,
        name,
        signerPublicKey,
        onStatus: (status) => updateTx({ status }),
      });
      updateTx({ txHash: hash });
      await searchProduct(id);
    } catch (e: any) {
      updateTx({ status: 'failed', error: e.message });
    }
  };

  const updateStatus = async (productId: string, newStatus: ProductStatus, note: string) => {
    if (!signerPublicKey) throw new Error('Wallet not connected');
    updateTx({ status: 'idle', error: null, txHash: null });
    try {
      const hash = await contract.updateStatus({
        productId,
        newStatus,
        note,
        signerPublicKey,
        onStatus: (status) => updateTx({ status }),
      });
      updateTx({ txHash: hash });
      await refresh();
    } catch (e: any) {
      updateTx({ status: 'failed', error: e.message });
    }
  };

  const grantAuth = async (productId: string, updater: string) => {
    if (!signerPublicKey) throw new Error('Wallet not connected');
    updateTx({ status: 'idle', error: null, txHash: null });
    try {
      const hash = await contract.grantAuthorization({
        productId,
        updater,
        signerPublicKey,
        onStatus: (status) => updateTx({ status }),
      });
      updateTx({ txHash: hash });
    } catch (e: any) {
      updateTx({ status: 'failed', error: e.message });
    }
  };

  const revokeAuth = async (productId: string, updater: string) => {
    if (!signerPublicKey) throw new Error('Wallet not connected');
    updateTx({ status: 'idle', error: null, txHash: null });
    try {
      const hash = await contract.revokeAuthorization({
        productId,
        updater,
        signerPublicKey,
        onStatus: (status) => updateTx({ status }),
      });
      updateTx({ txHash: hash });
    } catch (e: any) {
      updateTx({ status: 'failed', error: e.message });
    }
  };

  return {
    product,
    loading,
    error,
    txState,
    searchProduct,
    registerProduct,
    updateStatus,
    grantAuth,
    revokeAuth,
    refresh,
  };
}
