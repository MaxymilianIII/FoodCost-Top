import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChefHat, LayoutDashboard, Package, BookOpen, LogOut, Shield, MenuSquare, TrendingUp, CreditCard, Lock } from 'lucide-react';
import { Button } from './ui/button';
import { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Layout = ({ user, onLogout, children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [hasAccess, setHasAccess] = useState(true);
  const [hasGoldAccess, setHasGoldAccess] = useState(false);
  const [trialDaysRemaining, setTrialDaysRemaining] = useState(null);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/subscription/status`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setHasAccess(response.data.has_access);
      setHasGoldAccess(response.data.has_gold_access);
      
      // Calculate trial days remaining if trial is active
      if (response.data.trial_active) {
        const trialEnd = new Date(response.data.trial_end_date);
        const now = new Date();
        const days = Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24));
        setTrialDaysRemaining(days);
      }
    } catch (error) {
      console.error('Error checking access:', error);
    }
  };

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, requiresAccess: true },
    { name: 'Ingredienti', href: '/ingredients', icon: Package, requiresAccess: true },
    { name: 'Ricette', href: '/recipes', icon: BookOpen, requiresAccess: true },
    { name: 'Abbonamento', href: '/subscription', icon: CreditCard, requiresAccess: false },
  ];

  // Add admin-only sections if user is admin
  if (user?.is_admin) {
    navigation.push(
      { name: 'Menu', href: '/menus', icon: MenuSquare, requiresAccess: false, adminOnly: true },
      { name: 'Vendite', href: '/sales', icon: TrendingUp, requiresAccess: false, adminOnly: true },
      { name: 'Admin', href: '/admin', icon: Shield, requiresAccess: false, adminOnly: true }
    );
  }

  const handleNavClick = (e, item) => {
    if (item.requiresAccess && !hasAccess && !user?.is_admin) {
      e.preventDefault();
      alert('Il tuo periodo di prova è scaduto. Attiva l\'abbonamento per continuare ad utilizzare questa funzionalità.');
      navigate('/subscription');
      return;
    }
    
    if (item.requiresGold && !hasGoldAccess) {
      e.preventDefault();
      alert('Questa funzionalità è disponibile solo con il Piano Gold. Aggiorna il tuo abbonamento per accedere.');
      navigate('/subscription');
      return;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-xl z-10">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center space-x-3 p-6 border-b">
            <ChefHat className="w-8 h-8 text-orange-600" />
            <span className="text-xl font-bold text-gray-900">FoodCost Pro</span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
              const isDisabledBase = item.requiresAccess && !hasAccess && !user?.is_admin;
              const isDisabledGold = item.requiresGold && !hasGoldAccess;
              const isDisabled = isDisabledBase || isDisabledGold;
              
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  data-testid={`nav-${item.name.toLowerCase()}`}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all relative ${
                    item.adminOnly
                      ? isActive
                        ? 'bg-purple-100 text-purple-700 font-semibold border-2 border-purple-300'
                        : 'text-purple-600 hover:bg-purple-50 border-2 border-purple-200'
                      : isDisabled
                      ? 'opacity-50 cursor-not-allowed bg-gray-100 text-gray-400'
                      : isActive
                      ? 'bg-orange-100 text-orange-700 font-semibold'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.name}</span>
                  {item.adminOnly && (
                    <span className="ml-auto text-xs bg-purple-600 text-white px-2 py-1 rounded font-semibold">
                      Admin
                    </span>
                  )}
                  {item.requiresGold && (
                    <span className="ml-auto text-xs bg-amber-400 text-amber-900 px-2 py-1 rounded font-semibold">
                      Piano Gold
                    </span>
                  )}
                  {isDisabled && !item.requiresGold && !item.adminOnly && (
                    <Lock className="w-4 h-4 ml-auto" />
                  )}
                </Link>
              );
            })}
          </nav>
          
          {/* Trial Warning Banner */}
          {trialDaysRemaining !== null && trialDaysRemaining <= 7 && !user?.is_admin && (
            <div className="mx-4 mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs text-amber-800 font-semibold">
                ⚠️ Prova: {trialDaysRemaining} {trialDaysRemaining === 1 ? 'giorno' : 'giorni'} rimasti
              </p>
              <Link to="/subscription" className="text-xs text-amber-700 underline">
                Attiva abbonamento
              </Link>
            </div>
          )}

          {/* User section */}
          <div className="p-4 border-t">
            <div className="flex items-center space-x-3 mb-3">
              {user.picture ? (
                <img src={user.picture} alt={user.name} className="w-10 h-10 rounded-full" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-orange-600 flex items-center justify-center text-white font-semibold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex-1">
                <div className="font-semibold text-gray-900 text-sm">{user.name}</div>
                <div className="text-xs text-gray-500 truncate">{user.email}</div>
              </div>
            </div>
            <Button
              onClick={onLogout}
              data-testid="logout-btn"
              variant="outline"
              className="w-full flex items-center justify-center space-x-2 text-red-600 border-red-300 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              <span>Esci</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64 p-8">
        {children}
      </div>
    </div>
  );
};

export default Layout;