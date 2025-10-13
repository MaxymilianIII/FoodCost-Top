import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { formatEuro } from '../utils/formatCurrency';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MenuDetail = ({ user, onLogout }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMenuDetails();
  }, [id]);

  const fetchMenuDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const response = await axios.get(`${API}/menus/${id}`, config);
      setMenu(response.data);
    } catch (error) {
      console.error('Error fetching menu details:', error);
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

  if (!menu) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Menu non trovato</p>
          <Button onClick={() => navigate('/menus')} className="bg-orange-600 hover:bg-orange-700 text-white">
            Torna ai menu
          </Button>
        </div>
      </Layout>
    );
  }

  const recipes = menu.recipes || [];
  const totalMenuCost = recipes.reduce((sum, recipe) => sum + (recipe.cost_per_serving || 0), 0);
  const totalMenuPrice = recipes.reduce((sum, recipe) => sum + (recipe.selling_price || 0), 0);
  const totalMargin = totalMenuPrice - totalMenuCost;
  const avgFoodCostPercentage = totalMenuPrice > 0 ? (totalMenuCost / totalMenuPrice) * 100 : 0;

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="menu-detail-page" className="space-y-8">
        {/* Back Button */}
        <Button
          onClick={() => navigate('/menus')}
          data-testid="back-to-menus-btn"
          variant="outline"
          className="flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Torna ai menu</span>
        </Button>

        {/* Menu Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">{menu.name}</h1>
          {menu.description && (
            <p className="text-gray-600 text-lg">{menu.description}</p>
          )}
        </div>

        {/* Menu Summary */}
        <div className="grid md:grid-cols-4 gap-6">
          <Card className="p-6">
            <p className="text-sm text-gray-600 mb-2">Ricette nel Menu</p>
            <p className="text-3xl font-bold text-gray-900">{recipes.length}</p>
          </Card>

          <Card className="p-6">
            <p className="text-sm text-gray-600 mb-2">Costo Totale</p>
            <p className="text-3xl font-bold text-orange-600">€{totalMenuCost.toFixed(2)}</p>
          </Card>

          <Card className="p-6">
            <p className="text-sm text-gray-600 mb-2">Prezzo Totale</p>
            <p className="text-3xl font-bold text-gray-900">€{totalMenuPrice.toFixed(2)}</p>
          </Card>

          <Card className="p-6">
            <p className="text-sm text-gray-600 mb-2">Margine Totale</p>
            <p className="text-3xl font-bold text-green-600">€{totalMargin.toFixed(2)}</p>
          </Card>
        </div>

        {/* Average Food Cost % */}
        {totalMenuPrice > 0 && (
          <Card className="p-6 bg-gradient-to-r from-green-50 to-emerald-50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Food Cost % Medio del Menu</p>
                <p className="text-4xl font-bold text-green-600">{avgFoodCostPercentage.toFixed(1)}%</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">
                  {avgFoodCostPercentage < 30 ? '✅ Ottimo margine!' : 
                   avgFoodCostPercentage < 40 ? '👍 Buon margine' : '⚠️ Margine basso'}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Recipes Table */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Ricette nel Menu</h2>
          
          {recipes.length === 0 ? (
            <p className="text-center text-gray-500 py-8">Nessuna ricetta selezionata per questo menu</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Nome Ricetta</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Categoria</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Food Cost</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Prezzo Vendita</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Food Cost %</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Margine</th>
                  </tr>
                </thead>
                <tbody>
                  {recipes.map((recipe) => {
                    const costPerServing = recipe.cost_per_serving || 0;
                    const sellingPrice = recipe.selling_price || 0;
                    const foodCostPercentage = sellingPrice > 0 ? (costPerServing / sellingPrice) * 100 : 0;
                    const margin = sellingPrice - costPerServing;

                    return (
                      <tr key={recipe.id} className="border-b border-gray-100 hover:bg-orange-50">
                        <td className="py-4 px-4">
                          <Link
                            to={`/recipes/${recipe.id}`}
                            className="text-lg font-bold text-gray-900 hover:text-orange-600"
                          >
                            {recipe.name}
                          </Link>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full capitalize">
                            {recipe.category}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-lg font-bold text-orange-600">
                            €{costPerServing.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          {sellingPrice > 0 ? (
                            <span className="text-lg font-semibold text-gray-900">
                              €{sellingPrice.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400 italic">Non impostato</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center">
                          {sellingPrice > 0 ? (
                            <span className={`text-lg font-bold ${
                              foodCostPercentage < 30 ? 'text-green-600' : 
                              foodCostPercentage < 40 ? 'text-yellow-600' : 'text-red-600'
                            }`}>
                              {foodCostPercentage.toFixed(1)}%
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right">
                          {sellingPrice > 0 ? (
                            <span className="text-lg font-bold text-green-600">
                              €{margin.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-200 bg-orange-50 font-bold">
                    <td className="py-4 px-4" colSpan="2">TOTALE MENU</td>
                    <td className="py-4 px-4 text-right text-orange-600">€{totalMenuCost.toFixed(2)}</td>
                    <td className="py-4 px-4 text-right text-gray-900">€{totalMenuPrice.toFixed(2)}</td>
                    <td className="py-4 px-4 text-center text-green-600">{avgFoodCostPercentage.toFixed(1)}%</td>
                    <td className="py-4 px-4 text-right text-green-600">€{totalMargin.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
};

export default MenuDetail;
