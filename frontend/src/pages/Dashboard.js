import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Package, BookOpen, TrendingUp, Euro } from 'lucide-react';
import SubscriptionBanner from '../components/SubscriptionBanner';
import { Link } from 'react-router-dom';
import { formatEuro } from '../utils/formatCurrency';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user, onLogout }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      console.log('📊 Fetching dashboard stats...');
      const token = localStorage.getItem('token');
      console.log('🔑 Token present:', !!token);
      
      const response = await axios.get(`${API}/dashboard/stats`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      
      console.log('✅ Stats received:', response.data);
      console.log('  - Ingredients count:', response.data.ingredients_count);
      console.log('  - Recipes count:', response.data.recipes_count);
      console.log('  - Total inventory value:', response.data.total_inventory_value);
      console.log('  - Recipes by category:', response.data.recipes_by_category);
      
      setStats(response.data);
    } catch (error) {
      console.error('❌ Error fetching stats:', error);
      console.error('  - Status:', error.response?.status);
      console.error('  - Message:', error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <div className="flex items-center justify-center h-64">
          <div className="text-xl text-gray-600">Caricamento...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="dashboard-page" className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Benvenuto, {user.name}! Ecco una panoramica del tuo food cost.</p>
        </div>

        {/* Subscription Status Banner */}
        <SubscriptionBanner />

        {/* Stats Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Ingredienti</p>
                <p className="text-3xl font-bold text-gray-900" data-testid="ingredients-count">
                  {stats?.ingredients_count || 0}
                </p>
              </div>
              <Package className="w-12 h-12 text-orange-600 opacity-80" />
            </div>
            <Link to="/ingredients" className="text-orange-600 hover:text-orange-700 text-sm font-medium mt-4 inline-block">
              Gestisci →
            </Link>
          </Card>

          <Card className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Ricette</p>
                <p className="text-3xl font-bold text-gray-900" data-testid="recipes-count">
                  {stats?.recipes_count || 0}
                </p>
              </div>
              <BookOpen className="w-12 h-12 text-orange-600 opacity-80" />
            </div>
            <Link to="/recipes" className="text-orange-600 hover:text-orange-700 text-sm font-medium mt-4 inline-block">
              Visualizza →
            </Link>
          </Card>

          <Card className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Valore Inventario</p>
                <p className="text-3xl font-bold text-gray-900" data-testid="inventory-value">
                  {formatEuro(stats?.total_inventory_value || 0)}
                </p>
              </div>
              <Euro className="w-12 h-12 text-orange-600 opacity-80" />
            </div>
          </Card>

          <Card className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Categorie</p>
                <p className="text-3xl font-bold text-gray-900">
                  {Object.keys(stats?.recipes_by_category || {}).length}
                </p>
              </div>
              <TrendingUp className="w-12 h-12 text-orange-600 opacity-80" />
            </div>
          </Card>
        </div>

        {/* Recipes by Category */}
        {stats?.recipes_by_category && Object.keys(stats.recipes_by_category).length > 0 && (
          <Card className="p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Ricette per Categoria</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(stats.recipes_by_category).map(([category, count]) => (
                <div key={category} className="bg-orange-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 capitalize">{category}</p>
                  <p className="text-2xl font-bold text-orange-600">{count}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="p-6 hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-gray-900 mb-3">Inizia Subito</h3>
            <p className="text-gray-600 mb-4">Aggiungi i tuoi ingredienti per iniziare a calcolare il food cost</p>
            <Link 
              to="/ingredients"
              className="inline-block bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
            >
              Aggiungi Ingredienti
            </Link>
          </Card>

          <Card className="p-6 hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-gray-900 mb-3">Crea Ricette</h3>
            <p className="text-gray-600 mb-4">Crea le tue ricette e calcola automaticamente i costi</p>
            <Link 
              to="/recipes"
              className="inline-block bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
            >
              Crea Ricetta
            </Link>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;