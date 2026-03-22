import React from 'react';
import { ProductStatus, STATUS_LABELS, STATUS_COLORS } from '../types';
import styles from './StatusBadge.module.css';

interface Props {
  status: ProductStatus;
}

export const StatusBadge: React.FC<Props> = ({ status }) => {
  const color = STATUS_COLORS[status];
  const label = STATUS_LABELS[status];

  return (
    <div
      className={styles.badge}
      style={{
        backgroundColor: `${color}26`, // 15% opacity hex
        color: color,
        borderColor: `${color}40`, // 25% opacity for border
      }}
    >
      {label}
    </div>
  );
};
