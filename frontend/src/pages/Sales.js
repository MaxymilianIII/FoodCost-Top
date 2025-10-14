import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { TrendingUp, DollarSign, PieChart, Save } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Format number to Italian format (1.000,50)
const formatEuro = (value) => {
  return new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

const Sales = ({ user, onLogout }) => {
  const [menus, setMenus] = useState([]);
  const [selectedMenu, setSelectedMenu] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [menuRecipes, setMenuRecipes] = useState([]);
  const [recipeSales, setRecipeSales] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState(null);

  useEffect(() => {
    fetchMenus();
    // Set current month and year as default
    const now = new Date();
    setSelectedMonth(String(now.getMonth() + 1).padStart(2, '0'));
    setSelectedYear(String(now.getFullYear()));
  }, []);

  useEffect(() => {
    if (selectedMenu && selectedMonth && selectedYear) {
      fetchMenuDetails();
      loadExistingSales();
    }
  }, [selectedMenu, selectedMonth, selectedYear]);

  const fetchMenus = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const response = await axios.get(`${API}/menus`, config);
      setMenus(response.data);
    } catch (error) {
      console.error('Error fetching menus:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPeriod = () => {
    return `${selectedYear}-${selectedMonth}`;
  };

  const fetchMenuDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const response = await axios.get(`${API}/menus/${selectedMenu}`, config);
      setMenuRecipes(response.data.recipes || []);
    } catch (error) {
      console.error('Error fetching menu details:', error);
    }
  };

  const loadExistingSales = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const period = getPeriod();
      const response = await axios.get(`${API}/sales/${period}/${selectedMenu}`, config);
      if (response.data) {
        setRecipeSales(response.data.recipe_sales || {});
      } else {
        setRecipeSales({});
      }
    } catch (error) {
      setRecipeSales({});
    }
  };

  const handleQuantityChange = (recipeId, value) => {
    setRecipeSales({
      ...recipeSales,
      [recipeId]: parseFloat(value) || 0
    });
  };

  const handleSave = async () => {
    if (!selectedMenu || !selectedMonth || !selectedYear) {
      alert('Seleziona menu, mese e anno');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const period = getPeriod();
      await axios.post(`${API}/sales`, {
        menu_id: selectedMenu,
        period: period,
        recipe_sales: recipeSales
      }, config);

      // Load report
      const reportRes = await axios.get(`${API}/sales/report/${period}/${selectedMenu}`, config);
      setReport(reportRes.data);

      alert('Vendite salvate con successo!');
    } catch (error) {
      console.error('Error saving sales:', error);
      alert('Errore nel salvataggio delle vendite');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!selectedMenu || !selectedMonth || !selectedYear) {
      alert('Seleziona menu, mese e anno');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const period = getPeriod();
      const response = await axios.get(`${API}/sales/report/${period}/${selectedMenu}`, config);
      setReport(response.data);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Errore nella generazione del report');
    }
  };

  const months = [
    { value: '01', label: 'Gennaio' },
    { value: '02', label: 'Febbraio' },
    { value: '03', label: 'Marzo' },
    { value: '04', label: 'Aprile' },
    { value: '05', label: 'Maggio' },
    { value: '06', label: 'Giugno' },
    { value: '07', label: 'Luglio' },
    { value: '08', label: 'Agosto' },
    { value: '09', label: 'Settembre' },
    { value: '10', label: 'Ottobre' },
    { value: '11', label: 'Novembre' },
    { value: '12', label: 'Dicembre' }
  ];

  const years = ['2025', '2024', '2023'];

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="sales-page" className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Vendite</h1>
          <p className="text-gray-600">Traccia le vendite per periodo e menu</p>
        </div>

        {/* Selection Section */}
        <Card className="p-6">
          <div className="grid md:grid-cols-3 gap-6 mb-6">
            <div>
              <Label htmlFor="month">Mese *</Label>
              <select
                id="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                data-testid="month-select"
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Seleziona mese</option>
                {months.map(month => (
                  <option key={month.value} value={month.value}>{month.label}</option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="year">Anno *</Label>
              <select
                id="year"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                data-testid="year-select"
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Seleziona anno</option>
                {years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="menu">Menu *</Label>
              <select
                id="menu"
                value={selectedMenu}
                onChange={(e) => setSelectedMenu(e.target.value)}
                data-testid="menu-select"
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Seleziona menu</option>
                {menus.map(menu => (
                  <option key={menu.id} value={menu.id}>{menu.name}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedMenu && selectedMonth && selectedYear && menuRecipes.length > 0 && (
            <>
              <div className="border-t pt-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  Quantità Vendute per Ricetta
                </h3>
                <div className="space-y-4">
                  {menuRecipes.map((recipe) => (
                    <div key={recipe.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{recipe.name}</p>
                        <p className="text-sm text-gray-600 capitalize">{recipe.category}</p>
                      </div>
                      <div className="w-32">
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={recipeSales[recipe.id] || ''}
                          onChange={(e) => handleQuantityChange(recipe.id, e.target.value)}
                          placeholder="0"
                          data-testid={`quantity-${recipe.id}`}
                          className="text-right"
                        />
                      </div>
                      <span className="ml-3 text-sm text-gray-600">unità</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  data-testid="save-sales-btn"
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
                >
                  <Save className="w-5 h-5" />
                  <span>{saving ? 'Salvataggio...' : 'Salva Vendite'}</span>
                </Button>
                <Button
                  onClick={handleGenerateReport}
                  data-testid="generate-report-btn"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
                >
                  <PieChart className="w-5 h-5" />
                  <span>Genera Report</span>
                </Button>
              </div>
            </>
          )}

          {selectedMenu && selectedMonth && selectedYear && menuRecipes.length === 0 && (
            <p className="text-amber-600 text-sm bg-amber-50 p-4 rounded">
              Il menu selezionato non contiene ricette
            </p>
          )}

          {(!selectedMenu || !selectedMonth || !selectedYear) && (
            <p className="text-gray-500 text-center py-8">
              Seleziona mese, anno e menu per iniziare
            </p>
          )}
        </Card>

        {/* Report Section */}
        {report && report.recipes && (
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-900">Report Vendite</h2>

            {/* Summary Cards */}
            <div className="grid md:grid-cols-5 gap-6">
              <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-blue-700 mb-1">Ricavo Totale</p>
                    <p className="text-3xl font-bold text-blue-900" data-testid="total-revenue">
                      €{formatEuro(report.total_revenue)}
                    </p>
                  </div>
                  <DollarSign className="w-12 h-12 text-blue-600 opacity-80" />
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-orange-700 mb-1">Costo Totale</p>
                    <p className="text-3xl font-bold text-orange-900" data-testid="total-cost">
                      €{formatEuro(report.total_cost)}
                    </p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-orange-600 opacity-80" />
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-amber-50 to-amber-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-amber-700 mb-1">Food Cost %</p>
                    <p className="text-3xl font-bold text-amber-900" data-testid="food-cost-percentage">
                      {report.total_revenue > 0 
                        ? ((report.total_cost / report.total_revenue) * 100).toFixed(2)
                        : '0.00'}%
                    </p>
                  </div>
                  <PieChart className="w-12 h-12 text-amber-600 opacity-80" />
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-green-700 mb-1">Margine Totale</p>
                    <p className="text-3xl font-bold text-green-900" data-testid="total-margin">
                      €{formatEuro(report.total_margin)}
                    </p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-green-600 opacity-80" />
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-purple-700 mb-1">Margine %</p>
                    <p className="text-3xl font-bold text-purple-900" data-testid="margin-percentage">
                      {report.margin_percentage}%
                    </p>
                  </div>
                  <PieChart className="w-12 h-12 text-purple-600 opacity-80" />
                </div>
              </Card>
            </div>

            {/* Detailed Table */}
            <Card className="p-6">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Dettaglio per Ricetta</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Ricetta</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Quantità Vendute</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Prezzo Vendita</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Costo/Unità</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Ricavo</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Costo</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Margine</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.recipes.map((recipe, index) => (
                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4 font-medium text-gray-900">{recipe.recipe_name}</td>
                        <td className="py-4 px-4 text-center font-semibold">{recipe.quantity_sold}</td>
                        <td className="py-4 px-4 text-right">€{formatEuro(recipe.selling_price)}</td>
                        <td className="py-4 px-4 text-right text-orange-600">€{formatEuro(recipe.cost_per_serving)}</td>
                        <td className="py-4 px-4 text-right font-bold text-blue-600">€{formatEuro(recipe.revenue)}</td>
                        <td className="py-4 px-4 text-right text-orange-600">€{formatEuro(recipe.cost)}</td>
                        <td className="py-4 px-4 text-right font-bold text-green-600">€{formatEuro(recipe.margin)}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-gray-200 bg-gray-50 font-bold">
                      <td className="py-4 px-4">TOTALE</td>
                      <td className="py-4 px-4"></td>
                      <td className="py-4 px-4"></td>
                      <td className="py-4 px-4"></td>
                      <td className="py-4 px-4 text-right text-blue-600">€{formatEuro(report.total_revenue)}</td>
                      <td className="py-4 px-4 text-right text-orange-600">€{formatEuro(report.total_cost)}</td>
                      <td className="py-4 px-4 text-right text-green-600">€{formatEuro(report.total_margin)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Sales;
