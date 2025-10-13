import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { ChefHat, Calculator, TrendingUp, Package, Shield } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const REDIRECT_URL = window.location.origin + '/dashboard';
const GOOGLE_AUTH_URL = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(REDIRECT_URL)}`;

const LandingPage = ({ onLogin }) => {
  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const response = await axios.post(`${API}${endpoint}`, formData);
      
      // Handle registration (no auto-login)
      if (!isLogin && response.data.message) {
        setError(''); // Clear any errors
        alert(`✅ ${response.data.message}\n\nControlla la tua casella di posta (${response.data.email}) per verificare il tuo account.`);
        setShowAuth(false);
        setIsLogin(true); // Switch to login mode
      } else {
        // Handle login (with token)
        onLogin(response.data.user, response.data.token);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Errore durante l\'autenticazione');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = GOOGLE_AUTH_URL;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Navigation */}
        <nav className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <ChefHat className="w-10 h-10 text-orange-600" />
              <span className="text-2xl font-bold text-gray-900">FoodCost Pro</span>
            </div>
            <Button 
              onClick={() => setShowAuth(true)}
              data-testid="nav-login-btn"
              className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg font-semibold"
            >
              Accedi
            </Button>
          </div>
        </nav>

        {/* Hero Content */}
        <div className="container mx-auto px-6 py-20">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-fade-in">
              <h1 className="text-6xl md:text-7xl font-bold text-gray-900 leading-tight">
                Controlla i costi.
                <span className="block gradient-text mt-2">Massimizza i profitti.</span>
              </h1>
              <p className="text-xl text-gray-700 leading-relaxed">
                Il sistema completo per calcolare il food cost delle tue ricette, gestire i menu e tenere sotto controllo i margini di profitto del tuo ristorante.
              </p>
              <div className="flex space-x-4">
                <Button 
                  onClick={() => setShowAuth(true)}
                  data-testid="hero-get-started-btn"
                  className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-4 text-lg rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all"
                >
                  Inizia Gratis
                </Button>
              </div>
            </div>

            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1622021142947-da7dedc7c39a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwxfHxyZXN0YXVyYW50JTIwa2l0Y2hlbnxlbnwwfHx8fDE3NjAyNzk3NTV8MA&ixlib=rb-4.1.0&q=85"
                alt="Professional kitchen"
                className="rounded-3xl shadow-2xl w-full h-auto"
              />
              <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-6 shadow-xl">
                <div className="flex items-center space-x-3">
                  <Calculator className="w-8 h-8 text-orange-600" />
                  <div>
                    <div className="text-2xl font-bold text-gray-900">€2.35</div>
                    <div className="text-sm text-gray-600">Costo per porzione</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Tutto ciò che ti serve</h2>
          <p className="text-xl text-gray-600">Strumenti professionali per gestire il tuo food cost</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <Card className="p-8 hover:shadow-xl transition-shadow">
            <Calculator className="w-12 h-12 text-orange-600 mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Calcolo Food Cost</h3>
            <p className="text-gray-600 leading-relaxed">
              Calcola automaticamente il costo per porzione e i margini di profitto ideali per ogni ricetta.
            </p>
          </Card>

          <Card className="p-8 hover:shadow-xl transition-shadow">
            <Package className="w-12 h-12 text-orange-600 mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Gestione Inventario</h3>
            <p className="text-gray-600 leading-relaxed">
              Monitora ingredienti, prezzi, fornitori e scorte in tempo reale per un controllo totale.
            </p>
          </Card>

          <Card className="p-8 hover:shadow-xl transition-shadow">
            <TrendingUp className="w-12 h-12 text-orange-600 mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Analisi Profitti</h3>
            <p className="text-gray-600 leading-relaxed">
              Visualizza suggerimenti di prezzo di vendita con diversi margini di profitto per massimizzare i guadagni.
            </p>
          </Card>
        </div>
      </div>

      {/* Auth Modal */}
      {showAuth && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md p-8 relative animate-fade-in">
            <button 
              onClick={() => setShowAuth(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              data-testid="close-auth-modal-btn"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {isLogin ? 'Accedi' : 'Registrati'}
              </h2>
              <p className="text-gray-600">Gestisci il tuo food cost come un professionista</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    required={!isLogin}
                    placeholder="Il tuo nome"
                    data-testid="name-input"
                    className="mt-1"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="nome@esempio.com"
                  data-testid="email-input"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                  data-testid="password-input"
                  className="mt-1"
                />
              </div>

              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm" data-testid="error-message">
                  {error}
                </div>
              )}

              <Button 
                type="submit" 
                disabled={loading}
                data-testid="submit-auth-btn"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-semibold"
              >
                {loading ? 'Caricamento...' : (isLogin ? 'Accedi' : 'Registrati')}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">oppure</span>
              </div>
            </div>

            <Button
              onClick={handleGoogleLogin}
              data-testid="google-login-btn"
              variant="outline"
              className="w-full border-2 py-3 rounded-lg font-semibold flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Continua con Google</span>
            </Button>

            <div className="text-center mt-4">
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                }}
                className="text-orange-600 hover:text-orange-700 font-medium"
                data-testid="toggle-auth-mode-btn"
              >
                {isLogin ? 'Non hai un account? Registrati' : 'Hai già un account? Accedi'}
              </button>
            </div>

            {/* Admin Access Link */}
            <div className="text-center mt-6 pt-4 border-t border-gray-200">
              <Link 
                to="/admin-login"
                className="text-xs text-gray-400 hover:text-gray-600 flex items-center justify-center space-x-1 transition-colors"
              >
                <Shield className="w-3 h-3" />
                <span>Accesso Amministratore</span>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default LandingPage;