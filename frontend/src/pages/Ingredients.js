import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Ingredients = ({ user, onLogout }) => {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    unit: 'kg',
    quantity_in_stock: '',
    supplier: '',
    last_purchase_date: ''
  });

  useEffect(() => {
    fetchIngredients();
  }, []);

  const fetchIngredients = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/ingredients`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      setIngredients(response.data);
    } catch (error) {
      console.error('Error fetching ingredients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      if (editingId) {
        await axios.put(`${API}/ingredients/${editingId}`, formData, config);
      } else {
        await axios.post(`${API}/ingredients`, formData, config);
      }

      fetchIngredients();
      resetForm();
    } catch (error) {
      console.error('Error saving ingredient:', error);
    }
  };

  const handleEdit = (ingredient) => {
    setFormData({
      name: ingredient.name,
      price: ingredient.price.toString(),
      unit: ingredient.unit,
      quantity_in_stock: ingredient.quantity_in_stock.toString(),
      supplier: ingredient.supplier || '',
      last_purchase_date: ingredient.last_purchase_date || ''
    });
    setEditingId(ingredient.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sei sicuro di voler eliminare questo ingrediente?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/ingredients/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      fetchIngredients();
    } catch (error) {
      console.error('Error deleting ingredient:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      price: '',
      unit: 'kg',
      quantity_in_stock: '',
      supplier: '',
      last_purchase_date: ''
    });
    setEditingId(null);
    setShowModal(false);
  };

  const filteredIngredients = ingredients.filter(ing =>
    ing.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (ing.supplier && ing.supplier.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="ingredients-page" className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Ingredienti</h1>
            <p className="text-gray-600">Gestisci il tuo inventario e i prezzi</p>
          </div>
          <Button
            onClick={() => setShowModal(true)}
            data-testid="add-ingredient-btn"
            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Aggiungi Ingrediente</span>
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Cerca ingredienti o fornitori..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="search-ingredients-input"
            className="pl-10"
          />
        </div>

        {/* Ingredients List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-xl text-gray-600">Caricamento...</div>
          </div>
        ) : filteredIngredients.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-gray-600 text-lg mb-4">
              {searchTerm ? 'Nessun ingrediente trovato' : 'Nessun ingrediente ancora. Inizia ad aggiungerne uno!'}
            </p>
            {!searchTerm && (
              <Button
                onClick={() => setShowModal(true)}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                Aggiungi il primo ingrediente
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredIngredients.map((ingredient) => (
              <Card key={ingredient.id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-gray-900">{ingredient.name}</h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEdit(ingredient)}
                      data-testid={`edit-ingredient-${ingredient.id}`}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(ingredient.id)}
                      data-testid={`delete-ingredient-${ingredient.id}`}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Prezzo:</span>
                    <span className="font-semibold text-gray-900">€{ingredient.price.toFixed(2)}/{ingredient.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Scorta:</span>
                    <span className="font-semibold text-gray-900">{ingredient.quantity_in_stock} {ingredient.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Valore:</span>
                    <span className="font-semibold text-orange-600">
                      €{(ingredient.price * ingredient.quantity_in_stock).toFixed(2)}
                    </span>
                  </div>
                  {ingredient.supplier && (
                    <div className="pt-2 border-t">
                      <span className="text-gray-600">Fornitore: </span>
                      <span className="font-medium text-gray-900">{ingredient.supplier}</span>
                    </div>
                  )}
                  {ingredient.last_purchase_date && (
                    <div>
                      <span className="text-gray-600">Ultimo acquisto: </span>
                      <span className="text-gray-900">{ingredient.last_purchase_date}</span>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md p-8 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Modifica Ingrediente' : 'Nuovo Ingrediente'}
                </h2>
                <button
                  onClick={resetForm}
                  data-testid="close-ingredient-modal-btn"
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome Ingrediente *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="es. Farina"
                    data-testid="ingredient-name-input"
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price">Prezzo per unità *</Label>
                    <Input
                      id="price"
                      name="price"
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={handleChange}
                      required
                      placeholder="0.00"
                      data-testid="ingredient-price-input"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="unit">Unità di misura *</Label>
                    <select
                      id="unit"
                      name="unit"
                      value={formData.unit}
                      onChange={handleChange}
                      required
                      data-testid="ingredient-unit-select"
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="kg">kg</option>
                      <option value="g">g</option>
                      <option value="L">L</option>
                      <option value="ml">ml</option>
                      <option value="pz">pz</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="quantity_in_stock">Quantità in scorta *</Label>
                  <Input
                    id="quantity_in_stock"
                    name="quantity_in_stock"
                    type="number"
                    step="0.01"
                    value={formData.quantity_in_stock}
                    onChange={handleChange}
                    required
                    placeholder="0"
                    data-testid="ingredient-quantity-input"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="supplier">Fornitore</Label>
                  <Input
                    id="supplier"
                    name="supplier"
                    value={formData.supplier}
                    onChange={handleChange}
                    placeholder="es. Metro Cash & Carry"
                    data-testid="ingredient-supplier-input"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="last_purchase_date">Data ultimo acquisto</Label>
                  <Input
                    id="last_purchase_date"
                    name="last_purchase_date"
                    type="date"
                    value={formData.last_purchase_date}
                    onChange={handleChange}
                    data-testid="ingredient-purchase-date-input"
                    className="mt-1"
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <Button
                    type="button"
                    onClick={resetForm}
                    variant="outline"
                    className="flex-1"
                  >
                    Annulla
                  </Button>
                  <Button
                    type="submit"
                    data-testid="save-ingredient-btn"
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                  >
                    {editingId ? 'Aggiorna' : 'Crea'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Ingredients;
