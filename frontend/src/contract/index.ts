import {
  SorobanRpc,
  Networks,
  Contract,
  TransactionBuilder,
  Address,
  xdr,
  scValToNative,
  nativeToScVal,
  Account,
} from '@stellar/stellar-sdk';
import { signTransaction } from '@stellar/freighter-api';
import { Product, ProductStatus, StatusUpdate, TxStatus } from '../types';

const CONTRACT_ID = import.meta.env.VITE_CONTRACT_ID;
const NETWORK_PASSPHRASE = import.meta.env.VITE_NETWORK_PASSPHRASE;
const RPC_URL = import.meta.env.VITE_RPC_URL;

const server = new SorobanRpc.Server(RPC_URL);

export class ContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ContractError';
  }
}

async function sendTransaction(
  tx: any,
  signerPublicKey: string,
  onStatus: (s: TxStatus) => void
): Promise<string> {
  try {
    onStatus('building');
    const sim = await server.simulateTransaction(tx);
    if (SorobanRpc.Api.isSimulationError(sim)) {
      throw new ContractError(`Simulation failed: ${sim.error}`);
    }

    const preparedTx = SorobanRpc.assembleTransaction(tx, sim).build();
    
    onStatus('awaiting_signature');
    const signedXdr = await signTransaction(preparedTx.toXDR(), { networkPassphrase: NETWORK_PASSPHRASE });
    
    onStatus('submitting');
    const response = await server.sendTransaction(TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE));
    
    if (response.status !== 'PENDING') {
      throw new ContractError(`Transaction submission failed: ${response.status}`);
    }

    const txHash = response.hash;
    onStatus('polling');
    
    let status = 'PENDING';
    let iterations = 0;
    while (status === 'PENDING' && iterations < 15) {
      await new Promise((r) => setTimeout(r, 2000));
      const txResponse = await server.getTransaction(txHash);
      status = txResponse.status;
      if (status === 'SUCCESS') {
        onStatus('success');
        return txHash;
      } else if (status === 'FAILED') {
        throw new ContractError('Transaction failed on chain');
      }
      iterations++;
    }
    
    throw new ContractError('Transaction polling timed out');
  } catch (error: any) {
    onStatus('failed');
    throw error;
  }
}

export async function registerProduct(params: {
  id: string;
  name: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string> {
  const contract = new Contract(CONTRACT_ID);
  const source = await server.getAccount(params.signerPublicKey);
  
  const tx = new TransactionBuilder(source, { fee: '1000', networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(contract.call('register_product',
      new Address(params.signerPublicKey).toScVal(),
      xdr.ScVal.scvString(params.id),
      xdr.ScVal.scvString(params.name)
    ))
    .setTimeout(30)
    .build();

  return sendTransaction(tx, params.signerPublicKey, params.onStatus);
}

export async function updateStatus(params: {
  productId: string;
  newStatus: ProductStatus;
  note: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string> {
  const contract = new Contract(CONTRACT_ID);
  const source = await server.getAccount(params.signerPublicKey);
  
  const tx = new TransactionBuilder(source, { fee: '1000', networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(contract.call('update_status',
      new Address(params.signerPublicKey).toScVal(),
      xdr.ScVal.scvString(params.productId),
      xdr.ScVal.scvSymbol(params.newStatus),
      xdr.ScVal.scvString(params.note)
    ))
    .setTimeout(30)
    .build();

  return sendTransaction(tx, params.signerPublicKey, params.onStatus);
}

export async function grantAuthorization(params: {
  productId: string;
  updater: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string> {
  const contract = new Contract(CONTRACT_ID);
  const source = await server.getAccount(params.signerPublicKey);
  
  const tx = new TransactionBuilder(source, { fee: '1000', networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(contract.call('grant_authorization',
      new Address(params.signerPublicKey).toScVal(),
      xdr.ScVal.scvString(params.productId),
      new Address(params.updater).toScVal()
    ))
    .setTimeout(30)
    .build();

  return sendTransaction(tx, params.signerPublicKey, params.onStatus);
}

export async function revokeAuthorization(params: {
  productId: string;
  updater: string;
  signerPublicKey: string;
  onStatus: (s: TxStatus) => void;
}): Promise<string> {
  const contract = new Contract(CONTRACT_ID);
  const source = await server.getAccount(params.signerPublicKey);
  
  const tx = new TransactionBuilder(source, { fee: '1000', networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(contract.call('revoke_authorization',
      new Address(params.signerPublicKey).toScVal(),
      xdr.ScVal.scvString(params.productId),
      new Address(params.updater).toScVal()
    ))
    .setTimeout(30)
    .build();

  return sendTransaction(tx, params.signerPublicKey, params.onStatus);
}

export async function getProduct(productId: string): Promise<Product> {
  const contract = new Contract(CONTRACT_ID);
  const tx = new TransactionBuilder(
    new Account('GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF', '0'),
    { fee: '100', networkPassphrase: NETWORK_PASSPHRASE }
  )
    .addOperation(contract.call('get_product', xdr.ScVal.scvString(productId)))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (SorobanRpc.Api.isSimulationError(sim) || !sim.result) {
    throw new ContractError('Product not found or simulation error');
  }

  return scValToNative(sim.result.retval);
}

export async function getAllProducts(): Promise<Product[]> {
  const contract = new Contract(CONTRACT_ID);
  const tx = new TransactionBuilder(
    new Account('GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF', '0'),
    { fee: '100', networkPassphrase: NETWORK_PASSPHRASE }
  )
    .addOperation(contract.call('get_all_products'))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (SorobanRpc.Api.isSimulationError(sim) || !sim.result) {
    return [];
  }

  return scValToNative(sim.result.retval);
}

export async function isAuthorized(productId: string, address: string): Promise<boolean> {
  const contract = new Contract(CONTRACT_ID);
  const tx = new TransactionBuilder(
    new Account('GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF', '0'),
    { fee: '100', networkPassphrase: NETWORK_PASSPHRASE }
  )
    .addOperation(contract.call('is_authorized', xdr.ScVal.scvString(productId), new Address(address).toScVal()))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (SorobanRpc.Api.isSimulationError(sim) || !sim.result) {
    return false;
  }

  return scValToNative(sim.result.retval);
}

export async function getHistory(productId: string): Promise<StatusUpdate[]> {
  const contract = new Contract(CONTRACT_ID);
  const tx = new TransactionBuilder(
    new Account('GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF', '0'),
    { fee: '100', networkPassphrase: NETWORK_PASSPHRASE }
  )
    .addOperation(contract.call('get_history', xdr.ScVal.scvString(productId)))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (SorobanRpc.Api.isSimulationError(sim) || !sim.result) {
    return [];
  }

  return scValToNative(sim.result.retval);
}
