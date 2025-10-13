import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Plus, Edit2, Trash2, Search, Eye } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Menus = ({ user, onLogout }) => {
  const [menus, setMenus] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    recipe_ids: []
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const [menusRes, recipesRes] = await Promise.all([
        axios.get(`${API}/menus`, config),
        axios.get(`${API}/recipes`, config)
      ]);

      setMenus(menusRes.data);
      setRecipes(recipesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRecipeToggle = (recipeId) => {
    const currentIds = formData.recipe_ids;
    if (currentIds.includes(recipeId)) {
      setFormData({ ...formData, recipe_ids: currentIds.filter(id => id !== recipeId) });
    } else {
      setFormData({ ...formData, recipe_ids: [...currentIds, recipeId] });
    }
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
        await axios.put(`${API}/menus/${editingId}`, formData, config);
      } else {
        await axios.post(`${API}/menus`, formData, config);
      }

      fetchData();
      resetForm();
    } catch (error) {
      console.error('Error saving menu:', error);
    }
  };

  const handleEdit = (menu) => {
    setFormData({
      name: menu.name,
      description: menu.description || '',
      recipe_ids: menu.recipe_ids || []
    });
    setEditingId(menu.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sei sicuro di voler eliminare questo menu?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/menus/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting menu:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      recipe_ids: []
    });
    setEditingId(null);
    setShowModal(false);
  };

  const filteredMenus = menus.filter(menu =>
    menu.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="menus-page" className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Menu</h1>
            <p className="text-gray-600">Crea e gestisci i tuoi menu personalizzati</p>
          </div>
          <Button
            onClick={() => setShowModal(true)}
            data-testid="add-menu-btn"
            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Aggiungi Menu</span>
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Cerca menu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="search-menus-input"
            className="pl-10"
          />
        </div>

        {/* Menus Table */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-xl text-gray-600">Caricamento...</div>
          </div>
        ) : filteredMenus.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-gray-600 text-lg mb-4">
              {searchTerm ? 'Nessun menu trovato' : 'Nessun menu ancora. Crea il tuo primo menu!'}
            </p>
            {!searchTerm && (
              <Button
                onClick={() => setShowModal(true)}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                Crea il primo menu
              </Button>
            )}
          </Card>
        ) : (
          <Card className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Nome Menu</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Descrizione</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">N° Ricette</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMenus.map((menu) => (
                    <tr key={menu.id} className="border-b border-gray-100 hover:bg-orange-50 transition-colors">
                      <td className="py-4 px-4">
                        <span className="text-lg font-bold text-gray-900">{menu.name}</span>
                      </td>
                      <td className="py-4 px-4">
                        {menu.description ? (
                          <span className="text-sm text-gray-600">{menu.description}</span>
                        ) : (
                          <span className="text-sm text-gray-400 italic">Nessuna descrizione</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-sm font-semibold rounded-full">
                          {menu.recipe_ids?.length || 0} ricette
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => handleEdit(menu)}
                            data-testid={`edit-menu-${menu.id}`}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg transition-colors flex items-center space-x-1 text-sm font-medium"
                          >
                            <Edit2 className="w-4 h-4" />
                            <span>Modifica</span>
                          </button>
                          <Link
                            to={`/menus/${menu.id}`}
                            data-testid={`view-menu-${menu.id}`}
                            className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded-lg transition-colors flex items-center space-x-1 text-sm font-medium"
                          >
                            <Eye className="w-4 h-4" />
                            <span>Dettagli</span>
                          </Link>
                          <button
                            onClick={() => handleDelete(menu.id)}
                            data-testid={`delete-menu-${menu.id}`}
                            className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg transition-colors flex items-center space-x-1 text-sm font-medium"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Elimina</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Modifica Menu' : 'Nuovo Menu'}
                </h2>
                <button
                  onClick={resetForm}
                  data-testid="close-menu-modal-btn"
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome Menu *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="es. Menu Degustazione"
                    data-testid="menu-name-input"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Descrizione</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Breve descrizione del menu..."
                    data-testid="menu-description-input"
                    className="mt-1"
                    rows={3}
                  />
                </div>

                <div>
                  <Label className="mb-2 block">Seleziona Ricette</Label>
                  {recipes.length === 0 ? (
                    <p className="text-amber-600 text-sm bg-amber-50 p-3 rounded">
                      Prima aggiungi delle ricette nella sezione Ricette
                    </p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg p-4 space-y-2">
                      {recipes.map((recipe) => (
                        <label
                          key={recipe.id}
                          className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={formData.recipe_ids.includes(recipe.id)}
                            onChange={() => handleRecipeToggle(recipe.id)}
                            className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500"
                          />
                          <div className="flex-1">
                            <span className="text-gray-900 font-medium">{recipe.name}</span>
                            <span className="text-xs text-gray-500 ml-2 capitalize">({recipe.category})</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    {formData.recipe_ids.length} ricetta/e selezionata/e
                  </p>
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
                    data-testid="save-menu-btn"
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                  >
                    {editingId ? 'Aggiorna Menu' : 'Crea Menu'}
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

export default Menus;
