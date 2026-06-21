import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import ExamConfirm from './pages/ExamConfirm';
import Exam from './pages/Exam';
import Result from './pages/Result';
import ScoreQuery from './pages/ScoreQuery';
import PracticalUpload from './pages/PracticalUpload';
import ExamStatus from './pages/ExamStatus';
import ScoreDetail from './pages/ScoreDetail';
import ExamClosure from './pages/ExamClosure';
import ScoreTranscript from './pages/ScoreTranscript';
import Help from './pages/Help';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AccessibilityToolbar from './components/AccessibilityToolbar';

export default function App() {
  return (
    <>
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/confirm" element={<ExamConfirm />} />
      <Route path="/exam" element={<Exam />} />
      <Route path="/result" element={<Result />} />
      <Route path="/practical" element={<PracticalUpload />} />
      <Route path="/status" element={<ExamStatus />} />
      <Route path="/score" element={<ScoreQuery />} />
      <Route path="/score/detail" element={<ScoreDetail />} />
      <Route path="/closure" element={<ExamClosure />} />
      <Route path="/transcript" element={<ScoreTranscript />} />
      <Route path="/help" element={<Help />} />
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <AccessibilityToolbar />
    </>
  );
}
