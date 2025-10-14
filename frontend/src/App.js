import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Ingredients from './pages/Ingredients';
import Recipes from './pages/Recipes';
import RecipeDetail from './pages/RecipeDetail';
import Menus from './pages/Menus';
import MenuDetail from './pages/MenuDetail';
import Sales from './pages/Sales';
import Admin from './pages/Admin';
import AdminLogin from './pages/AdminLogin';
import EmailVerification from './pages/EmailVerification';
import Subscription from './pages/Subscription';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for session_id in URL fragment
    const hash = window.location.hash;
    if (hash && hash.includes('session_id=')) {
      const sessionId = hash.split('session_id=')[1].split('&')[0];
      processSessionId(sessionId);
      return;
    }

    // Check existing session
    checkAuth();
  }, []);

  const processSessionId = async (sessionId) => {
    try {
      const response = await axios.post(`${API}/auth/session`, { session_id: sessionId }, {
        withCredentials: true
      });
      setUser(response.data.user);
      // Save token if provided (for consistency with regular login)
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (error) {
      console.error('Error processing session:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/auth/me`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setUser(response.data);
    } catch (error) {
      console.error('Not authenticated');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (userData, token) => {
    setUser(userData);
    if (token) {
      localStorage.setItem('token', token);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
      localStorage.removeItem('token');
      setUser(null);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-100">
        <div className="text-xl text-orange-700">Caricamento...</div>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route 
            path="/" 
            element={user ? <Navigate to="/dashboard" /> : <LandingPage onLogin={handleLogin} />} 
          />
          <Route 
            path="/admin-login" 
            element={<AdminLogin onLogin={handleLogin} />} 
          />
          <Route 
            path="/verify-email/:token" 
            element={<EmailVerification onLogin={handleLogin} />} 
          />
          <Route 
            path="/dashboard" 
            element={user ? <Dashboard user={user} onLogout={handleLogout} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/ingredients" 
            element={user ? <Ingredients user={user} onLogout={handleLogout} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/recipes" 
            element={user ? <Recipes user={user} onLogout={handleLogout} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/recipes/:id" 
            element={user ? <RecipeDetail user={user} onLogout={handleLogout} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/menus" 
            element={user?.is_admin ? <Menus user={user} onLogout={handleLogout} /> : <Navigate to="/dashboard" />} 
          />
          <Route 
            path="/menus/:id" 
            element={user?.is_admin ? <MenuDetail user={user} onLogout={handleLogout} /> : <Navigate to="/dashboard" />} 
          />
          <Route 
            path="/sales" 
            element={user?.is_admin ? <Sales user={user} onLogout={handleLogout} /> : <Navigate to="/dashboard" />} 
          />
          <Route 
            path="/subscription" 
            element={user ? <Subscription user={user} onLogout={handleLogout} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/admin" 
            element={user ? <Admin user={user} onLogout={handleLogout} /> : <Navigate to="/" />} 
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;