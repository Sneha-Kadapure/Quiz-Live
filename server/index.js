const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

// Initialize PostgreSQL Tables
db.initDB();

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// In-memory store for active sessions (Socket rooms)
const sessions = {};  // sessionCode -> session object

function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Auth helper middleware
function getUsername(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  return authHeader.substring(7).trim();
}

// ─── AUTHENTICATION ─────────────────────────────────────────────────────────

app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }
  
  try {
    const result = await db.registerOrLoginUser(username.trim(), password);
    if (result.success) {
      res.json(result);
    } else {
      res.status(401).json({ error: result.message });
    }
  } catch (err) {
    console.error("Auth error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── REST API ────────────────────────────────────────────────────────────────

// Create a quiz
app.post("/api/quizzes", async (req, res) => {
  const username = getUsername(req);
  if (!username) return res.status(401).json({ error: "Unauthorized" });

  const { title, questions } = req.body;
  if (!title || !questions) {
    return res.status(400).json({ error: "Quiz title and questions are required" });
  }

  const quizId = uuidv4();
  try {
    const quiz = await db.createQuiz(quizId, title, username, questions);
    res.json(quiz);
  } catch (err) {
    console.error("Create quiz error:", err);
    res.status(500).json({ error: "Failed to create quiz" });
  }
});

// Get a quiz
app.get("/api/quizzes/:quizId", async (req, res) => {
  try {
    const quiz = await db.getQuiz(req.params.quizId);
    if (!quiz) return res.status(404).json({ error: "Quiz not found" });
    res.json(quiz);
  } catch (err) {
    console.error("Get quiz error:", err);
    res.status(500).json({ error: "Failed to fetch quiz" });
  }
});

// List all quizzes for the authenticated host
app.get("/api/quizzes", async (req, res) => {
  const username = getUsername(req);
  if (!username) return res.status(401).json({ error: "Unauthorized" });

  try {
    const quizzesList = await db.getUserQuizzes(username);
    res.json(quizzesList);
  } catch (err) {
    console.error("List quizzes error:", err);
    res.status(500).json({ error: "Failed to fetch quizzes" });
  }
});

// Delete a quiz
app.delete("/api/quizzes/:quizId", async (req, res) => {
  const username = getUsername(req);
  if (!username) return res.status(401).json({ error: "Unauthorized" });

  try {
    const success = await db.deleteQuiz(req.params.quizId, username);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Quiz not found or unauthorized" });
    }
  } catch (err) {
    console.error("Delete quiz error:", err);
    res.status(500).json({ error: "Failed to delete quiz" });
  }
});

// Create a session for a quiz
app.post("/api/sessions", async (req, res) => {
  const { quizId } = req.body;
  try {
    const quiz = await db.getQuiz(quizId);
    if (!quiz) return res.status(404).json({ error: "Quiz not found" });

    const code = generateCode();
    sessions[code] = {
      code,
      quizId,
      quiz,
      state: "LOBBY",        // LOBBY | QUESTION_ACTIVE | ANSWER_REVEAL | LEADERBOARD | ENDED
      currentQuestionIndex: -1,
      participants: {},      // socketId -> { name, score, answers }
      answers: {},           // questionIndex -> { socketId -> { answer, time } }
      startedAt: null,
      questionStartedAt: null,
    };
    res.json({ code, quizId, title: quiz.title });
  } catch (err) {
    console.error("Create session error:", err);
    res.status(500).json({ error: "Failed to create session" });
  }
});

// Get session info
app.get("/api/sessions/:code", (req, res) => {
  const session = sessions[req.params.code.toUpperCase()];
  if (!session) return res.status(404).json({ error: "Session not found" });
  res.json({
    code: session.code,
    state: session.state,
    title: session.quiz.title,
    participantCount: Object.keys(session.participants).length,
  });
});

// ─── STUDENT HISTORY API ─────────────────────────────────────────────────────

// Get all quiz history for a student name
app.get("/api/student/history", async (req, res) => {
  const { name } = req.query;
  if (!name) return res.status(400).json({ error: "Student name is required" });
  try {
    const history = await db.getStudentHistory(name.trim());
    res.json(history);
  } catch (err) {
    console.error("Get student history error:", err);
    res.status(500).json({ error: "Failed to fetch student history" });
  }
});

// Get specific history detail by ID
app.get("/api/student/history/:historyId", async (req, res) => {
  try {
    const detail = await db.getStudentHistoryDetail(req.params.historyId);
    if (!detail) return res.status(404).json({ error: "History record not found" });
    res.json(detail);
  } catch (err) {
    console.error("Get history details error:", err);
    res.status(500).json({ error: "Failed to fetch history details" });
  }
});

// ─── SOCKET.IO ───────────────────────────────────────────────────────────────

io.on("connection", (socket) => {
  // console.log("Socket connected:", socket.id);

  // HOST joins session room
  socket.on("host:join", ({ code }) => {
    const session = sessions[code];
    if (!session) return socket.emit("error", { message: "Session not found" });
    socket.join(code);
    socket.data.role = "host";
    socket.data.code = code;
    socket.emit("host:joined", {
      code,
      quiz: session.quiz,
      state: session.state,
      participants: Object.values(session.participants),
    });
    // console.log(`Host joined session ${code}`);
  });

  // PARTICIPANT joins session
  socket.on("participant:join", ({ code, name }) => {
    const session = sessions[code];
    if (!session) return socket.emit("error", { message: "Session not found" });
    if (session.state === "ENDED") return socket.emit("error", { message: "Session has ended" });

    session.participants[socket.id] = { id: socket.id, name, score: 0, answers: [] };
    socket.join(code);
    socket.data.role = "participant";
    socket.data.code = code;
    socket.data.name = name;

    socket.emit("participant:joined", {
      code,
      title: session.quiz.title,
      state: session.state,
      totalQuestions: session.quiz.questions.length,
    });

    // Notify host and all in room
    io.to(code).emit("session:participants_updated", {
      participants: Object.values(session.participants),
    });
    // console.log(`${name} joined session ${code}`);
  });

  // HOST starts the quiz (moves from LOBBY to first question)
  socket.on("host:start", ({ code }) => {
    const session = sessions[code];
    if (!session || session.state !== "LOBBY") return;
    session.state = "QUESTION_ACTIVE";
    session.currentQuestionIndex = 0;
    session.startedAt = Date.now();
    session.questionStartedAt = Date.now();
    session.answers[0] = {};

    const question = session.quiz.questions[0];
    io.to(code).emit("session:state_change", {
      state: "QUESTION_ACTIVE",
      questionIndex: 0,
      totalQuestions: session.quiz.questions.length,
      question: {
        text: question.text,
        type: question.type,
        options: question.options || [],
        timeLimit: question.timeLimit || 30,
      },
    });
  });

  // HOST moves to next question or reveal
  socket.on("host:next", async ({ code }) => {
    const session = sessions[code];
    if (!session) return;

    if (session.state === "QUESTION_ACTIVE") {
      // Reveal answers
      session.state = "ANSWER_REVEAL";
      const question = session.quiz.questions[session.currentQuestionIndex];
      const answerData = session.answers[session.currentQuestionIndex] || {};

      // Calculate scores
      Object.entries(answerData).forEach(([sid, { answer, timeTaken }]) => {
        if (session.participants[sid]) {
          const isCorrect =
            question.type === "mcq"
              ? answer === question.correctAnswer
              : true; // subjective always "correct" for demo
          if (isCorrect) {
            const timeBonus = Math.max(0, Math.floor((1 - timeTaken / ((question.timeLimit || 30) * 1000)) * 500));
            const points = 500 + timeBonus;
            session.participants[sid].score += points;
          }
        }
      });

      io.to(code).emit("session:state_change", {
        state: "ANSWER_REVEAL",
        questionIndex: session.currentQuestionIndex,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation || "",
        leaderboard: getLeaderboard(session),
      });
    } else if (session.state === "ANSWER_REVEAL") {
      const nextIndex = session.currentQuestionIndex + 1;
      if (nextIndex >= session.quiz.questions.length) {
        // End quiz
        session.state = "ENDED";

        // Save student history to database for all active participants
        const finalLeaderboard = getLeaderboard(session);
        
        for (const [sid, participant] of Object.entries(session.participants)) {
          // Compile answers
          const studentAnswers = session.quiz.questions.map((q, qi) => {
            const answerObj = session.answers[qi]?.[sid];
            const studentAnswer = answerObj ? answerObj.answer : "";
            const isCorrect = q.type === "mcq" ? (studentAnswer === q.correctAnswer) : true;
            return {
              questionText: q.text,
              type: q.type,
              options: q.options || [],
              studentAnswer,
              correctAnswer: q.correctAnswer || "",
              isCorrect
            };
          });

          const totalQuestions = session.quiz.questions.length;
          const correctCount = studentAnswers.filter(a => a.isCorrect).length;
          const historyId = uuidv4();

          try {
            await db.addStudentHistory(
              historyId,
              participant.name,
              session.code,
              session.quizId,
              session.quiz.title,
              participant.score,
              totalQuestions,
              correctCount,
              studentAnswers
            );

            // Send personalized review to participant
            const myRank = finalLeaderboard.find(p => p.name === participant.name)?.rank || 1;
            io.to(sid).emit("participant:ended", {
              historyId,
              review: studentAnswers,
              score: participant.score,
              rank: myRank
            });
          } catch (err) {
            console.error(`Failed to save student history for ${participant.name}:`, err);
          }
        }

        io.to(code).emit("session:state_change", {
          state: "ENDED",
          leaderboard: finalLeaderboard,
        });
      } else {
        // Next question
        session.state = "QUESTION_ACTIVE";
        session.currentQuestionIndex = nextIndex;
        session.questionStartedAt = Date.now();
        session.answers[nextIndex] = {};

        const question = session.quiz.questions[nextIndex];
        io.to(code).emit("session:state_change", {
          state: "QUESTION_ACTIVE",
          questionIndex: nextIndex,
          totalQuestions: session.quiz.questions.length,
          question: {
            text: question.text,
            type: question.type,
            options: question.options || [],
            timeLimit: question.timeLimit || 30,
          },
        });
      }
    }
  });

  // PARTICIPANT submits answer
  socket.on("participant:answer", ({ code, answer }) => {
    const session = sessions[code];
    if (!session || session.state !== "QUESTION_ACTIVE") return;

    const qi = session.currentQuestionIndex;
    if (!session.answers[qi]) session.answers[qi] = {};
    if (session.answers[qi][socket.id]) return; // already answered

    const timeTaken = Date.now() - session.questionStartedAt;
    session.answers[qi][socket.id] = { answer, timeTaken };

    socket.emit("participant:answer_received", { answer });

    // Tell host how many answered
    const answered = Object.keys(session.answers[qi]).length;
    const total = Object.keys(session.participants).length;
    io.to(code).emit("host:answer_count", { answered, total });
  });

  // Disconnect
  socket.on("disconnect", () => {
    const { role, code, name } = socket.data;
    if (role === "participant" && code && sessions[code]) {
      delete sessions[code].participants[socket.id];
      io.to(code).emit("session:participants_updated", {
        participants: Object.values(sessions[code].participants),
      });
      // console.log(`${name} left session ${code}`);
    }
  });
});

function getLeaderboard(session) {
  return Object.values(session.participants)
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ rank: i + 1, name: p.name, score: p.score }));
}

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`QuizLive server running on port ${PORT}`));
