import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Check, Clock, CreditCard } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Subscription = ({ user, onLogout }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);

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

  const handleActivate = async () => {
    if (!window.confirm('Confermi l\'attivazione dell\'abbonamento mensile a €9,00?')) {
      return;
    }

    setActivating(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/subscription/activate`, {}, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      
      alert('✅ Abbonamento attivato con successo!');
      await fetchStatus();
    } catch (error) {
      console.error('Error activating subscription:', error);
      alert('Errore nell\'attivazione dell\'abbonamento. Riprova.');
    } finally {
      setActivating(false);
    }
  };

  if (loading) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-xl text-gray-600">Caricamento...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Abbonamento</h1>
          <p className="text-gray-600">Gestisci il tuo abbonamento a FoodCost Pro</p>
        </div>

        {/* Current Status */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Stato Attuale</h2>
          
          {status?.has_access ? (
            <div className="space-y-4">
              {status.trial_active && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <Clock className="w-6 h-6 text-blue-600 mt-1" />
                    <div>
                      <h3 className="font-semibold text-blue-900">Periodo di Prova Attivo</h3>
                      <p className="text-blue-700">
                        Ti rimangono <strong>{status.days_remaining} giorni</strong> di prova gratuita.
                      </p>
                      <p className="text-sm text-blue-600 mt-1">
                        Scadenza: {new Date(status.trial_end_date).toLocaleDateString('it-IT')}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {status.subscription_active && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <Check className="w-6 h-6 text-green-600 mt-1" />
                    <div>
                      <h3 className="font-semibold text-green-900">Abbonamento Attivo</h3>
                      <p className="text-green-700">
                        Il tuo abbonamento è attivo. Ti rimangono <strong>{status.days_remaining} giorni</strong>.
                      </p>
                      {status.subscription_expires_at && (
                        <p className="text-sm text-green-600 mt-1">
                          Rinnovo: {new Date(status.subscription_expires_at).toLocaleDateString('it-IT')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {status.is_admin && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <Check className="w-6 h-6 text-purple-600 mt-1" />
                    <div>
                      <h3 className="font-semibold text-purple-900">Account Amministratore</h3>
                      <p className="text-purple-700">
                        Hai accesso completo illimitato a tutte le funzionalità.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Clock className="w-6 h-6 text-amber-600 mt-1" />
                <div>
                  <h3 className="font-semibold text-amber-900">Periodo di Prova Scaduto</h3>
                  <p className="text-amber-700">
                    Il tuo periodo di prova è terminato. Attiva l'abbonamento per continuare ad utilizzare FoodCost Pro.
                  </p>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Pricing */}
        {!status?.subscription_active && !status?.is_admin && (
          <Card className="p-8 bg-gradient-to-br from-orange-50 to-amber-50 border-2 border-orange-200">
            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Piano Mensile</h2>
              <p className="text-gray-600">Accesso completo a tutte le funzionalità</p>
            </div>

            <div className="text-center mb-8">
              <div className="text-5xl font-bold text-orange-600 mb-2">
                €9,00
                <span className="text-2xl text-gray-600 font-normal">/mese</span>
              </div>
            </div>

            <div className="space-y-3 mb-8">
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">Gestione illimitata ingredienti</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">Gestione illimitata ricette</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">Calcolo automatico food cost</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">Dashboard con statistiche</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">Caricamento massivo dati</span>
              </div>
            </div>

            <Button
              onClick={handleActivate}
              disabled={activating}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 text-lg font-semibold flex items-center justify-center space-x-2"
            >
              <CreditCard className="w-6 h-6" />
              <span>{activating ? 'Attivazione...' : 'Attiva Abbonamento'}</span>
            </Button>

            <p className="text-center text-sm text-gray-500 mt-4">
              Nota: Questo è un pagamento simulato per demo. In produzione sarà integrato un gateway di pagamento reale.
            </p>
          </Card>
        )}

        {/* Features Note */}
        <Card className="p-6 bg-gray-50">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Nota sulle Funzionalità</h3>
          <div className="space-y-2 text-gray-700">
            <p>• Le sezioni <strong>Menu</strong> e <strong>Vendite</strong> sono funzionalità premium attualmente in sviluppo.</p>
            <p>• Tutte le altre funzionalità sono incluse nell'abbonamento mensile.</p>
            <p>• L'abbonamento si rinnova automaticamente ogni 30 giorni.</p>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Subscription;
