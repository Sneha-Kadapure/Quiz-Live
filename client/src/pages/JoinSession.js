import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function JoinSession() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
    if (!code.trim() || !name.trim()) return setError('Please enter both your name and session code');
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/sessions/${code.toUpperCase()}`);
      if (!res.ok) {
        setError('Session not found. Check the code and try again.');
        setLoading(false);
        return;
      }
      navigate(`/play/${code.toUpperCase()}?name=${encodeURIComponent(name.trim())}`);
    } catch {
      setError('Could not connect. Is the server running?');
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 420 }} className="fade-in">
        <button className="btn-secondary" style={{ marginBottom: 32, padding: '8px 18px', fontSize: 14 }} onClick={() => navigate('/')}>← Back</button>

        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div className="tag" style={{ background: 'rgba(110,247,196,0.15)', color: 'var(--success)', marginBottom: 16 }}>Join Session</div>
          <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Ready to play?</h1>
          <p style={{ color: 'var(--text2)' }}>Enter the code from your host to join</p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ fontSize: 13, color: 'var(--text2)', fontWeight: 500, display: 'block', marginBottom: 8 }}>YOUR NAME</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your display name" onKeyDown={e => e.key === 'Enter' && handleJoin()} />
          </div>
          <div>
            <label style={{ fontSize: 13, color: 'var(--text2)', fontWeight: 500, display: 'block', marginBottom: 8 }}>SESSION CODE</label>
            <input
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. ABC123"
              style={{ textAlign: 'center', fontSize: 28, letterSpacing: 8, fontFamily: 'Syne, sans-serif', fontWeight: 800 }}
              maxLength={6}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
            />
          </div>

          {error && <p style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</p>}

          <button className="btn-success" onClick={handleJoin} disabled={loading} style={{ padding: '14px', fontSize: 16, marginTop: 4, borderRadius: 12 }}>
            {loading ? 'Joining...' : 'Join Session →'}
          </button>
        </div>
      </div>
    </div>
  );
}
