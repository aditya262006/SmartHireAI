import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import InterviewSetup from './pages/InterviewSetup';
import SystemCheck from './pages/SystemCheck';
import InterviewRoom from './pages/InterviewRoom';
import Report from './pages/Report';

// Generate a random anonymous session ID if one doesn't exist
// This replaces JWT authentication so users don't need to log in
if (!localStorage.getItem('anonymousSessionId')) {
  localStorage.setItem('anonymousSessionId', crypto.randomUUID());
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
        <Routes>
          <Route path="/" element={<InterviewSetup />} />
          <Route path="/system-check/:sessionId" element={<SystemCheck />} />
          <Route path="/interview/:sessionId" element={<InterviewRoom />} />
          <Route path="/report/:sessionId" element={<Report />} />
          
          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
