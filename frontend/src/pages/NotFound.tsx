import React from 'react';
import { Link } from 'react-router-dom';

export const NotFound: React.FC = () => {
  return (
    <div style={{ textAlign: 'center', padding: '100px 20px' }}>
      <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>404</h1>
      <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '30px' }}>
        Oops! The page you're looking for doesn't exist.
      </p>
      <Link 
        to="/" 
        style={{ 
          color: '#6366f1', 
          textDecoration: 'none',
          fontWeight: 'bold'
        }}
      >
        ← Back to Tracking
      </Link>
    </div>
  );
};
