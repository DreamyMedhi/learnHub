import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Auth from './pages/Auth'
import StudentDashboard from './pages/StudentDashboard'
import MentorDashboard from './pages/MentorDashboard'
import MentorStudentDetail from './pages/MentorStudentDetail'
import MentorAICoach from './pages/MentorAICoach'
import Courses from './pages/Courses'
import CourseDetail from './pages/CourseDetail'
import AICoach from './pages/AICoach'
import { Spinner } from './components/UI'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: '#f0efe9'
      }}>
        <Spinner />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return <Layout>{children}</Layout>
}

function DashboardRoute() {
  const { user } = useAuth()
  return user?.role === 'mentor' ? <MentorDashboard /> : <StudentDashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          {/* Public */}
          <Route path="/login" element={<Auth />} />

          {/* Shared */}
          <Route path="/dashboard" element={
            <PrivateRoute><DashboardRoute /></PrivateRoute>
          } />
          <Route path="/courses" element={
            <PrivateRoute><Courses /></PrivateRoute>
          } />
          <Route path="/courses/:id" element={
            <PrivateRoute><CourseDetail /></PrivateRoute>
          } />

          {/* Student only */}
          <Route path="/ai" element={
            <PrivateRoute><AICoach /></PrivateRoute>
          } />

          {/* Mentor only */}
          <Route path="/mentor-ai" element={
            <PrivateRoute><MentorAICoach /></PrivateRoute>
          } />
          <Route path="/mentor/student/:studentId" element={
            <PrivateRoute><MentorStudentDetail /></PrivateRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}