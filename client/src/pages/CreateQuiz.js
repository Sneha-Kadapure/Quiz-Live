import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const emptyQuestion = () => ({
  id: Date.now() + Math.random(),
  text: '',
  type: 'mcq',
  options: ['', '', '', ''],
  correctAnswer: '',
  explanation: '',
  timeLimit: 30,
  points: 1000,
});

export default function CreateQuiz() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const user = localStorage.getItem('quizlive_user');
    if (!user) {
      navigate('/login');
      return;
    }
    setUsername(user);
  }, [navigate]);

  const updateQuestion = (index, field, value) => {
    setQuestions(qs => qs.map((q, i) => i === index ? { ...q, [field]: value } : q));
  };

  const updateOption = (qIndex, oIndex, value) => {
    setQuestions(qs => qs.map((q, i) => {
      if (i !== qIndex) return q;
      const opts = [...q.options];
      opts[oIndex] = value;
      return { ...q, options: opts };
    }));
  };

  const addQuestion = () => setQuestions(qs => [...qs, emptyQuestion()]);
  const removeQuestion = (index) => setQuestions(qs => qs.filter((_, i) => i !== index));

  const handleSubmit = async () => {
    if (!title.trim()) return setError('Please add a quiz title');
    for (let q of questions) {
      if (!q.text.trim()) return setError('All questions must have text');
      if (q.type === 'mcq' && !q.correctAnswer) return setError('MCQ questions need a correct answer selected');
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${username}`
        },
        body: JSON.stringify({ title, questions }),
      });
      if (!res.ok) throw new Error('Failed to create quiz');
      const quiz = await res.json();
      
      // Create session immediately
      const sRes = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quizId: quiz.quizId }),
      });
      if (!sRes.ok) throw new Error('Failed to create session');
      const session = await sRes.json();
      navigate(`/host/${session.code}`);
    } catch (e) {
      setError(e.message || 'Failed to create quiz. Is the server running?');
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px' }}>
      <button className="btn-secondary" style={{ marginBottom: 32, padding: '8px 18px', fontSize: 14 }} onClick={() => navigate('/dashboard')}>← Back</button>

      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Create Quiz</h1>
      <p style={{ color: 'var(--text2)', marginBottom: 32 }}>Build your quiz and launch a live session instantly.</p>

      <div className="card" style={{ marginBottom: 24 }}>
        <label style={{ fontSize: 13, color: 'var(--text2)', fontWeight: 500, display: 'block', marginBottom: 8 }}>QUIZ TITLE</label>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. JavaScript Fundamentals" style={{ fontSize: 20, padding: '14px 18px' }} />
      </div>

      {questions.map((q, qi) => (
        <div key={q.id} className="card fade-in" style={{ marginBottom: 20, position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 13, color: 'var(--accent)' }}>QUESTION {qi + 1}</span>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <select value={q.type} onChange={e => updateQuestion(qi, 'type', e.target.value)} style={{ width: 'auto', fontSize: 13, padding: '6px 12px' }}>
                <option value="mcq">Multiple Choice</option>
                <option value="subjective">Subjective</option>
              </select>
              <select value={q.timeLimit} onChange={e => updateQuestion(qi, 'timeLimit', Number(e.target.value))} style={{ width: 'auto', fontSize: 13, padding: '6px 12px' }}>
                {[15, 20, 30, 45, 60].map(t => <option key={t} value={t}>{t}s</option>)}
              </select>
              <select value={q.points || 1000} onChange={e => updateQuestion(qi, 'points', Number(e.target.value))} style={{ width: 'auto', fontSize: 13, padding: '6px 12px' }}>
                {[500, 1000, 1500, 2000, 5000].map(p => <option key={p} value={p}>{p} pts</option>)}
              </select>
              {questions.length > 1 && (
                <button onClick={() => removeQuestion(qi)} style={{ background: 'rgba(247,110,110,0.15)', color: 'var(--danger)', padding: '6px 12px', fontSize: 13, borderRadius: 8 }}>Remove</button>
              )}
            </div>
          </div>

          <input value={q.text} onChange={e => updateQuestion(qi, 'text', e.target.value)} placeholder="Enter your question..." style={{ marginBottom: 16, fontSize: 16 }} />

          {q.type === 'mcq' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              {q.options.map((opt, oi) => (
                <div key={oi} style={{ position: 'relative' }}>
                  <input
                    value={opt}
                    onChange={e => updateOption(qi, oi, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                    style={{ paddingLeft: 40, borderColor: q.correctAnswer === opt && opt ? 'var(--success)' : undefined }}
                  />
                  <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, fontWeight: 700, color: q.correctAnswer === opt && opt ? 'var(--success)' : 'var(--text2)', fontFamily: 'Syne, sans-serif' }}>
                    {String.fromCharCode(65 + oi)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {q.type === 'mcq' && (
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 13, color: 'var(--text2)', display: 'block', marginBottom: 8 }}>Correct Answer</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {q.options.filter(o => o.trim()).map((opt, oi) => (
                  <button key={oi} onClick={() => updateQuestion(qi, 'correctAnswer', opt)}
                    style={{
                      padding: '6px 16px', fontSize: 13, borderRadius: 8,
                      background: q.correctAnswer === opt ? 'rgba(110,247,196,0.2)' : 'var(--bg3)',
                      color: q.correctAnswer === opt ? 'var(--success)' : 'var(--text2)',
                      border: `1px solid ${q.correctAnswer === opt ? 'var(--success)' : 'var(--border)'}`,
                    }}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <input value={q.explanation} onChange={e => updateQuestion(qi, 'explanation', e.target.value)} placeholder="Explanation (shown after reveal — optional)" style={{ fontSize: 14, background: 'var(--bg)' }} />
        </div>
      ))}

      <button className="btn-secondary" onClick={addQuestion} style={{ width: '100%', marginBottom: 24, padding: '14px', fontSize: 15, borderStyle: 'dashed' }}>
        + Add Question
      </button>

      {error && <p style={{ color: 'var(--danger)', marginBottom: 16, fontSize: 14 }}>{error}</p>}

      <button className="btn-primary" onClick={handleSubmit} disabled={loading} style={{ width: '100%', padding: '16px', fontSize: 17, borderRadius: 14 }}>
        {loading ? 'Creating...' : 'Create Quiz & Launch Session →'}
      </button>
    </div>
  );
}
