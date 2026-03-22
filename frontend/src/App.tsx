import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { TrackPage } from './pages/TrackPage';
import { ManagePage } from './pages/ManagePage';
import { NotFound } from './pages/NotFound';
import { ConnectWallet } from './components/ConnectWallet';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <header className="navbar">
          <div className="nav-container">
            <div className="brand">
              <span className="logo">🚀</span>
              <span className="name">Stellar Supply</span>
            </div>
            
            <nav className="links">
              <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>Track</NavLink>
              <NavLink to="/manage" className={({ isActive }) => isActive ? 'active' : ''}>Manage</NavLink>
            </nav>

            <ConnectWallet />
          </div>
        </header>

        <main className="content">
          <Routes>
            <Route path="/" element={<TrackPage />} />
            <Route path="/manage" element={<ManagePage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <footer className="footer">
          <p>Built with Soroban on Stellar Testnet</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
