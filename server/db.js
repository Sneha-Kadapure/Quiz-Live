const { Pool } = require('pg');
const crypto = require('crypto');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString || connectionString.includes('npg_xxxx')) {
  console.warn('WARNING: DATABASE_URL environment variable is missing or has placeholder values. Please set it in server/.env file.');
}

const pool = new Pool({
  connectionString,
  ssl: connectionString && (connectionString.includes('localhost') || connectionString.includes('127.0.0.1'))
    ? false
    : { rejectUnauthorized: false }
});

const query = (text, params) => pool.query(text, params);

const hashPassword = (password) => {
  return crypto.createHash('sha256').update(password).digest('hex');
};

const initDB = async () => {
  try {
    // 1. Users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        username VARCHAR(255) PRIMARY KEY,
        password_hash VARCHAR(255) NOT NULL,
        created_at BIGINT NOT NULL
      )
    `);

    // 2. Quizzes table
    await query(`
      CREATE TABLE IF NOT EXISTS quizzes (
        quiz_id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        owner_username VARCHAR(255) NOT NULL REFERENCES users(username) ON DELETE CASCADE,
        questions TEXT NOT NULL,
        created_at BIGINT NOT NULL
      )
    `);

    // 3. Student history table
    await query(`
      CREATE TABLE IF NOT EXISTS student_history (
        id VARCHAR(255) PRIMARY KEY,
        student_name VARCHAR(255) NOT NULL,
        session_code VARCHAR(255) NOT NULL,
        quiz_id VARCHAR(255) NOT NULL,
        quiz_title VARCHAR(255) NOT NULL,
        score INTEGER NOT NULL,
        total_questions INTEGER NOT NULL,
        correct_count INTEGER NOT NULL,
        answers TEXT NOT NULL,
        created_at BIGINT NOT NULL
      )
    `);

    console.log('PostgreSQL database tables initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize database tables:', err);
  }
};

// --- AUTH HELPER FUNCTIONS ---
const registerOrLoginUser = async (username, password) => {
  const hash = hashPassword(password);
  
  // Check if user exists
  const existing = await query('SELECT * FROM users WHERE username = $1', [username]);
  
  if (existing.rows.length > 0) {
    // Try to login
    if (existing.rows[0].password_hash === hash) {
      return { success: true, username, message: 'Logged in successfully' };
    } else {
      return { success: false, message: 'Invalid password' };
    }
  } else {
    // Register
    await query('INSERT INTO users (username, password_hash, created_at) VALUES ($1, $2, $3)', [
      username,
      hash,
      Date.now()
    ]);
    return { success: true, username, message: 'Registered successfully' };
  }
};

// --- QUIZ HELPER FUNCTIONS ---
const createQuiz = async (quizId, title, ownerUsername, questionsList) => {
  const questionsJSON = JSON.stringify(questionsList);
  await query(
    'INSERT INTO quizzes (quiz_id, title, owner_username, questions, created_at) VALUES ($1, $2, $3, $4, $5)',
    [quizId, title, ownerUsername, questionsJSON, Date.now()]
  );
  return { quizId, title, questions: questionsList };
};

const getQuiz = async (quizId) => {
  const res = await query('SELECT * FROM quizzes WHERE quiz_id = $1', [quizId]);
  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  return {
    quizId: row.quiz_id,
    title: row.title,
    ownerUsername: row.owner_username,
    questions: JSON.parse(row.questions),
    createdAt: Number(row.created_at)
  };
};

const getUserQuizzes = async (username) => {
  const res = await query('SELECT * FROM quizzes WHERE owner_username = $1 ORDER BY created_at DESC', [username]);
  return res.rows.map(row => ({
    quizId: row.quiz_id,
    title: row.title,
    ownerUsername: row.owner_username,
    questions: JSON.parse(row.questions),
    createdAt: Number(row.created_at)
  }));
};

const deleteQuiz = async (quizId, ownerUsername) => {
  const res = await query('DELETE FROM quizzes WHERE quiz_id = $1 AND owner_username = $2', [quizId, ownerUsername]);
  return res.rowCount > 0;
};

// --- STUDENT HISTORY HELPER FUNCTIONS ---
const addStudentHistory = async (id, studentName, sessionCode, quizId, quizTitle, score, totalQuestions, correctCount, answersList) => {
  const answersJSON = JSON.stringify(answersList);
  await query(
    'INSERT INTO student_history (id, student_name, session_code, quiz_id, quiz_title, score, total_questions, correct_count, answers, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
    [id, studentName, sessionCode, quizId, quizTitle, score, totalQuestions, correctCount, answersJSON, Date.now()]
  );
};

const getStudentHistory = async (studentName) => {
  const res = await query(
    'SELECT * FROM student_history WHERE LOWER(student_name) = LOWER($1) ORDER BY created_at DESC',
    [studentName]
  );
  return res.rows.map(row => ({
    id: row.id,
    studentName: row.student_name,
    sessionCode: row.session_code,
    quizId: row.quiz_id,
    quizTitle: row.quiz_title,
    score: row.score,
    totalQuestions: row.total_questions,
    correctCount: row.correct_count,
    answers: JSON.parse(row.answers),
    createdAt: Number(row.created_at)
  }));
};

const getStudentHistoryDetail = async (id) => {
  const res = await query('SELECT * FROM student_history WHERE id = $1', [id]);
  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  return {
    id: row.id,
    studentName: row.student_name,
    sessionCode: row.session_code,
    quizId: row.quiz_id,
    quizTitle: row.quiz_title,
    score: row.score,
    totalQuestions: row.total_questions,
    correctCount: row.correct_count,
    answers: JSON.parse(row.answers),
    createdAt: Number(row.created_at)
  };
};

module.exports = {
  initDB,
  registerOrLoginUser,
  createQuiz,
  getQuiz,
  getUserQuizzes,
  deleteQuiz,
  addStudentHistory,
  getStudentHistory,
  getStudentHistoryDetail
};
