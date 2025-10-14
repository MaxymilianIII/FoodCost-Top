import { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, Calendar, AlertCircle } from 'lucide-react';
import { Card } from './ui/card';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SubscriptionBanner = () => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/subscription/status`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setStatus(response.data);
    } catch (error) {
      console.error('Error fetching subscription status:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !status || status.is_admin) {
    return null; // Don't show banner for admins or while loading
  }

  // Calculate urgency level
  const isUrgent = status.days_remaining <= 7;
  const isCritical = status.days_remaining <= 3;

  // Trial active
  if (status.trial_active && !status.subscription_active) {
    return (
      <Card 
        className={`p-4 mb-6 cursor-pointer transition-all ${
          isCritical 
            ? 'bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-400 hover:shadow-lg' 
            : isUrgent 
            ? 'bg-gradient-to-r from-amber-50 to-amber-100 border-2 border-amber-400 hover:shadow-lg'
            : 'bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-300 hover:shadow-md'
        }`}
        onClick={() => navigate('/subscription')}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {isCritical ? (
              <AlertCircle className="w-6 h-6 text-red-600" />
            ) : (
              <Clock className="w-6 h-6 text-blue-600" />
            )}
            <div>
              <p className={`font-bold ${
                isCritical ? 'text-red-900' : isUrgent ? 'text-amber-900' : 'text-blue-900'
              }`}>
                {isCritical ? '⚠️ Periodo di Prova in Scadenza!' : isUrgent ? '⏰ Periodo di Prova' : '🎁 Periodo di Prova Attivo'}
              </p>
              <p className={`text-sm ${
                isCritical ? 'text-red-700' : isUrgent ? 'text-amber-700' : 'text-blue-700'
              }`}>
                Ti rimangono <strong>{status.days_remaining} {status.days_remaining === 1 ? 'giorno' : 'giorni'}</strong>
                {' '}· Scadenza: {new Date(status.trial_end_date).toLocaleDateString('it-IT')}
              </p>
            </div>
          </div>
          <div className={`px-4 py-2 rounded-lg font-semibold text-sm ${
            isCritical 
              ? 'bg-red-600 text-white' 
              : isUrgent 
              ? 'bg-amber-600 text-white'
              : 'bg-blue-600 text-white'
          }`}>
            Attiva Abbonamento →
          </div>
        </div>
      </Card>
    );
  }

  // Subscription active
  if (status.subscription_active) {
    const isRenewalSoon = status.days_remaining <= 7;
    
    return (
      <Card 
        className={`p-4 mb-6 ${
          isRenewalSoon 
            ? 'bg-gradient-to-r from-green-50 to-emerald-100 border-2 border-green-300'
            : 'bg-gradient-to-r from-slate-50 to-gray-100 border-2 border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Calendar className={`w-6 h-6 ${isRenewalSoon ? 'text-green-600' : 'text-slate-600'}`} />
            <div>
              <p className={`font-bold ${isRenewalSoon ? 'text-green-900' : 'text-slate-900'}`}>
                ✓ Piano Silver Attivo {status.subscription_billing === 'yearly' ? '(Annuale)' : '(Mensile)'}
              </p>
              <p className={`text-sm ${isRenewalSoon ? 'text-green-700' : 'text-slate-700'}`}>
                Rinnovo tra <strong>{status.days_remaining} {status.days_remaining === 1 ? 'giorno' : 'giorni'}</strong>
                {' '}· {new Date(status.subscription_expires_at).toLocaleDateString('it-IT')}
              </p>
            </div>
          </div>
          <div className={`px-4 py-2 rounded-lg text-sm font-semibold ${
            isRenewalSoon ? 'bg-green-600 text-white' : 'bg-slate-600 text-white'
          }`}>
            {status.subscription_billing === 'yearly' ? '€190/anno' : '€19/mese'}
          </div>
        </div>
      </Card>
    );
  }

  // Trial expired, no subscription
  return (
    <Card 
      className="p-4 mb-6 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-400 cursor-pointer hover:shadow-lg transition-all"
      onClick={() => navigate('/subscription')}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <AlertCircle className="w-6 h-6 text-red-600" />
          <div>
            <p className="font-bold text-red-900">❌ Periodo di Prova Scaduto</p>
            <p className="text-sm text-red-700">
              Attiva l'abbonamento per continuare ad utilizzare FoodCost Pro
            </p>
          </div>
        </div>
        <div className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold text-sm">
          Attiva Ora →
        </div>
      </div>
    </Card>
  );
};

export default SubscriptionBanner;
