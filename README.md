# QuizLive 🎯
A real-time, embeddable quiz engine built for Commudle.

## Tech Stack
- **Frontend**: React + React Router
- **Backend**: Node.js + Express
- **Real-time**: Socket.IO
- **Styling**: Custom CSS (dark theme, Syne + DM Sans fonts)

## Project Structure
```
quizlive/
├── server/          # Node.js + Socket.IO backend
│   └── index.js     # All server logic
└── client/          # React frontend
    └── src/
        ├── pages/
        │   ├── Home.js            # Landing page
        │   ├── CreateQuiz.js      # Quiz builder
        │   ├── HostDashboard.js   # Host controls
        │   ├── JoinSession.js     # Join screen
        │   └── ParticipantView.js # Player screen
        └── socket.js              # Socket singleton
```

## Setup & Run

### 1. Start the backend server
```bash
cd server
npm install
npm run dev
# Server runs on http://localhost:4000
```

### 2. Start the React frontend
```bash
cd client
npm install
npm start
# App runs on http://localhost:3000
```

## How to Use

### As a Host:
1. Go to http://localhost:3000
2. Click "Create a Quiz"
3. Add your title and questions (MCQ or Subjective)
4. Click "Create Quiz & Launch Session"
5. Share the 6-digit session code with participants
6. Wait for players to join, then click "Start Quiz"
7. Control the flow: reveal answers, move to next question

### As a Participant:
1. Go to http://localhost:3000 (on any device on same network)
2. Click "Join a Session"
3. Enter your name and the 6-digit code
4. Answer questions as they appear in real-time

## Quiz State Machine
```
LOBBY → QUESTION_ACTIVE → ANSWER_REVEAL → [next question or] → ENDED
```

## Scoring
- Base: 500 points per correct answer
- Speed bonus: up to 500 extra points based on how fast you answer
- Subjective answers are accepted without auto-scoring (for demo)

## Embeddability
The module is designed to be plug-and-play:
```jsx
<QuizWidget quizId="abc123" role="host" userId={currentUser.id} />
```
