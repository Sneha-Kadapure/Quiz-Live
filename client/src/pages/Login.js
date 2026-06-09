import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      return setError('Please fill in all fields');
    }
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Save user session
      localStorage.setItem('quizlive_user', data.username);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }} className="fade-in">
        <button className="btn-secondary" style={{ marginBottom: 32, padding: '8px 18px', fontSize: 14 }} onClick={() => navigate('/')}>← Back</button>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div className="tag" style={{ background: 'rgba(124,110,247,0.15)', color: 'var(--accent)', marginBottom: 16 }}>Host Access</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{isRegister ? 'Create Account' : 'Welcome Back'}</h1>
          <p style={{ color: 'var(--text2)', fontSize: 15 }}>{isRegister ? 'Sign up to create and host live quizzes' : 'Log in to manage your active quizzes'}</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text2)', fontWeight: 500, display: 'block', marginBottom: 8 }}>USERNAME</label>
              <input 
                value={username} 
                onChange={e => setUsername(e.target.value)} 
                placeholder="Enter username" 
                autoFocus
              />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text2)', fontWeight: 500, display: 'block', marginBottom: 8 }}>PASSWORD</label>
              <input 
                type="password"
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                placeholder="Enter password" 
              />
            </div>

            {error && <p style={{ color: 'var(--danger)', fontSize: 14, margin: '4px 0 0 0' }}>{error}</p>}

            <button type="submit" className="btn-primary" disabled={loading} style={{ padding: '14px', fontSize: 16, marginTop: 8, borderRadius: 12 }}>
              {loading ? 'Processing...' : isRegister ? 'Register & Log In →' : 'Log In →'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
            <span style={{ fontSize: 14, color: 'var(--text2)' }}>
              {isRegister ? 'Already have an account? ' : "New to QuizLive? "}
            </span>
            <button 
              className="btn-secondary" 
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }}
              style={{ background: 'transparent', border: 'none', color: 'var(--accent)', padding: '0 4px', fontSize: 14, fontWeight: 600 }}
            >
              {isRegister ? 'Log In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
