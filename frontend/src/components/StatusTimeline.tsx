import React from 'react';
import { StatusUpdate, STATUS_LABELS, STATUS_COLORS } from '../types';
import styles from './StatusTimeline.module.css';

interface Props {
  history: StatusUpdate[];
}

export const StatusTimeline: React.FC<Props> = ({ history }) => {
  if (!history || history.length === 0) {
    return <div className={styles.empty}>No history available</div>;
  }

  const truncateKey = (key: string) => `${key.slice(0, 6)}...${key.slice(-4)}`;

  return (
    <div className={styles.timeline}>
      {history.map((update, index) => {
        const isLatest = index === history.length - 1;
        const color = STATUS_COLORS[update.status];

        return (
          <div key={index} className={styles.entry}>
            <div className={styles.indicator}>
              <div 
                className={`${styles.dot} ${isLatest ? styles.pulse : ''}`}
                style={{ backgroundColor: color }}
              />
              {index !== history.length - 1 && <div className={styles.line} />}
            </div>
            <div className={styles.content}>
              <div className={styles.header}>
                <span className={styles.status} style={{ color }}>
                  {STATUS_LABELS[update.status]}
                </span>
                <span className={styles.time}>
                  {new Date(update.timestamp * 1000).toLocaleString()}
                </span>
              </div>
              <div className={styles.actor} title={update.updatedBy}>
                Updated by: {truncateKey(update.updatedBy)}
              </div>
              {update.note && <div className={styles.note}>{update.note}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};
