import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useState, useEffect } from 'react'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import GSAPPageTransition from './components/ui/GSAPPageTransition'

import CinematicLandingPage from './pages/CinematicLandingPage'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

import AdminDashboard from './pages/admin/AdminDashboard'
import TeacherDashboard from './pages/teacher/TeacherDashboard'
import QuestionPapers from './pages/teacher/QuestionPapers'
import QuestionPaperDetail from './pages/teacher/QuestionPaperDetail'
import AnswerSheets from './pages/teacher/AnswerSheets'
import Results from './pages/teacher/Results'
import AIEvaluation from './pages/teacher/AIEvaluation'
import Reports from './pages/teacher/Reports'
import Analytics from './pages/teacher/Analytics'
import Settings from './pages/teacher/Settings'
import QuestionBank from './pages/teacher/QuestionBank'
import StudentDashboard from './pages/student/StudentDashboard'
import ClassRoster from './pages/teacher/ClassRoster'
import StudentAssignments from './pages/student/StudentAssignments'
import StudentReportCard from './pages/student/StudentReportCard'
import TeacherAssignments from './pages/teacher/TeacherAssignments'
import TeacherTermResults from './pages/teacher/TeacherTermResults'
import ParentDashboard from './pages/parent/ParentDashboard'
import AdaptiveQuizzes from './pages/student/AdaptiveQuizzes'
import OnlineExamProctoring from './pages/student/OnlineExamProctoring'
import VivaVoiceBuddy from './pages/student/VivaVoiceBuddy'
import ARExamViewer from './pages/student/ARExamViewer'
import QuestionGenerator from './pages/teacher/QuestionGenerator'
import BatchUploadPage from './pages/BatchUploadPage'
import EvaluationResultsPage from './pages/EvaluationResultsPage'
import PlagiarismDashboard from './pages/PlagiarismDashboard'
import AnalyticsDashboard from './pages/AnalyticsDashboard'
import PublicVerifyReport from './pages/PublicVerifyReport'

function DashboardLayout() {
  return (
    <Layout>
      <GSAPPageTransition>
        <Outlet />
      </GSAPPageTransition>
    </Layout>
  )
}

export default function App() {
  const [idleWarning, setIdleWarning] = useState(false)

  useEffect(() => {
    let timeoutId: number;
    let warningId: number;
    
    const resetTimer = () => {
      setIdleWarning(false);
      clearTimeout(timeoutId);
      clearTimeout(warningId);
      
      // 13 minutes warning (780000ms)
      warningId = window.setTimeout(() => setIdleWarning(true), 780000);
      
      // 15 minutes clear (900000ms)
      timeoutId = window.setTimeout(() => {
        localStorage.clear();
        window.location.href = '/';
      }, 900000);
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('click', resetTimer);
    window.addEventListener('scroll', resetTimer);
    
    resetTimer();
    
    return () => {
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      window.removeEventListener('click', resetTimer);
      window.removeEventListener('scroll', resetTimer);
      clearTimeout(timeoutId);
      clearTimeout(warningId);
    };
  }, []);

  return (
    <>
      {idleWarning && (
        <div className="fixed bottom-0 left-0 w-full bg-red-600/90 text-white text-center py-2 z-50 font-bold backdrop-blur-md">
          ⚠️ Session expires in 2 minutes due to inactivity. Move mouse to stay logged in.
        </div>
      )}
    <Routes>
      <Route path="/" element={<CinematicLandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-report/:hash" element={<PublicVerifyReport />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="teachers" element={<AdminDashboard />} />
        <Route path="reports" element={<AdminDashboard />} />
        <Route path="classes" element={<AdminDashboard />} />
        <Route path="audits" element={<AdminDashboard />} />
      </Route>

      <Route
        path="/teacher"
        element={
          <ProtectedRoute role="teacher">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TeacherDashboard />} />
        <Route path="class-roster" element={<ClassRoster />} />
        <Route path="question-papers" element={<QuestionPapers />} />
        <Route path="question-papers/:paperId" element={<QuestionPaperDetail />} />
        <Route path="batch-upload" element={<BatchUploadPage />} />
        <Route path="answer-sheets" element={<AnswerSheets />} />
        <Route path="results" element={<Results />} />
        <Route path="evaluation-results/:id" element={<EvaluationResultsPage />} />
        <Route path="plagiarism-dashboard" element={<PlagiarismDashboard />} />
        <Route path="analytics-dashboard" element={<AnalyticsDashboard />} />
        <Route path="ai-evaluation" element={<AIEvaluation />} />
        <Route path="reports" element={<Reports />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
        <Route path="question-bank" element={<QuestionBank />} />
        <Route path="assignments" element={<TeacherAssignments />} />
        <Route path="term-results" element={<TeacherTermResults />} />
        <Route path="question-generator" element={<QuestionGenerator />} />
      </Route>

      <Route
        path="/student"
        element={
          <ProtectedRoute role="student">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="assignments" element={<StudentAssignments />} />
        <Route path="report-card" element={<StudentReportCard />} />
        <Route path="quizzes" element={<AdaptiveQuizzes />} />
        <Route path="proctoring" element={<OnlineExamProctoring />} />
        <Route path="viva-buddy" element={<VivaVoiceBuddy />} />
        <Route path="ar-exam" element={<ARExamViewer />} />
      </Route>

      <Route
        path="/parent"
        element={
          <ProtectedRoute role="parent">
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ParentDashboard />} />
        <Route path="dashboard" element={<ParentDashboard />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  )
}




