import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import socket from '../socket';
import './HostDashboard.css';

export default function HostDashboard() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [state, setState] = useState('LOBBY');
  const [participants, setParticipants] = useState([]);
  const [currentQ, setCurrentQ] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [totalQ, setTotalQ] = useState(0);
  const [answerCount, setAnswerCount] = useState({ answered: 0, total: 0 });
  const [revealData, setRevealData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [timer, setTimer] = useState(0);
  const [timerInterval, setTimerInterval] = useState(null);

  const startTimer = useCallback((limit) => {
    setTimer(limit);
    clearInterval(timerInterval);
    const iv = setInterval(() => {
      setTimer(t => {
        if (t <= 1) { clearInterval(iv); return 0; }
        return t - 1;
      });
    }, 1000);
    setTimerInterval(iv);
  }, []);

  useEffect(() => {
    socket.emit('host:join', { code });

    socket.on('host:joined', ({ quiz, state: s, participants: ps }) => {
      setSession(quiz);
      setState(s);
      setParticipants(ps);
      setTotalQ(quiz.questions.length);
    });

    socket.on('session:participants_updated', ({ participants: ps }) => setParticipants(ps));

    socket.on('session:state_change', (data) => {
      setState(data.state);
      if (data.state === 'QUESTION_ACTIVE') {
        setCurrentQ(data.question);
        setQIndex(data.questionIndex);
        setTotalQ(data.totalQuestions);
        setAnswerCount({ answered: 0, total: participants.length });
        setRevealData(null);
        startTimer(data.question.timeLimit || 30);
      }
      if (data.state === 'ANSWER_REVEAL') {
        setRevealData(data);
        setLeaderboard(data.leaderboard || []);
        clearInterval(timerInterval);
      }
      if (data.state === 'ENDED') {
        setLeaderboard(data.leaderboard || []);
        clearInterval(timerInterval);
      }
    });

    socket.on('host:answer_count', (data) => setAnswerCount(data));

    return () => {
      socket.off('host:joined');
      socket.off('session:participants_updated');
      socket.off('session:state_change');
      socket.off('host:answer_count');
    };
  }, [code]);

  const handleNext = () => socket.emit('host:next', { code });
  const handleStart = () => socket.emit('host:start', { code });

  const timerPct = currentQ ? (timer / (currentQ.timeLimit || 30)) * 100 : 100;
  const timerStroke = 138 - (timerPct / 100) * 138;
  const timerUrgent = timer <= 5;

  if (!session) return (
    <div className="host-loading">
      <p>Connecting to session...</p>
    </div>
  );

  return (
    <div className="host-wrapper">

      {/* ── Header ── */}
      <div className="host-header">
        <div>
          <div className="tag host-header-tag">Host Dashboard</div>
          <h1 className="host-header-title">{session.title}</h1>
        </div>
        <div className="host-session-code-block">
          <div className="host-session-code-label">Session Code</div>
          <div className="host-session-code">{code}</div>
          <div className="host-session-code-hint">Share this with participants</div>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="host-stats-grid">
        <div className="host-stat-card">
          <div className="host-stat-label">Participants</div>
          <div className="host-stat-value host-stat-value--accent">{participants.length}</div>
        </div>
        <div className="host-stat-card">
          <div className="host-stat-label">Question</div>
          <div className="host-stat-value host-stat-value--warn">
            {state === 'LOBBY' ? '—' : `${qIndex + 1} / ${totalQ}`}
          </div>
        </div>
        <div className="host-stat-card">
          <div className="host-stat-label">Answered</div>
          <div className="host-stat-value host-stat-value--success">
            {state === 'QUESTION_ACTIVE' ? `${answerCount.answered} / ${participants.length}` : '—'}
          </div>
        </div>
      </div>

      {/* ── LOBBY ── */}
      {state === 'LOBBY' && (
        <div className="fade-in">
          <div className="card host-lobby-card">
            <h2 className="host-lobby-heading">Waiting for participants</h2>
            <div className="host-participants-list">
              {participants.length === 0
                ? <p className="host-participants-empty">No one has joined yet...</p>
                : participants.map(p => (
                  <div key={p.id} className="host-participant-chip pop-in">{p.name}</div>
                ))
              }
            </div>
          </div>
          <button className="btn-success host-start-btn" onClick={handleStart} disabled={participants.length === 0}>
            {participants.length === 0
              ? 'Waiting for participants...'
              : `Start Quiz with ${participants.length} player${participants.length !== 1 ? 's' : ''} →`}
          </button>
        </div>
      )}

      {/* ── QUESTION ACTIVE ── */}
      {state === 'QUESTION_ACTIVE' && currentQ && (
        <div className="fade-in">
          <div className="card host-question-card">
            <div className="host-question-header">
              <span className="tag host-question-type-tag">
                {currentQ.type === 'mcq' ? 'Multiple Choice' : 'Subjective'}
              </span>
              <div className="host-timer-wrap">
                <div className="host-timer-ring">
                  <svg width="56" height="56" className="host-timer-svg">
                    <circle cx="28" cy="28" r="22" fill="none" stroke="var(--border)" strokeWidth="4" />
                    <circle
                      cx="28" cy="28" r="22" fill="none"
                      stroke={timerUrgent ? 'var(--danger)' : 'var(--accent)'}
                      strokeWidth="4"
                      strokeDasharray="138"
                      strokeDashoffset={timerStroke}
                      style={{ transition: 'stroke-dashoffset 1s linear' }}
                    />
                  </svg>
                  <span className={`host-timer-label ${timerUrgent ? 'host-timer-label--urgent' : 'host-timer-label--normal'}`}>
                    {timer}
                  </span>
                </div>
              </div>
            </div>

            <h2 className="host-question-text">{currentQ.text}</h2>

            {currentQ.type === 'mcq' && (
              <div className="host-options-grid">
                {currentQ.options.filter(o => o).map((opt, i) => (
                  <div key={i} className="host-option">
                    <span className="host-option-letter">{String.fromCharCode(65 + i)}</span>
                    {opt}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="host-answer-bar-row">
            <div className="host-answer-bar-wrap">
              <div className="host-answer-bar-track">
                <div
                  className="host-answer-bar-fill"
                  style={{ width: `${participants.length > 0 ? (answerCount.answered / participants.length) * 100 : 0}%` }}
                />
              </div>
              <span className="host-answer-bar-count">{answerCount.answered}/{participants.length} answered</span>
            </div>
            <button className="btn-primary host-reveal-btn" onClick={handleNext}>
              Reveal Answer →
            </button>
          </div>
        </div>
      )}

      {/* ── ANSWER REVEAL ── */}
      {state === 'ANSWER_REVEAL' && revealData && (
        <div className="fade-in">
          <div className="card host-reveal-card">
            <div className="tag host-reveal-tag">Correct Answer</div>
            <h2 className="host-reveal-answer">{revealData.correctAnswer || 'See responses'}</h2>
            {revealData.explanation && (
              <p className="host-reveal-explanation">{revealData.explanation}</p>
            )}
          </div>

          <div className="card host-leaderboard-card">
            <h3 className="host-leaderboard-heading">Leaderboard</h3>
            {leaderboard.slice(0, 5).map((p, i) => (
              <div
                key={p.name}
                className={`host-leaderboard-row slide-in ${i < Math.min(leaderboard.length, 5) - 1 ? 'host-leaderboard-row--bordered' : ''}`}
              >
                <div className="host-leaderboard-left">
                  <span className={`host-leaderboard-rank ${i === 0 ? 'host-leaderboard-rank--first' : 'host-leaderboard-rank--other'}`}>
                    #{p.rank}
                  </span>
                  <span className="host-leaderboard-name">{p.name}</span>
                </div>
                <span className="host-leaderboard-score">{p.score.toLocaleString()} pts</span>
              </div>
            ))}
          </div>

          <button className="btn-primary host-next-btn" onClick={handleNext}>
            {qIndex + 1 >= totalQ ? 'End Quiz & Show Results →' : `Next Question (${qIndex + 2}/${totalQ}) →`}
          </button>
        </div>
      )}

      {/* ── ENDED ── */}
      {state === 'ENDED' && (
        <div className="fade-in">
          <div className="card host-ended-banner">
            <div className="host-ended-emoji">🎉</div>
            <h2 className="host-ended-title">Quiz Complete!</h2>
            <p className="host-ended-subtitle">Final results are in</p>
          </div>

          <div className="card host-final-leaderboard-card">
            <h3 className="host-final-leaderboard-heading">Final Leaderboard</h3>
            {leaderboard.map((p, i) => (
              <div
                key={p.name}
                className={`host-final-row ${i < leaderboard.length - 1 ? 'host-final-row--bordered' : ''}`}
              >
                <div className="host-final-left">
                  <span className="host-final-medal">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${p.rank}`}
                  </span>
                  <span className="host-final-name">{p.name}</span>
                </div>
                <span className="host-final-score">{p.score.toLocaleString()} pts</span>
              </div>
            ))}
          </div>

          <button className="btn-primary host-create-another-btn" onClick={() => navigate('/create')}>
            Create Another Quiz →
          </button>
        </div>
      )}

    </div>
  );
}