// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { RefreshProvider } from "./context/RefreshContext";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import ArchivedClasses from "./pages/ArchivedClasses";
import ProtectedRoute from "./components/ProtectedRoute";
import SettingsPage from "./pages/Settings";
import ClassLayout from "./pages/ClassLayout/ClassLayout";
import ClassworkDetail from "./pages/ClassworkDetail";
import UnifiedQuizExamDetail from './pages/QuizExamDetail'; // ✅ Fixed import name
import TermsPage from "./pages/TermsPage";
import QuizExamForm from "./pages/QuizExamForm";
import AdminDashboard from "./pages/AdminDashboard";
import TakeQuizExam from "./pages/TakeQuizExam";
import StudentArchivedClasses from "./pages/StudentArchivedClasses";

export default function App() {
  return (
    <AuthProvider>
      <RefreshProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Teacher Dashboard */}
            <Route
              path="/teacher-dashboard"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherDashboard />
                </ProtectedRoute>
              }
            />

            {/* Student Dashboard */}
            <Route
              path="/student-dashboard"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

            {/* Settings */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Archived Classes - Teacher */}
            <Route
              path="/archive-class"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <ArchivedClasses />
                </ProtectedRoute>
              }
            />

            {/* Archived Classes - Student */}
            <Route
              path="/student-archived"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentArchivedClasses />
                </ProtectedRoute>
              }
            />

            {/* Class Pages */}
            <Route
              path="/class/:classId"
              element={
                <ProtectedRoute>
                  <ClassLayout />
                </ProtectedRoute>
              }
            />

            {/* Classwork Detail (Assignments) */}
            <Route
              path="/classwork/:classworkId"
              element={
                <ProtectedRoute>
                  <ClassworkDetail />
                </ProtectedRoute>
              }
            />

            {/* Quiz & Exam Creation */}
            <Route
              path="/class/:classId/quiz/new"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <QuizExamForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/class/:classId/exam/new"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <QuizExamForm />
                </ProtectedRoute>
              }
            />

            {/* Quiz & Exam Detail */}
            <Route
              path="/class/:classId/quiz/:quizId"
              element={
                <ProtectedRoute>
                  <UnifiedQuizExamDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/class/:classId/exam/:quizId"
              element={
                <ProtectedRoute>
                  <UnifiedQuizExamDetail />
                </ProtectedRoute>
              }
            />

            {/* Quiz & Exam Taking */}
            <Route
              path="/class/:classId/quiz/:quizId/take"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <TakeQuizExam />
                </ProtectedRoute>
              }
            />
            <Route
              path="/class/:classId/exam/:quizId/take"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <TakeQuizExam />
                </ProtectedRoute>
              }
            />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </RefreshProvider>
    </AuthProvider>
  );
}