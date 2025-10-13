import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const EmailVerification = ({ onLogin }) => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying'); // verifying, success, error, already_verified
  const [message, setMessage] = useState('');
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  useEffect(() => {
    verifyEmail();
  }, [token]);

  useEffect(() => {
    if (status === 'success' || status === 'already_verified') {
      const timer = setInterval(() => {
        setRedirectCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            navigate('/dashboard');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [status, navigate]);

  const verifyEmail = async () => {
    try {
      setStatus('verifying');
      
      const response = await axios.get(`${API}/auth/verify-email/${token}`);
      
      if (response.data.token && response.data.user) {
        // Save token and user
        localStorage.setItem('token', response.data.token);
        onLogin(response.data.user, response.data.token);
        
        setMessage(response.data.message);
        
        // Check if already verified
        if (response.data.message.includes('già verificata')) {
          setStatus('already_verified');
        } else {
          setStatus('success');
        }
      }
    } catch (err) {
      console.error('Errore verifica email:', err);
      setStatus('error');
      setMessage(err.response?.data?.detail || 'Errore durante la verifica dell\'email');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDE2YzAgMS4xLS45IDItMiAycy0yLS45LTItMiAuOS0yIDItMiAyIC45IDIgMm0tMiA2YzEuMSAwIDItLjkgMi0ycy0uOS0yLTItMi0yIC45LTIgMiAuOSAyIDIgMiIvPjwvZz48L2c+PC9zdmc+')] opacity-30"></div>
      
      <Card className="w-full max-w-md p-8 bg-white/95 backdrop-blur-sm shadow-2xl relative z-10">
        <div className="flex flex-col items-center space-y-6">
          {/* Icon */}
          <div className={`p-4 rounded-full shadow-lg ${
            status === 'verifying' ? 'bg-gradient-to-br from-blue-600 to-blue-700' :
            status === 'success' || status === 'already_verified' ? 'bg-gradient-to-br from-green-600 to-green-700' :
            'bg-gradient-to-br from-red-600 to-red-700'
          }`}>
            {status === 'verifying' && <Loader2 className="w-12 h-12 text-white animate-spin" />}
            {(status === 'success' || status === 'already_verified') && <CheckCircle className="w-12 h-12 text-white" />}
            {status === 'error' && <XCircle className="w-12 h-12 text-white" />}
          </div>

          {/* Title */}
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {status === 'verifying' && 'Verifica Email'}
              {status === 'success' && 'Email Verificata!'}
              {status === 'already_verified' && 'Email Già Verificata'}
              {status === 'error' && 'Errore Verifica'}
            </h1>
            <p className="text-gray-600">
              {status === 'verifying' && 'Verifica in corso...'}
              {(status === 'success' || status === 'already_verified') && 'Accesso effettuato con successo'}
              {status === 'error' && 'Si è verificato un problema'}
            </p>
          </div>

          {/* Status Content */}
          <div className="w-full py-8">
            {status === 'verifying' && (
              <div className="flex flex-col items-center space-y-4">
                <p className="text-gray-600 text-center">
                  Stiamo verificando il tuo indirizzo email...
                </p>
              </div>
            )}

            {(status === 'success' || status === 'already_verified') && (
              <div className="flex flex-col items-center space-y-4">
                <div className="w-full bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-green-800 text-center font-medium mb-2">
                    ✓ {message}
                  </p>
                  <p className="text-green-700 text-sm text-center">
                    Sarai reindirizzato alla dashboard tra {redirectCountdown} secondi...
                  </p>
                </div>
                
                <button
                  onClick={() => navigate('/dashboard')}
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors"
                >
                  Vai alla Dashboard Ora
                </button>
              </div>
            )}

            {status === 'error' && (
              <div className="flex flex-col items-center space-y-4">
                <div className="w-full bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800 text-center font-medium mb-2">
                    ✗ {message}
                  </p>
                  <p className="text-red-700 text-sm text-center">
                    Il link potrebbe essere scaduto o già utilizzato.
                  </p>
                </div>
                
                <button
                  onClick={() => navigate('/')}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors"
                >
                  Torna alla Home
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="w-full pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              🔒 Verifica sicura tramite link univoco
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default EmailVerification;
