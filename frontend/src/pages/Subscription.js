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

  const handleActivate = async (plan, billing) => {
    const prices = {
      'base-monthly': '€19,00/mese',
      'base-yearly': '€190,00/anno',
      'gold-monthly': '€48,00/mese',
      'gold-yearly': '€480,00/anno'
    };
    
    const priceKey = `${plan}-${billing}`;
    const planName = 'Piano Silver';
    const billingType = billing === 'monthly' ? 'Mensile' : 'Annuale';
    
    if (!window.confirm(`Confermi l'attivazione del ${planName} ${billingType} a ${prices[priceKey]}?`)) {
      return;
    }

    setActivating(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API}/subscription/activate`, {
        plan: plan,
        billing: billing
      }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      
      alert(`✅ ${planName} ${billingType} attivato con successo!\nPrezzo: €${response.data.price}`);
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
                <div className={`border rounded-lg p-4 ${
                  status.subscription_plan === 'gold' 
                    ? 'bg-amber-50 border-amber-200' 
                    : 'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-start space-x-3">
                    <Check className={`w-6 h-6 mt-1 ${
                      status.subscription_plan === 'gold' ? 'text-amber-600' : 'text-green-600'
                    }`} />
                    <div>
                      <h3 className={`font-semibold ${
                        status.subscription_plan === 'gold' ? 'text-amber-900' : 'text-green-900'
                      }`}>
                        {status.subscription_plan === 'gold' ? '⭐ Piano Gold Attivo' : 'Piano Base Attivo'}
                      </h3>
                      <p className={status.subscription_plan === 'gold' ? 'text-amber-700' : 'text-green-700'}>
                        Il tuo abbonamento {status.subscription_billing === 'yearly' ? 'annuale' : 'mensile'} è attivo. 
                        Ti rimangono <strong>{status.days_remaining} giorni</strong>.
                      </p>
                      {status.subscription_expires_at && (
                        <p className={`text-sm mt-1 ${
                          status.subscription_plan === 'gold' ? 'text-amber-600' : 'text-green-600'
                        }`}>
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
          <>
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">Scegli la Durata del Tuo Abbonamento</h2>
            
            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Piano Silver Mensile */}
              <Card className="p-8 bg-gradient-to-br from-slate-50 to-gray-100 border-2 border-slate-300 hover:border-slate-400 transition-all hover:shadow-xl">
                <div className="text-center mb-6">
                  <div className="inline-block px-4 py-2 bg-slate-600 text-white rounded-full text-sm font-bold mb-4">
                    PIANO SILVER
                  </div>
                  <h3 className="text-3xl font-bold text-gray-900 mb-2">Mensile</h3>
                  <p className="text-gray-600">Flessibilità massima</p>
                </div>

                <div className="text-center mb-8 p-6 bg-white rounded-xl border-2 border-slate-200">
                  <div className="text-5xl font-bold text-slate-700 mb-2">€19</div>
                  <div className="text-lg text-gray-600">al mese</div>
                  <div className="text-sm text-gray-500 mt-2">Rinnovo automatico ogni 30 giorni</div>
                </div>

                <div className="space-y-3 mb-8">
                  <div className="flex items-center space-x-3">
                    <Check className="w-5 h-5 text-green-600" />
                    <span className="text-gray-700">Dashboard con statistiche</span>
                  </div>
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
                    <span className="text-gray-700">Caricamento massivo dati</span>
                  </div>
                </div>

                <Button
                  onClick={() => handleActivate('base', 'monthly')}
                  disabled={activating}
                  className="w-full bg-slate-600 hover:bg-slate-700 text-white py-4 text-lg font-semibold"
                >
                  {activating ? 'Attivazione...' : 'Attiva Piano Mensile'}
                </Button>
              </Card>

              {/* Piano Silver Annuale */}
              <Card className="p-8 bg-gradient-to-br from-orange-50 to-amber-100 border-4 border-orange-400 hover:border-orange-500 transition-all hover:shadow-2xl relative">
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-orange-600 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg">
                    🎉 RISPARMIA €38
                  </span>
                </div>
                
                <div className="text-center mb-6 mt-4">
                  <div className="inline-block px-4 py-2 bg-orange-600 text-white rounded-full text-sm font-bold mb-4">
                    PIANO SILVER
                  </div>
                  <h3 className="text-3xl font-bold text-gray-900 mb-2">Annuale</h3>
                  <p className="text-orange-700 font-semibold">Miglior scelta!</p>
                </div>

                <div className="text-center mb-8 p-6 bg-white rounded-xl border-2 border-orange-300">
                  <div className="text-5xl font-bold text-orange-700 mb-2">€190</div>
                  <div className="text-lg text-orange-600 font-semibold">all'anno</div>
                  <div className="text-sm text-gray-600 mt-2">Solo €15,83/mese</div>
                  <div className="text-xs text-green-600 mt-1 font-semibold">Risparmi €38 rispetto al piano mensile</div>
                </div>

                <div className="space-y-3 mb-8">
                  <div className="flex items-center space-x-3">
                    <Check className="w-5 h-5 text-green-600" />
                    <span className="text-gray-700">Dashboard con statistiche</span>
                  </div>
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
                    <span className="text-gray-700">Caricamento massivo dati</span>
                  </div>
                </div>

                <Button
                  onClick={() => handleActivate('base', 'yearly')}
                  disabled={activating}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 text-lg font-semibold"
                >
                  {activating ? 'Attivazione...' : 'Attiva Piano Annuale'}
                </Button>
              </Card>
            </div>

            <p className="text-center text-sm text-gray-500 mt-6">
              Nota: Questo è un pagamento simulato per demo. In produzione sarà integrato un gateway di pagamento reale.
            </p>
          </>
        )}

        {/* Features Note */}
        <Card className="p-6 bg-gray-50">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Informazioni Importanti</h3>
          <div className="space-y-2 text-gray-700">
            <p>• <strong>Trial Gratuito</strong>: 30 giorni gratis per Dashboard, Ingredienti e Ricette dalla registrazione</p>
            <p>• <strong>Piano Base</strong>: Accesso a Dashboard, Ingredienti, Ricette e calcolo Food Cost</p>
            <p>• <strong>Piano Gold</strong>: Tutto del Base + Menu e Vendite (Report avanzati)</p>
            <p>• <strong>Abbonamento Annuale</strong>: Risparmi 2 mesi rispetto al pagamento mensile</p>
            <p>• L'abbonamento si rinnova automaticamente alla scadenza</p>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Subscription;
