import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StoryProvider } from './context/StoryContext';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/Common/ProtectedRoute';

// Public Pages
import Home from './pages/Home';
import About from './pages/About';
import Login from './pages/Login';
import RegisterEnhanced from './pages/RegisterEnhanced';

// Shared Pages
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import NewsFeed from './pages/NewsFeed';
import Profile from './pages/Profile';
import ProfileEdit from './pages/ProfileEdit';
import Discover from './pages/Discover';
import Friends from './pages/Friends';
import Messages from './pages/Messages/Messages';
import Settings from './pages/Settings/Settings';
import Blacklist from './pages/Blacklist';
import VerifyEmployer from './pages/VerifyEmployer';

// Worker Pages
import WorkerDashboard from './pages/WorkerDashboard';
import Applications from './pages/Applications';

// Employer Pages
import EmployerDashboard from './pages/EmployerDashboard';
import EmployerProfile from "./pages/Employer/EmployerProfile";
import EmployerApplications from './pages/EmployerApplications';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';
import AdminJobs from './pages/Admin/AdminJobs';
import AdminReports from './pages/Admin/AdminReports';
import AdminActivityLog from './pages/Admin/AdminActivityLog';
import AdminAnalytics from './pages/Admin/AdminAnalytics';

const HomeRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Home />;
  
  // Strict role-based landing pages
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'employer') return <Navigate to="/employer/dashboard" replace />;
  return <Navigate to="/news" replace />; // Workers go to feed
};

function App() {
  return (
    <AuthProvider>
      <StoryProvider>
        <BrowserRouter>
          <Layout>
            <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/about" element={<About />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<RegisterEnhanced />} />
              
              {/* Shared Protected Routes (Any logged-in user) */}
              <Route path="/jobs" element={<Jobs />} />
              <Route path="/jobs/:id" element={<JobDetail />} />
              <Route path="/news" element={<ProtectedRoute><NewsFeed /></ProtectedRoute>} />
              <Route path="/profile/:userId" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/profile/edit" element={<ProtectedRoute><ProfileEdit /></ProtectedRoute>} />
              <Route path="/discover" element={<ProtectedRoute><Discover /></ProtectedRoute>} />
              <Route path="/friends" element={<ProtectedRoute><Friends /></ProtectedRoute>} />
              <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
              <Route path="/dashboard/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="/blacklist" element={<ProtectedRoute><Blacklist /></ProtectedRoute>} />
              <Route path="/verify" element={<ProtectedRoute><VerifyEmployer /></ProtectedRoute>} />

              {/* Worker Only Routes */}
              <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['worker', 'admin']}><WorkerDashboard /></ProtectedRoute>} />
              <Route path="/applications" element={<ProtectedRoute allowedRoles={['worker', 'admin']}><Applications /></ProtectedRoute>} />
              
              {/* Employer Only Routes */}
              <Route path="/employer/dashboard" element={<ProtectedRoute allowedRoles={['employer', 'admin']}><EmployerDashboard /></ProtectedRoute>} />
              <Route path="/employer/applications" element={<ProtectedRoute allowedRoles={['employer', 'admin']}><EmployerApplications /></ProtectedRoute>} />
              <Route path="/employer/profile" element={<ProtectedRoute allowedRoles={['employer', 'admin']}><EmployerProfile /></ProtectedRoute>} />

              {/* Admin Only Routes */}
              <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/jobs" element={<ProtectedRoute allowedRoles={['admin']}><AdminJobs /></ProtectedRoute>} />
              <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['admin']}><AdminReports /></ProtectedRoute>} />
              <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AdminAnalytics /></ProtectedRoute>} />
              <Route path="/admin/activity-log" element={<ProtectedRoute allowedRoles={['admin']}><AdminActivityLog /></ProtectedRoute>} />
              
              {/* 404 - Catch all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </StoryProvider>
    </AuthProvider>
  );
}

export default App;
