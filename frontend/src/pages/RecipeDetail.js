import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ArrowLeft, Calculator, TrendingUp } from 'lucide-react';
import { formatEuro, formatCurrency } from '../utils/formatCurrency';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const RecipeDetail = ({ user, onLogout }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [foodCost, setFoodCost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecipeDetails();
  }, [id]);

  const fetchRecipeDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const [recipeRes, foodCostRes] = await Promise.all([
        axios.get(`${API}/recipes/${id}`, config),
        axios.get(`${API}/recipes/${id}/food-cost`, config)
      ]);

      setRecipe(recipeRes.data);
      setFoodCost(foodCostRes.data);
    } catch (error) {
      console.error('Error fetching recipe details:', error);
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

  if (!recipe || !foodCost) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Ricetta non trovata</p>
          <Button onClick={() => navigate('/recipes')} className="bg-orange-600 hover:bg-orange-700 text-white">
            Torna alle ricette
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="recipe-detail-page" className="space-y-8">
        {/* Back Button */}
        <Button
          onClick={() => navigate('/recipes')}
          data-testid="back-to-recipes-btn"
          variant="outline"
          className="flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Torna alle ricette</span>
        </Button>

        {/* Recipe Header */}
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            {recipe.image_url && (
              <img
                src={recipe.image_url}
                alt={recipe.name}
                className="w-full h-96 object-cover rounded-2xl shadow-lg"
              />
            )}
          </div>
          <div className="space-y-4">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">{recipe.name}</h1>
              <span className="inline-block px-4 py-2 bg-orange-100 text-orange-700 font-semibold rounded-full capitalize">
                {recipe.category}
              </span>
            </div>

            {recipe.description && (
              <p className="text-gray-600 text-lg leading-relaxed">{recipe.description}</p>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Card className="p-4">
                <p className="text-sm text-gray-600 mb-1">Porzioni</p>
                <p className="text-2xl font-bold text-gray-900">{recipe.servings}</p>
              </Card>
              <Card className="p-4">
                <p className="text-sm text-gray-600 mb-1">Ingredienti</p>
                <p className="text-2xl font-bold text-gray-900">{recipe.ingredients?.length || 0}</p>
              </Card>
            </div>
          </div>
        </div>

        {/* Food Cost Summary */}
        <Card className="p-8 bg-gradient-to-br from-orange-50 to-amber-50">
          <div className="flex items-center space-x-3 mb-6">
            <Calculator className="w-8 h-8 text-orange-600" />
            <h2 className="text-3xl font-bold text-gray-900">Calcolo Food Cost</h2>
          </div>

          <div className="grid md:grid-cols-5 gap-6 mb-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <p className="text-sm text-gray-600 mb-2">Costo Totale</p>
              <p className="text-3xl font-bold text-gray-900" data-testid="total-cost">
                {formatEuro(foodCost.total_cost)}
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <p className="text-sm text-gray-600 mb-2">Costo per Porzione</p>
              <p className="text-3xl font-bold text-orange-600" data-testid="cost-per-serving">
                {formatEuro(foodCost.cost_per_serving)}
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <p className="text-sm text-gray-600 mb-2">Numero Porzioni</p>
              <p className="text-3xl font-bold text-gray-900">{foodCost.servings}</p>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 shadow-sm border-2 border-blue-200">
              <p className="text-sm text-blue-700 mb-2 font-semibold">Prezzo di Vendita</p>
              <p className="text-3xl font-bold text-blue-900" data-testid="selling-price">
                €{new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(recipe.selling_price || 0)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 shadow-sm border-2 border-green-200">
              <p className="text-sm text-green-700 mb-2 font-semibold">Food Cost %</p>
              <p className="text-3xl font-bold text-green-900" data-testid="food-cost-percentage">
                {recipe.selling_price > 0 
                  ? new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format((foodCost.cost_per_serving / recipe.selling_price) * 100)
                  : '0,00'}%
              </p>
            </div>
          </div>
        </Card>

        {/* Ingredients Breakdown */}
        <Card className="p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Dettaglio Ingredienti</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Ingrediente</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Quantità</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Prezzo/Unità</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Costo Totale</th>
                </tr>
              </thead>
              <tbody>
                {foodCost.ingredients.map((ing, index) => (
                  <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">{ing.name}</td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {ing.quantity_needed} {ing.unit}
                    </td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {formatEuro(ing.price_per_unit)}/{ing.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-gray-900">
                      {formatEuro(ing.total_cost)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-orange-50 font-bold">
                  <td colSpan="3" className="py-3 px-4 text-right">TOTALE</td>
                  <td className="py-3 px-4 text-right text-orange-600">
                    {formatEuro(foodCost.total_cost)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        {/* Suggested Pricing */}
        <Card className="p-8 bg-gradient-to-br from-green-50 to-emerald-50">
          <div className="flex items-center space-x-3 mb-6">
            <TrendingUp className="w-8 h-8 text-green-600" />
            <h2 className="text-3xl font-bold text-gray-900">Simulazione Prezzi di Vendita</h2>
          </div>

          <p className="text-gray-600 mb-6">
            Ecco i prezzi di vendita consigliati per massimizzare i tuoi profitti con margini elevati.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border-2 border-green-200">
              <p className="text-sm text-gray-600 mb-1">Margine 70%</p>
              <p className="text-3xl font-bold text-green-600 mb-2" data-testid="price-70">
                {formatEuro(foodCost.suggested_prices['70_percent_margin'])}
              </p>
              <p className="text-xs text-gray-500 mb-1">
                Profitto: {formatEuro(foodCost.suggested_prices['70_percent_margin'] - foodCost.cost_per_serving)}
              </p>
              <p className="text-xs font-semibold text-orange-600">
                Food Cost %: 30
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border-2 border-green-400">
              <p className="text-sm text-gray-600 mb-1">Margine 80%</p>
              <p className="text-3xl font-bold text-green-600 mb-2" data-testid="price-80">
                {formatEuro(foodCost.suggested_prices['80_percent_margin'])}
              </p>
              <p className="text-xs text-gray-500 mb-1">
                Profitto: {formatEuro(foodCost.suggested_prices['80_percent_margin'] - foodCost.cost_per_serving)}
              </p>
              <p className="text-xs font-semibold text-orange-600">
                Food Cost %: 20
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border-2 border-green-600">
              <p className="text-sm text-gray-600 mb-1">Margine 90%</p>
              <p className="text-3xl font-bold text-green-600 mb-2" data-testid="price-90">
                {formatEuro(foodCost.suggested_prices['90_percent_margin'])}
              </p>
              <p className="text-xs text-gray-500 mb-1">
                Profitto: {formatEuro(foodCost.suggested_prices['90_percent_margin'] - foodCost.cost_per_serving)}
              </p>
              <p className="text-xs font-semibold text-orange-600">
                Food Cost %: 10
              </p>
            </div>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Nota:</strong> I margini di profitto sono calcolati come percentuale del prezzo di vendita. 
              Un margine del 70% significa che il 30% del prezzo copre i costi e il 70% è profitto netto.
            </p>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default RecipeDetail;