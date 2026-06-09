import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function StudentHistory() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [attempts, setAttempts] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedAttempt, setSelectedAttempt] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please enter your display name');
    setLoading(true);
    setError('');
    setSelectedAttempt(null);
    try {
      const res = await fetch(`/api/student/history?name=${encodeURIComponent(name.trim())}`);
      if (!res.ok) throw new Error('Failed to load history');
      const data = await res.json();
      setAttempts(data);
      setSearched(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px' }} className="fade-in">
      <button className="btn-secondary" style={{ marginBottom: 32, padding: '8px 18px', fontSize: 14 }} onClick={() => navigate('/')}>← Back</button>

      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div className="tag" style={{ background: 'rgba(110,247,196,0.15)', color: 'var(--success)', marginBottom: 16 }}>Student Portal</div>
        <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Quiz History</h1>
        <p style={{ color: 'var(--text2)' }}>Review your past quiz attempts and details</p>
      </div>

      {/* Search Bar */}
      <div className="card" style={{ marginBottom: 24 }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 12 }}>
          <input 
            value={name} 
            onChange={e => setName(e.target.value)} 
            placeholder="Enter your exact participant name" 
            style={{ fontSize: 16 }}
          />
          <button type="submit" className="btn-primary" disabled={loading} style={{ minWidth: 120 }}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
        {error && <p style={{ color: 'var(--danger)', marginTop: 12, fontSize: 14 }}>{error}</p>}
      </div>

      {/* Attempts List */}
      {searched && attempts.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <p style={{ color: 'var(--text2)' }}>No history found for name "{name}". Make sure spelling matches exactly.</p>
        </div>
      )}

      {attempts.length > 0 && !selectedAttempt && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} className="fade-in">
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, fontFamily: 'Syne, sans-serif' }}>Attempts for {name}</h2>
          {attempts.map(attempt => (
            <div key={attempt.id} className="card pop-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{attempt.quizTitle}</h3>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="tag" style={{ background: 'var(--bg3)', color: 'var(--text2)', padding: '2px 8px', fontSize: 11 }}>
                    Session: {attempt.sessionCode}
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--success)', fontWeight: 600 }}>
                    {attempt.correctCount} / {attempt.totalQuestions} Correct
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text3)' }}>
                    {new Date(attempt.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div>
                <button className="btn-primary" onClick={() => setSelectedAttempt(attempt)} style={{ padding: '8px 16px', fontSize: 13 }}>
                  Review →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detailed Attempt Review */}
      {selectedAttempt && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <button className="btn-secondary" onClick={() => setSelectedAttempt(null)} style={{ padding: '6px 14px', fontSize: 13 }}>
              ← Back to List
            </button>
            <span style={{ fontSize: 14, color: 'var(--text2)' }}>Session Code: <strong>{selectedAttempt.sessionCode}</strong></span>
          </div>

          <div className="card" style={{ marginBottom: 24, textAlign: 'center', background: 'linear-gradient(135deg, var(--bg2) 0%, var(--bg3) 100%)' }}>
            <span style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase' }}>Attempt Result</span>
            <h2 style={{ fontSize: 28, fontWeight: 800, marginTop: 6, marginBottom: 8 }}>{selectedAttempt.quizTitle}</h2>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 40, fontWeight: 800, color: 'var(--success)' }}>
              {selectedAttempt.score.toLocaleString()} <span style={{ fontSize: 18, fontWeight: 400, color: 'var(--text2)' }}>pts</span>
            </div>
            <p style={{ color: 'var(--text2)', fontSize: 14, marginTop: 4 }}>
              Answered {selectedAttempt.correctCount} of {selectedAttempt.totalQuestions} questions correctly
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {selectedAttempt.answers.map((ans, idx) => {
              const hasNoSelection = !ans.studentAnswer;
              return (
                <div key={idx} className="card" style={{ border: `1px solid ${ans.isCorrect ? 'var(--success)' : 'var(--danger)'}`, position: 'relative' }}>
                  {/* Status Indicator */}
                  <span className="tag" style={{
                    position: 'absolute', top: 16, right: 16,
                    background: ans.isCorrect ? 'rgba(110,247,196,0.15)' : 'rgba(247,110,110,0.15)',
                    color: ans.isCorrect ? 'var(--success)' : 'var(--danger)'
                  }}>
                    {ans.isCorrect ? 'Correct' : 'Incorrect'}
                  </span>

                  <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 12, color: 'var(--text2)' }}>QUESTION {idx + 1}</span>
                  <h3 style={{ fontSize: 18, fontWeight: 600, marginTop: 8, marginBottom: 16, paddingRight: 80 }}>{ans.questionText}</h3>

                  {ans.type === 'mcq' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {ans.options.map((opt, oi) => {
                        const isStudentSel = ans.studentAnswer === opt;
                        const isCorrectAns = ans.correctAnswer === opt;

                        let optionBg = 'var(--bg2)';
                        let optionBorder = 'var(--border)';
                        let textThemeColor = 'var(--text)';
                        let prefixColor = 'var(--text2)';

                        if (isStudentSel) {
                          if (ans.isCorrect) {
                            optionBg = 'rgba(110, 247, 196, 0.12)';
                            optionBorder = 'var(--success)';
                            textThemeColor = 'var(--success)';
                            prefixColor = 'var(--success)';
                          } else {
                            optionBg = 'rgba(247, 110, 110, 0.12)';
                            optionBorder = 'var(--danger)';
                            textThemeColor = 'var(--danger)';
                            prefixColor = 'var(--danger)';
                          }
                        } else if (isCorrectAns) {
                          // Highlight correct answer if student got it wrong
                          optionBg = 'rgba(110, 247, 196, 0.05)';
                          optionBorder = 'rgba(110, 247, 196, 0.4)';
                          textThemeColor = 'var(--success)';
                          prefixColor = 'var(--success)';
                        }

                        return (
                          <div key={oi} style={{
                            padding: '14px 18px', borderRadius: 10, fontSize: 15,
                            background: optionBg, border: `1px solid ${optionBorder}`,
                            color: textThemeColor, display: 'flex', alignItems: 'center', gap: 12
                          }}>
                            <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 13, color: prefixColor, minWidth: 20 }}>
                              {String.fromCharCode(65 + oi)}
                            </span>
                            {opt}
                            {isStudentSel && <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 700 }}>YOUR CHOICE</span>}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ background: 'var(--bg3)', padding: 16, borderRadius: 10, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>YOUR ANSWER:</div>
                      <div style={{ fontSize: 15, whiteSpace: 'pre-wrap', color: 'var(--text)' }}>
                        {ans.studentAnswer || <em>No answer submitted</em>}
                      </div>
                    </div>
                  )}

                  {ans.explanation && (
                    <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)', fontSize: 14, color: 'var(--text2)' }}>
                      <strong>Explanation:</strong> {ans.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
