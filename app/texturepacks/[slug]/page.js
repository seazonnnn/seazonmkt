'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import AuthModal from '../../components/AuthModal';

export default function TexturePackPage() {
  const { slug } = useParams();
  const { user, token } = useAuth();
  const [pack, setPack] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [showVersions, setShowVersions] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('register');

  useEffect(() => {
    fetch(`/api/plugins/${slug}`)
      .then(res => res.json())
      .then(data => { setPack(data.plugin); setLoading(false); })
      .catch(() => setLoading(false));
  }, [slug]);

  const handleDownload = async (versionId = null) => {
    if (!user) { setAuthMode('register'); setShowAuth(true); return; }
    setDownloading(true);
    try {
      const res = await fetch(`/api/plugins/${slug}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ version_id: versionId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setTimeout(() => { window.open(data.download_url, '_blank'); setDownloading(false); toast.success('Download started!'); }, 2000);
      const updated = await fetch(`/api/plugins/${slug}`).then(r => r.json());
      setPack(updated.plugin);
    } catch (error) { setDownloading(false); toast.error(error.message || 'Download failed'); }
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}><div className="spinner"></div></div>;
  if (!pack) return <div style={{ textAlign: 'center', padding: '80px 20px' }}><h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>Not found</h1><Link href="/texturepacks" style={{ color: 'var(--accent-light)' }}>← Back to texture packs</Link></div>;

  return (
    <div style={{ padding: '30px' }}>
      {downloading && <div className="download-overlay"><div className="download-spinner"></div><div className="download-text">Preparing Download...</div><div className="download-subtext">{pack.name}</div><div className="download-progress"><div className="download-progress-bar"></div></div></div>}
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Link href="/texturepacks" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-gray)', marginBottom: 24, fontSize: 14 }}>← Back</Link>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 24, border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ display: 'flex', gap: 20 }}>
                <img src={pack.images?.[0] || `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect fill="%2314141c" width="80" height="80" rx="12"/><text x="50%" y="55%" fill="%23a855f7" font-size="28" text-anchor="middle">◈</text></svg>`} alt={pack.name} style={{ width: 100, height: 100, borderRadius: 12, objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>{pack.name}</h1>
                  <p style={{ color: 'var(--text-gray)', marginBottom: 12 }}>{pack.short_description}</p>
                  <div style={{ display: 'flex', gap: 8 }}><span className={`tag ${pack.is_free ? 'tag-green' : 'tag-cyan'}`}>{pack.is_free ? 'Free' : `${pack.price}`}</span><span className="tag tag-blue">{pack.category}</span><span className="tag">v{pack.current_version}</span></div>
                </div>
              </div>
            </div>
            <div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 24, border: '1px solid rgba(255,255,255,0.06)' }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Description</h2>
              <div style={{ color: 'var(--text-gray)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{pack.description || 'No description.'}</div>
            </div>
            {pack.versions?.length > 0 && (
              <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                <button onClick={() => setShowVersions(!showVersions)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: 20, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>
                  <h2 style={{ fontSize: 16, fontWeight: 600 }}>Versions ({pack.versions.length})</h2>
                </button>
                {showVersions && <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>{pack.versions.map(v => (
                  <div key={v.id} style={{ padding: 20, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontWeight: 600 }}>v{v.version}</span>
                      <button onClick={() => handleDownload(v.id)} className="btn btn-secondary btn-small" disabled={downloading}>Download</button>
                    </div>
                    {v.changelog && <p style={{ color: 'var(--text-gray)', fontSize: 14 }}>{v.changelog}</p>}
                  </div>
                ))}</div>}
              </div>
            )}
          </div>
          <div><div style={{ background: 'var(--bg-card)', borderRadius: 12, padding: 24, border: '1px solid rgba(255,255,255,0.06)', position: 'sticky', top: 100 }}>
            {pack.is_free || pack.price === 0 ? (
              <button onClick={() => handleDownload()} disabled={downloading || !pack.versions?.length} className="btn btn-primary" style={{ width: '100%', marginBottom: 24, padding: '14px 20px' }}>{pack.versions?.length ? 'Download Latest' : 'No Downloads'}</button>
            ) : (
              <>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent-cyan)' }}>${pack.price}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-gray)' }}>Premium Texture Pack</div>
                </div>
                <a href="https://discord.gg/z3feKTKbdT" target="_blank" rel="noopener noreferrer" className="btn btn-discord" style={{ width: '100%', marginBottom: 12, padding: '14px 20px', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.373-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
                  Buy on Discord
                </a>
                <p style={{ fontSize: 12, color: 'var(--text-gray)', textAlign: 'center', marginBottom: 20 }}>Join Discord and create a ticket to purchase</p>
              </>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-gray)' }}>Downloads</span><span style={{ fontWeight: 600 }}>{pack.downloads || 0}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-gray)' }}>Views</span><span style={{ fontWeight: 600 }}>{pack.views || 0}</span></div>
            </div>
          </div></div>
        </div>
      </div>
      {showAuth && <AuthModal mode={authMode} onClose={() => setShowAuth(false)} onSwitch={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} message="Sign up to download this texture pack" />}
    </div>
  );
}
