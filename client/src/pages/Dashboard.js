import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const user = localStorage.getItem('quizlive_user');
    if (!user) {
      navigate('/login');
      return;
    }
    setUsername(user);
    fetchQuizzes(user);
  }, [navigate]);

  const fetchQuizzes = async (user) => {
    try {
      const res = await fetch('/api/quizzes', {
        headers: { 'Authorization': `Bearer ${user}` }
      });
      if (!res.ok) throw new Error('Failed to load quizzes');
      const data = await res.json();
      setQuizzes(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;
    try {
      const res = await fetch(`/api/quizzes/${quizId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${username}` }
      });
      if (!res.ok) throw new Error('Failed to delete quiz');
      setQuizzes(qs => qs.filter(q => q.quizId !== quizId));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLaunch = async (quizId) => {
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quizId }),
      });
      if (!res.ok) throw new Error('Failed to launch live session');
      const session = await res.json();
      navigate(`/host/${session.code}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('quizlive_user');
    navigate('/');
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'var(--text2)', animation: 'pulse 1.5s infinite' }}>Loading dashboard...</p>
    </div>
  );

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 24px' }} className="fade-in">
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40, borderBottom: '1px solid var(--border)', paddingBottom: 24 }}>
        <div>
          <span style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Host Portal</span>
          <h1 style={{ fontSize: 32, fontWeight: 800 }}>Welcome, <span style={{ color: 'var(--text)' }}>{username}</span></h1>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-secondary" onClick={handleLogout} style={{ padding: '8px 16px', fontSize: 14 }}>Log Out</button>
          <button className="btn-primary" onClick={() => navigate('/create')} style={{ padding: '8px 20px', fontSize: 14 }}>+ Create Quiz</button>
        </div>
      </div>

      {error && <p style={{ color: 'var(--danger)', marginBottom: 20 }}>{error}</p>}

      {/* Quizzes List */}
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, fontFamily: 'Syne, sans-serif' }}>Your Saved Quizzes</h2>
        
        {quizzes.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>📝</div>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>No quizzes created yet</h3>
            <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 20 }}>Build your first custom quiz and launch it to your participants in seconds.</p>
            <button className="btn-primary" onClick={() => navigate('/create')}>Create a Quiz Now</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {quizzes.map(quiz => (
              <div key={quiz.quizId} className="card pop-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{quiz.title}</h3>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <span className="tag" style={{ background: 'var(--bg3)', color: 'var(--text2)', padding: '2px 10px', fontSize: 11 }}>
                      {quiz.questions.length} Question{quiz.questions.length !== 1 ? 's' : ''}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text3)' }}>
                      Created {new Date(quiz.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn-danger" onClick={() => handleDelete(quiz.quizId)} style={{ padding: '8px 14px', fontSize: 13, background: 'rgba(247,110,110,0.12)', color: 'var(--danger)' }}>
                    Delete
                  </button>
                  <button className="btn-success" onClick={() => handleLaunch(quiz.quizId)} style={{ padding: '8px 18px', fontSize: 13 }}>
                    Launch Session →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
