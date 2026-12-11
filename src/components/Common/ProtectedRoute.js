import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;
  }

  // 1. If not logged in, kick to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 2. If allowedRoles is defined, check if user's role is in the list
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect based on their actual role so they aren't stuck
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'employer') return <Navigate to="/employer/dashboard" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  // 3. Authorized
  return children;
};

export default ProtectedRoute;
