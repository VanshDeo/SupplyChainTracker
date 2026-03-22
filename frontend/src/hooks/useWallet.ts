import { useState, useEffect, useCallback } from 'react';
import freighter from '@stellar/freighter-api';
const {
  setAllowed,
  getPublicKey,
  getNetworkDetails,
  isConnected: freighterIsConnected,
} = freighter;

const NETWORK_PASSPHRASE = (import.meta as any).env.VITE_NETWORK_PASSPHRASE;

export function useWallet() {
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(true);

  const checkConnection = useCallback(async () => {
    const connected = await freighterIsConnected();
    if (connected) {
      try {
        const key = await getPublicKey();
        const network = await getNetworkDetails();
        setPublicKey(key);
        setIsConnected(true);
        setIsCorrectNetwork(network.networkPassphrase === NETWORK_PASSPHRASE);
      } catch (e) {
        setIsConnected(false);
      }
    }
  }, []);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  const connect = async () => {
    try {
      const allowed = await setAllowed();
      if (!allowed) throw new Error('Permission denied');
      
      const key = await getPublicKey();
      const network = await getNetworkDetails();
      setPublicKey(key);
      setIsConnected(true);
      setIsCorrectNetwork(network.networkPassphrase === NETWORK_PASSPHRASE);
    } catch (e) {
      console.error('Wallet connection failed', e);
      throw e;
    }
  };

  const disconnect = () => {
    setPublicKey(null);
    setIsConnected(false);
  };

  return {
    publicKey,
    isConnected,
    isCorrectNetwork,
    connect,
    disconnect,
  };
}
