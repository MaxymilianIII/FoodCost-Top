import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Shield, Lock, User, AlertCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminLogin = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Verifica credenziali hardcoded
    if (username !== 'Mikitarian' || password !== 'Tottigol/1') {
      setError('Username o password non corretti');
      return;
    }

    setLoading(true);

    try {
      // Credenziali admin nel database
      const adminCredentials = {
        email: 'massimo@admin.it',
        password: 'Tottigol/1'
      };

      // Esegui login con le credenziali del database
      const response = await axios.post(`${API}/auth/login`, adminCredentials);
      
      if (response.data.token && response.data.user) {
        // Salva token e user
        localStorage.setItem('token', response.data.token);
        onLogin(response.data.user, response.data.token);
        
        // Reindirizza alla pagina admin
        navigate('/admin');
      }
    } catch (err) {
      console.error('Errore login admin:', err);
      setError(err.response?.data?.detail || 'Errore durante l\'accesso amministratore');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDE2YzAgMS4xLS45IDItMiAycy0yLS45LTItMiAuOS0yIDItMiAyIC45IDIgMm0tMiA2YzEuMSAwIDItLjkgMi0ycy0uOS0yLTItMi0yIC45LTIgMiAuOSAyIDIgMiIvPjwvZz48L2c+PC9zdmc+')] opacity-30"></div>
      
      <Card className="w-full max-w-md p-8 bg-white/95 backdrop-blur-sm shadow-2xl relative z-10">
        <div className="flex flex-col items-center space-y-6">
          {/* Logo/Icon */}
          <div className="p-4 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full shadow-lg">
            <Shield className="w-12 h-12 text-white" />
          </div>

          {/* Title */}
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Pannello Amministratore
            </h1>
            <p className="text-gray-600">
              Inserisci le tue credenziali per accedere
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="w-full space-y-4">
            {/* Username */}
            <div className="space-y-2">
              <Label htmlFor="username" className="text-gray-700 font-semibold">
                Username
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Inserisci username"
                  className="pl-10 h-12 border-2 border-gray-300 focus:border-purple-500"
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700 font-semibold">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Inserisci password"
                  className="pl-10 h-12 border-2 border-gray-300 focus:border-purple-500"
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border-2 border-red-300 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold text-lg shadow-lg"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Accesso in corso...</span>
                </div>
              ) : (
                'Accedi al Pannello'
              )}
            </Button>
          </form>

          {/* Back to Home */}
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="text-gray-600 hover:text-gray-900"
          >
            ← Torna alla Home
          </Button>
                <Loader2 className="w-16 h-16 text-purple-600 animate-spin" />
                <p className="text-gray-600 text-center">
                  Verifica credenziali amministratore...
                </p>
              </div>
            )}

            {status === 'success' && (
              <div className="flex flex-col items-center space-y-4">
                <div className="p-3 bg-green-100 rounded-full">
                  <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-green-700 font-semibold text-center">
                  ✓ Accesso autorizzato!
                </p>
                <p className="text-gray-600 text-sm text-center">
                  Reindirizzamento al pannello amministratore...
                </p>
              </div>
            )}

            {status === 'error' && (
              <div className="flex flex-col items-center space-y-4">
                <div className="p-3 bg-red-100 rounded-full">
                  <svg className="w-12 h-12 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <p className="text-red-700 font-semibold text-center">
                  Accesso negato
                </p>
                <p className="text-gray-600 text-sm text-center">
                  {error}
                </p>
                <p className="text-gray-500 text-xs text-center">
                  Reindirizzamento alla home...
                </p>
              </div>
            )}
          </div>

          {/* Security notice */}
          <div className="w-full pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              🔒 Accesso riservato agli amministratori di sistema
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AdminLogin;
