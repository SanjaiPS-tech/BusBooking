import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BookingFlowPage from './pages/BookingFlowPage';
import PassengerDashboard from './pages/PassengerDashboard';
import DriverDashboard from './pages/DriverDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { apiRequest } from './api/api';

function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('busbooking_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const token = localStorage.getItem('busbooking_token');
    if (!token) return;

    apiRequest('/auth/profile')
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          localStorage.setItem('busbooking_user', JSON.stringify(data.user));
        }
      })
      .catch(() => {
        localStorage.removeItem('busbooking_token');
        localStorage.removeItem('busbooking_user');
        setUser(null);
      });
  }, []);

  const handleLogin = (loggedInUser, token) => {
    localStorage.setItem('busbooking_token', token);
    localStorage.setItem('busbooking_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('busbooking_token');
    localStorage.removeItem('busbooking_user');
    setUser(null);
  };

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-slate-50">
        <Navbar user={user} onLogout={handleLogout} />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage user={user} />} />
            <Route path="/login" element={<LoginPage defaultRole="passenger" onLogin={handleLogin} />} />
            <Route path="/login/passenger" element={<LoginPage defaultRole="passenger" onLogin={handleLogin} />} />
            <Route path="/login/driver" element={<LoginPage defaultRole="driver" onLogin={handleLogin} />} />
            <Route path="/login/admin" element={<LoginPage defaultRole="admin" onLogin={handleLogin} />} />
            <Route path="/register" element={<RegisterPage onLogin={handleLogin} />} />

            <Route
              path="/book/:scheduleId"
              element={
                <ProtectedRoute user={user} allowedRoles={['passenger', 'admin']}>
                  <BookingFlowPage user={user} mode="schedule" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pay/:bookingId"
              element={
                <ProtectedRoute user={user} allowedRoles={['passenger', 'admin']}>
                  <BookingFlowPage user={user} mode="payment" />
                </ProtectedRoute>
              }
            />

            <Route
              path="/passenger/dashboard"
              element={
                <ProtectedRoute user={user} allowedRoles={['passenger']}>
                  <PassengerDashboard user={user} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver/dashboard"
              element={
                <ProtectedRoute user={user} allowedRoles={['driver']}>
                  <DriverDashboard user={user} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute user={user} allowedRoles={['admin']}>
                  <AdminDashboard user={user} />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;

