export type ProductStatus =
  | 'Created'
  | 'InTransit'
  | 'AtWarehouse'
  | 'OutForDelivery'
  | 'Delivered'
  | 'Returned'
  | 'Disputed';

export interface StatusUpdate {
  status: ProductStatus;
  updatedBy: string;           // Stellar public key
  timestamp: number;           // Unix seconds
  note: string;
}

export interface Product {
  id: string;
  name: string;
  owner: string;               // Stellar public key
  currentStatus: ProductStatus;
  history: StatusUpdate[];
  registeredAt: number;        // Unix seconds
}

export type TxStatus =
  | 'idle'
  | 'building'
  | 'awaiting_signature'
  | 'submitting'
  | 'polling'
  | 'success'
  | 'failed';

export interface TxState {
  status: TxStatus;
  txHash: string | null;
  error: string | null;
}

export const STATUS_ORDER: ProductStatus[] = [
  'Created',
  'InTransit',
  'AtWarehouse',
  'OutForDelivery',
  'Delivered',
];

export const STATUS_LABELS: Record<ProductStatus, string> = {
  Created:        '📦 Created',
  InTransit:      '🚢 In Transit',
  AtWarehouse:    '🏭 At Warehouse',
  OutForDelivery: '🚚 Out for Delivery',
  Delivered:      '✅ Delivered',
  Returned:       '↩️ Returned',
  Disputed:       '⚠️ Disputed',
};

export const STATUS_COLORS: Record<ProductStatus, string> = {
  Created:        '#6366f1',
  InTransit:      '#3b82f6',
  AtWarehouse:    '#f59e0b',
  OutForDelivery: '#8b5cf6',
  Delivered:      '#10b981',
  Returned:       '#f97316',
  Disputed:       '#ef4444',
};
