import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loggedInUser = localStorage.getItem('quizlive_user');
    if (loggedInUser) {
      setUser(loggedInUser);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('quizlive_user');
    setUser(null);
  };

  return (
    <div className="home-wrapper">
      <div className="home-bg-glow" />

      <div className="home-content fade-in">
        {user && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 999, padding: '6px 16px', marginBottom: 20 }}>
            <span style={{ fontSize: 13, color: 'var(--text2)' }}>Logged in as <strong>{user}</strong></span>
            <span style={{ color: 'var(--border)' }}>|</span>
            <button onClick={handleLogout} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', padding: 0, fontSize: 13, textDecoration: 'underline', cursor: 'pointer' }}>Log Out</button>
          </div>
        )}

        <div className="tag home-tag">
          Real-time Quiz Engine
        </div>

        <h1 className="home-title">
          Quiz<span className="home-title-accent">Live</span>
        </h1>

        <p className="home-subtitle">
          A plug-and-play quiz engine for Commudle. Create, host, and run live quizzes with real-time leaderboards.
        </p>

        <div className="home-actions">
          {user ? (
            <>
              <button className="btn-primary home-btn" onClick={() => navigate('/dashboard')}>
                My Quizzes
              </button>
              <button className="btn-success home-btn" onClick={() => navigate('/create')}>
                Create Quiz
              </button>
            </>
          ) : (
            <button className="btn-primary home-btn" onClick={() => navigate('/dashboard')}>
              Create a Quiz
            </button>
          )}
          <button className="btn-secondary home-btn" style={user ? { background: 'var(--bg3)' } : { background: 'var(--success)', color: '#0a0a0f' }} onClick={() => navigate('/join')}>
            Join a Session
          </button>
          {/* <button className="btn-secondary home-btn" onClick={() => navigate('/student-history')}>
            My Quiz History
          </button> */}
        </div>

        <div className="home-features">
          {[['MCQ + Subjective', 'Multiple question types'], ['Real-time', 'WebSocket powered'], ['Leaderboard', 'Live scoring']].map(([title, sub]) => (
            <div key={title} className="home-feature-item">
              <div className="home-feature-title">{title}</div>
              <div className="home-feature-sub">{sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}