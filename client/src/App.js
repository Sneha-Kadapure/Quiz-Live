import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateQuiz from './pages/CreateQuiz';
import HostDashboard from './pages/HostDashboard';
import JoinSession from './pages/JoinSession';
import ParticipantView from './pages/ParticipantView';
import StudentHistory from './pages/StudentHistory';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/create" element={<CreateQuiz />} />
        <Route path="/host/:code" element={<HostDashboard />} />
        <Route path="/join" element={<JoinSession />} />
        <Route path="/play/:code" element={<ParticipantView />} />
        <Route path="/student-history" element={<StudentHistory />} />
      </Routes>
    </BrowserRouter>
  );
}
