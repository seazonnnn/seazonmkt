'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import AuthModal from './AuthModal';

const DISCORD_LINK = 'https://discord.gg/z3feKTKbdT';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  return (
    <>
      <header className="header">
        <div className="header-left">
          <Link href="/" className="logo">
            <div className="logo-icon">
              <img src="/logo.jpg" alt="Seazon Studio" />
            </div>
            <span className="logo-text">Seazon Studio</span>
          </Link>
          
          <nav className="nav-links">
            <Link href="/" className="nav-link">Home</Link>
            <Link href="/plugins" className="nav-link">Plugins</Link>
            <Link href="/mods" className="nav-link">Mods</Link>
            <Link href="/texturepacks" className="nav-link">Texture Packs</Link>
            <a href={DISCORD_LINK} target="_blank" rel="noopener noreferrer" className="nav-link nav-link-discord">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: 4 }}>
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.373-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
              </svg>
              Discord
            </a>
            {isAdmin && (
              <Link href="/admin" className="nav-link admin-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: 6 }}>
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>
                </svg>
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="header-right">
          {user ? (
            <>
              <div className="user-info">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--accent-light)">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
                <span className="user-name">{user.username}</span>
              </div>
              <button onClick={logout} className="btn btn-secondary btn-small">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
                </svg>
              </button>
            </>
          ) : (
            <>
              <button onClick={() => { setAuthMode('login'); setShowAuth(true); }} className="btn btn-secondary">
                Sign in
              </button>
              <button onClick={() => { setAuthMode('register'); setShowAuth(true); }} className="btn btn-primary">
                Sign up
              </button>
            </>
          )}
        </div>
      </header>

      {showAuth && (
        <AuthModal 
          mode={authMode} 
          onClose={() => setShowAuth(false)} 
          onSwitch={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
        />
      )}
    </>
  );
}
