import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import socket from '../socket';

export default function ParticipantView() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const name = searchParams.get('name') || 'Anonymous';

  const [state, setState] = useState('JOINING');
  const [sessionTitle, setSessionTitle] = useState('');
  const [question, setQuestion] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [totalQ, setTotalQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [subjectiveAnswer, setSubjectiveAnswer] = useState('');
  const [revealData, setRevealData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [myScore, setMyScore] = useState(0);
  const [timer, setTimer] = useState(0);
  const [timerInterval, setTimerInterval] = useState(null);
  const [error, setError] = useState('');
  const [participants, setParticipants] = useState([]);

  // Attempt Review State
  const [historyId, setHistoryId] = useState(null);
  const [reviewData, setReviewData] = useState([]);

  useEffect(() => {
    socket.emit('participant:join', { code, name });

    socket.on('participant:joined', ({ title, state: s, totalQuestions }) => {
      setSessionTitle(title);
      setState(s === 'LOBBY' ? 'LOBBY' : s);
      setTotalQ(totalQuestions);
    });

    socket.on('error', ({ message }) => setError(message));

    socket.on('session:participants_updated', ({ participants: ps }) => setParticipants(ps));

    socket.on('participant:answer_received', () => {});

    // Listen for personalized score and answer reviews upon game end
    socket.on('participant:ended', ({ historyId: hId, review, score, rank }) => {
      setHistoryId(hId);
      setReviewData(review);
      setMyScore(score);
      setMyRank(rank);
    });

    socket.on('session:state_change', (data) => {
      setState(data.state);
      if (data.state === 'QUESTION_ACTIVE') {
        setQuestion(data.question);
        setQIndex(data.questionIndex);
        setTotalQ(data.totalQuestions);
        setSelectedAnswer(null);
        setAnswerSubmitted(false);
        setSubjectiveAnswer('');
        setRevealData(null);

        // Countdown
        clearInterval(timerInterval);
        setTimer(data.question.timeLimit || 30);
        const iv = setInterval(() => {
          setTimer(t => { if (t <= 1) { clearInterval(iv); return 0; } return t - 1; });
        }, 1000);
        setTimerInterval(iv);
      }
      if (data.state === 'ANSWER_REVEAL') {
        setRevealData(data);
        const me = data.leaderboard?.find(p => p.name === name);
        if (me) { setMyRank(me.rank); setMyScore(me.score); }
        clearInterval(timerInterval);
      }
      if (data.state === 'ENDED') {
        setLeaderboard(data.leaderboard || []);
        const me = data.leaderboard?.find(p => p.name === name);
        if (me) { setMyRank(me.rank); setMyScore(me.score); }
        clearInterval(timerInterval);
      }
    });

    return () => {
      socket.off('participant:joined');
      socket.off('error');
      socket.off('session:participants_updated');
      socket.off('participant:answer_received');
      socket.off('participant:ended');
      socket.off('session:state_change');
    };
  }, [code, name]);

  const submitAnswer = (ans) => {
    if (answerSubmitted) return;
    setSelectedAnswer(ans);
    setAnswerSubmitted(true);
    socket.emit('participant:answer', { code, answer: ans });
  };

  const submitSubjective = () => {
    if (!subjectiveAnswer.trim() || answerSubmitted) return;
    setAnswerSubmitted(true);
    socket.emit('participant:answer', { code, answer: subjectiveAnswer });
  };

  const timerPct = question ? (timer / (question.timeLimit || 30)) * 100 : 100;

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 24 }}>
      <div>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>{error}</h2>
        <button className="btn-primary" onClick={() => navigate('/join')} style={{ marginTop: 16 }}>Back to Join</button>
      </div>
    </div>
  );

  if (state === 'JOINING') return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'var(--text2)', animation: 'pulse 1.5s infinite' }}>Joining session...</p>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', maxWidth: 500, margin: '0 auto' }}>

      {/* LOBBY */}
      {state === 'LOBBY' && (
        <div className="fade-in" style={{ textAlign: 'center', width: '100%' }}>
          <button className="btn-secondary" style={{ marginBottom: 24, padding: '8px 16px', fontSize: 13 }} onClick={() => navigate('/join')}>← Leave Lobby</button>
          <div className="tag" style={{ background: 'rgba(110,247,196,0.15)', color: 'var(--success)', marginBottom: 20, display: 'block', width: 'fit-content', margin: '0 auto 20px auto' }}>You're in!</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{sessionTitle}</h1>
          <p style={{ color: 'var(--text2)', marginBottom: 32 }}>Waiting for the host to start...</p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 999, padding: '10px 24px', marginBottom: 24 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', animation: 'pulse 1.5s infinite' }} />
            <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 16 }}>{name}</span>
          </div>
          <p style={{ color: 'var(--text2)', fontSize: 14 }}>{participants.length} player{participants.length !== 1 ? 's' : ''} joined</p>
        </div>
      )}

      {/* QUESTION ACTIVE */}
      {state === 'QUESTION_ACTIVE' && question && (
        <div className="fade-in" style={{ width: '100%' }}>
          {/* Progress + Timer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <span style={{ fontSize: 13, color: 'var(--text2)' }}>Question {qIndex + 1} of {totalQ}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 100, height: 6, background: 'var(--bg3)', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: timer <= 5 ? 'var(--danger)' : 'var(--accent)', borderRadius: 999, width: `${timerPct}%`, transition: 'width 1s linear' }} />
              </div>
              <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 18, color: timer <= 5 ? 'var(--danger)' : 'var(--text)', minWidth: 28, textAlign: 'right' }}>{timer}</span>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.5 }}>{question.text}</p>
          </div>

          {answerSubmitted ? (
            <div className="card pop-in" style={{ textAlign: 'center', padding: '32px', borderColor: 'var(--success)' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>✓</div>
              <p style={{ fontWeight: 600, color: 'var(--success)' }}>Answer submitted!</p>
              <p style={{ color: 'var(--text2)', fontSize: 14, marginTop: 4 }}>Waiting for others...</p>
            </div>
          ) : question.type === 'mcq' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {question.options.filter(o => o).map((opt, i) => (
                <button key={i} onClick={() => submitAnswer(opt)}
                  style={{
                    textAlign: 'left', padding: '16px 20px', borderRadius: 14, fontSize: 16,
                    background: selectedAnswer === opt ? 'rgba(124,110,247,0.2)' : 'var(--bg2)',
                    border: `1px solid ${selectedAnswer === opt ? 'var(--accent)' : 'var(--border)'}`,
                    color: 'var(--text)',
                    display: 'flex', alignItems: 'center', gap: 14,
                    transition: 'all 0.15s',
                  }}>
                  <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 13, color: 'var(--accent)', minWidth: 20 }}>{String.fromCharCode(65 + i)}</span>
                  {opt}
                </button>
              ))}
            </div>
          ) : (
            <div>
              <textarea value={subjectiveAnswer} onChange={e => setSubjectiveAnswer(e.target.value)}
                placeholder="Type your answer..." rows={4}
                style={{ marginBottom: 12, resize: 'vertical' }} />
              <button className="btn-primary" onClick={submitSubjective} disabled={!subjectiveAnswer.trim()} style={{ width: '100%', padding: '14px', fontSize: 16 }}>
                Submit Answer →
              </button>
            </div>
          )}
        </div>
      )}

      {/* ANSWER REVEAL */}
      {state === 'ANSWER_REVEAL' && revealData && (
        <div className="fade-in" style={{ width: '100%', textAlign: 'center' }}>
          <div className="card" style={{ marginBottom: 20, padding: '32px' }}>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 8 }}>Correct Answer</div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 24, fontWeight: 800, color: 'var(--success)', marginBottom: 12 }}>{revealData.correctAnswer || 'See host screen'}</div>
            {revealData.explanation && <p style={{ color: 'var(--text2)', fontSize: 15 }}>{revealData.explanation}</p>}
          </div>
          <div className="card">
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 4 }}>Your Score</div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 40, fontWeight: 800, color: 'var(--accent)' }}>{myScore.toLocaleString()}</div>
            {myRank && <div style={{ fontSize: 14, color: 'var(--text2)', marginTop: 4 }}>Rank #{myRank}</div>}
          </div>
          <p style={{ color: 'var(--text2)', fontSize: 14, marginTop: 16, animation: 'pulse 2s infinite' }}>Waiting for next question...</p>
        </div>
      )}

      {/* ENDED */}
      {state === 'ENDED' && (
        <div className="fade-in" style={{ width: '100%', textAlign: 'center' }}>
          <div className="card" style={{ padding: '40px', marginBottom: 20 }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>{myRank === 1 ? '🏆' : myRank === 2 ? '🥈' : myRank === 3 ? '🥉' : '🎉'}</div>
            <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>Game Over!</h2>
            <div style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 20 }}>Final standings</div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 48, fontWeight: 800, color: 'var(--accent)' }}>{myScore.toLocaleString()}</div>
            <div style={{ fontSize: 14, color: 'var(--text2)' }}>points • Rank #{myRank}</div>
          </div>
          
          <div className="card" style={{ marginBottom: 20 }}>
            {leaderboard.slice(0, 5).map((p, i) => (
              <div key={p.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < Math.min(leaderboard.length, 5) - 1 ? '1px solid var(--border)' : 'none', background: p.name === name ? 'rgba(124,110,247,0.06)' : 'transparent', borderRadius: 6, padding: '10px 8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 16, color: i === 0 ? 'var(--warn)' : 'var(--text2)' }}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${p.rank}`}
                  </span>
                  <span style={{ fontWeight: p.name === name ? 700 : 400, color: p.name === name ? 'var(--accent)' : 'var(--text)' }}>{p.name}</span>
                </div>
                <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, color: p.name === name ? 'var(--accent)' : 'var(--text2)' }}>{p.score.toLocaleString()}</span>
              </div>
            ))}
          </div>

          {/* Interactive Question-by-Question Review */}
          {reviewData && reviewData.length > 0 && (
            <div style={{ marginTop: 24, textAlign: 'left' }} className="fade-in">
              <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16, fontFamily: 'Syne, sans-serif', textAlign: 'center' }}>Review Your Answers</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
                {reviewData.map((ans, idx) => (
                  <div key={idx} className="card" style={{ border: `1px solid ${ans.isCorrect ? 'var(--success)' : 'var(--danger)'}`, position: 'relative' }}>
                    <span className="tag" style={{
                      position: 'absolute', top: 16, right: 16,
                      background: ans.isCorrect ? 'rgba(110,247,196,0.15)' : 'rgba(247,110,110,0.15)',
                      color: ans.isCorrect ? 'var(--success)' : 'var(--danger)'
                    }}>
                      {ans.isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                    <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 11, color: 'var(--text2)' }}>QUESTION {idx + 1}</span>
                    <h4 style={{ fontSize: 16, fontWeight: 600, marginTop: 6, marginBottom: 12, paddingRight: 80 }}>{ans.questionText}</h4>
                    
                    {ans.type === 'mcq' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {ans.options.map((opt, oi) => {
                          const isStudentSel = ans.studentAnswer === opt;
                          const isCorrectAns = ans.correctAnswer === opt;

                          let optionBg = 'var(--bg)';
                          let optionBorder = 'var(--border)';
                          let textThemeColor = 'var(--text)';

                          if (isStudentSel) {
                            if (ans.isCorrect) {
                              optionBg = 'rgba(110, 247, 196, 0.12)';
                              optionBorder = 'var(--success)';
                              textThemeColor = 'var(--success)';
                            } else {
                              optionBg = 'rgba(247, 110, 110, 0.12)';
                              optionBorder = 'var(--danger)';
                              textThemeColor = 'var(--danger)';
                            }
                          } else if (isCorrectAns) {
                            optionBg = 'rgba(110, 247, 196, 0.05)';
                            optionBorder = 'rgba(110, 247, 196, 0.3)';
                            textThemeColor = 'var(--success)';
                          }

                          return (
                            <div key={oi} style={{
                              padding: '10px 14px', borderRadius: 8, fontSize: 14,
                              background: optionBg, border: `1px solid ${optionBorder}`,
                              color: textThemeColor, display: 'flex', alignItems: 'center', gap: 10
                            }}>
                              <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 12 }}>
                                {String.fromCharCode(65 + oi)}
                              </span>
                              {opt}
                              {isStudentSel && <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700 }}>YOU</span>}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ background: 'var(--bg)', padding: 12, borderRadius: 8, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text2)', marginBottom: 2 }}>YOUR ANSWER:</div>
                        <div style={{ fontSize: 14 }}>{ans.studentAnswer || <em>No answer submitted</em>}</div>
                      </div>
                    )}

                    {ans.explanation && (
                      <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: 13, color: 'var(--text2)' }}>
                        <strong>Explanation:</strong> {ans.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button className="btn-secondary" onClick={() => navigate('/join')} style={{ width: '100%', padding: '14px', fontSize: 16 }}>Back to Join Session</button>
        </div>
      )}
    </div>
  );
}
