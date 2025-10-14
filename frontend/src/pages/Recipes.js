import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Plus, Edit2, Trash2, Search, Eye, Upload, X, Download, FileSpreadsheet } from 'lucide-react';
import { formatEuro } from '../utils/formatCurrency';
import SubscriptionBanner from '../components/SubscriptionBanner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Recipes = ({ user, onLogout }) => {
  const [recipes, setRecipes] = useState([]);
  const [recipesWithCost, setRecipesWithCost] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [allergens, setAllergens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'primi',
    description: '',
    servings: '',
    image_url: '',
    selling_price: '',
    ingredients: [],
    allergens: []
  });
  const [recipeIngredients, setRecipeIngredients] = useState([{ ingredient_id: '', quantity_needed: '' }]);

  const categories = ['antipasti', 'primi', 'secondi', 'contorni', 'dolci', 'bevande'];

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

      const [recipesRes, ingredientsRes, allergensRes] = await Promise.all([
        axios.get(`${API}/recipes`, config),
        axios.get(`${API}/ingredients`, config),
        axios.get(`${API}/allergens`, config)
      ]);

      setRecipes(recipesRes.data);
      // Sort ingredients alphabetically by name
      const sortedIngredients = [...ingredientsRes.data].sort((a, b) => 
        a.name.localeCompare(b.name, 'it', { sensitivity: 'base' })
      );
      setIngredients(sortedIngredients);
      setAllergens(allergensRes.data.allergens || []); // API returns {allergens: [...]}

      // Fetch food cost for each recipe
      const recipesWithCostData = await Promise.all(
        recipesRes.data.map(async (recipe) => {
          try {
            const costRes = await axios.get(`${API}/recipes/${recipe.id}/food-cost`, config);
            return {
              ...recipe,
              cost_per_serving: costRes.data.cost_per_serving,
              total_cost: costRes.data.total_cost
            };
          } catch (error) {
            console.error(`Error fetching cost for recipe ${recipe.id}:`, error);
            return {
              ...recipe,
              cost_per_serving: 0,
              total_cost: 0
            };
          }
        })
      );

      setRecipesWithCost(recipesWithCostData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleIngredientChange = (index, field, value) => {
    const updated = [...recipeIngredients];
    updated[index][field] = value;
    setRecipeIngredients(updated);
  };

  const addIngredientRow = () => {
    setRecipeIngredients([...recipeIngredients, { ingredient_id: '', quantity_needed: '' }]);
  };

  const removeIngredientRow = (index) => {
    const updated = recipeIngredients.filter((_, i) => i !== index);
    setRecipeIngredients(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      const validIngredients = recipeIngredients.filter(
        ing => ing.ingredient_id && ing.quantity_needed
      );

      const payload = {
        ...formData,
        servings: parseInt(formData.servings),
        ingredients: validIngredients.map(ing => ({
          ingredient_id: ing.ingredient_id,
          quantity_needed: parseFloat(ing.quantity_needed)
        }))
      };

      if (editingId) {
        await axios.put(`${API}/recipes/${editingId}`, payload, config);
      } else {
        await axios.post(`${API}/recipes`, payload, config);
      }
      fetchData();
      resetForm();
    } catch (error) {
      console.error('Error saving recipe:', error);
    }
  };

  const handleEdit = async (recipe) => {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      // Fetch full recipe details with ingredients
      const response = await axios.get(`${API}/recipes/${recipe.id}`, config);
      const fullRecipe = response.data;

      setFormData({
        name: fullRecipe.name,
        category: fullRecipe.category,
        description: fullRecipe.description || '',
        servings: fullRecipe.servings.toString(),
        image_url: fullRecipe.image_url || '',
        selling_price: fullRecipe.selling_price ? fullRecipe.selling_price.toString() : '',
        allergens: fullRecipe.allergens || []
      });

      // Set image preview if exists
      if (fullRecipe.image_url) {
        setImagePreview(fullRecipe.image_url);
      }

      // Set recipe ingredients
      if (fullRecipe.ingredients && fullRecipe.ingredients.length > 0) {
        setRecipeIngredients(
          fullRecipe.ingredients.map(ing => ({
            ingredient_id: ing.id,
            quantity_needed: ing.quantity_needed.toString()
          }))
        );
      } else {
        setRecipeIngredients([{ ingredient_id: '', quantity_needed: '' }]);
      }

      setEditingId(recipe.id);
      setShowModal(true);
    } catch (error) {
      console.error('Error fetching recipe details:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Sei sicuro di voler eliminare questa ricetta?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/recipes/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting recipe:', error);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert('Formato non supportato. Usa JPG, PNG o WebP');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File troppo grande. Massimo 5MB');
      return;
    }

    setUploadingImage(true);

    try {
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);

      const token = localStorage.getItem('token');
      const response = await axios.post(`${API}/upload-image`, formDataUpload, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        withCredentials: true
      });

      if (response.data.success) {
        setFormData(prev => ({ ...prev, image_url: response.data.url }));
        setImagePreview(response.data.url);
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      alert(error.response?.data?.detail || 'Errore durante l\'upload dell\'immagine');
    } finally {
      setUploadingImage(false);
    }
  };

  const removeImage = () => {
    setFormData(prev => ({ ...prev, image_url: '' }));
    setImagePreview(null);
    // Reset file input
    const fileInput = document.getElementById('image-file-input');
    if (fileInput) fileInput.value = '';
  };

  const handleDownloadRecipesTemplate = async () => {
    try {
      console.log('🔽 Starting template download...');
      const token = localStorage.getItem('token');
      console.log('Token present:', !!token);
      
      if (!token) {
        console.error('❌ No token found in localStorage');
        alert('Non sei autenticato. Effettua il login e riprova.');
        return;
      }
      
      console.log('📡 Making API request to:', `${API}/recipes/template`);
      const response = await axios.get(`${API}/recipes/template`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
        responseType: 'blob',
        timeout: 30000
      });

      console.log('✅ Response received');
      console.log('  Status:', response.status);
      console.log('  Content-Type:', response.headers['content-type']);
      console.log('  Blob size:', response.data.size, 'bytes');

      if (!response.data || response.data.size === 0) {
        throw new Error('File vuoto ricevuto dal server');
      }

      // Create blob with explicit type
      const blob = new Blob([response.data], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      console.log('📦 Blob created, size:', blob.size);
      
      const url = window.URL.createObjectURL(blob);
      console.log('🔗 Blob URL created:', url.substring(0, 50) + '...');
      
      const link = document.createElement('a');
      link.href = url;
      link.download = 'template_ricette.xlsx';
      link.style.display = 'none';
      document.body.appendChild(link);
      
      console.log('🖱️ Triggering download click...');
      link.click();
      
      // Cleanup
      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link);
        }
        window.URL.revokeObjectURL(url);
        console.log('🧹 Download cleanup completed');
      }, 100);
      
      console.log('✅ Download initiated successfully!');
      
    } catch (error) {
      console.error('❌ Error downloading template:', error);
      console.error('📋 Error details:');
      console.error('  - Message:', error.message);
      console.error('  - Status:', error.response?.status);
      console.error('  - Status Text:', error.response?.statusText);
      console.error('  - Code:', error.code);
      console.error('  - Full error:', error);
      
      let errorMessage = 'Errore nel download del template';
      
      if (error.response?.status === 401) {
        errorMessage = 'Sessione scaduta. Effettua il login e riprova.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Endpoint non trovato. Contatta il supporto.';
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Timeout: il server impiega troppo tempo. Riprova.';
      } else if (error.message) {
        errorMessage = `Errore: ${error.message}`;
      }
      
      alert(errorMessage + '\n\n⚠️ IMPORTANTE: Apri la Console (F12) e inviami tutto il contenuto per diagnosticare il problema.');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadFile(file);
      setUploadResult(null);
    }
  };

  const handleBulkUpload = async () => {
    if (!uploadFile) {
      alert('Seleziona un file Excel');
      return;
    }

    setUploading(true);
    setUploadResult(null);

    try {
      const token = localStorage.getItem('token');
      const formDataUpload = new FormData();
      formDataUpload.append('file', uploadFile);

      const response = await axios.post(`${API}/recipes/bulk-upload`, formDataUpload, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        withCredentials: true
      });

      setUploadResult(response.data);
      
      // Refresh recipes list if any created
      if (response.data.created > 0) {
        await fetchRecipes();
      }

      // Reset file input
      setUploadFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error) {
      console.error('Error uploading file:', error);
      setUploadResult({
        message: 'Errore durante il caricamento',
        created: 0,
        skipped: 0,
        errors: [error.response?.data?.detail || 'Errore sconosciuto']
      });
    } finally {
      setUploading(false);
    }
  };

  const closeBulkUploadModal = () => {
    setShowBulkUploadModal(false);
    setUploadFile(null);
    setUploadResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'primi',
      description: '',
      servings: '',
      image_url: '',
      selling_price: '',
      ingredients: [],
      allergens: []
    });
    setRecipeIngredients([{ ingredient_id: '', quantity_needed: '' }]);
    setEditingId(null);
    setShowModal(false);
    setImagePreview(null);
    // Reset file input
    const fileInput = document.getElementById('image-file-input');
    if (fileInput) fileInput.value = '';
  };

  const filteredRecipes = recipesWithCost.filter(recipe => {
    const matchesSearch = recipe.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || recipe.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <Layout user={user} onLogout={onLogout}>
      <SubscriptionBanner />
      <div data-testid="recipes-page" className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Ricette</h1>
            <p className="text-gray-600">Gestisci le tue ricette e calcola il food cost</p>
          </div>
          <div className="flex space-x-3">
            <Button
              onClick={() => setShowBulkUploadModal(true)}
              variant="outline"
              className="border-2 border-green-600 text-green-600 hover:bg-green-50 px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
            >
              <Upload className="w-5 h-5" />
              <span>Caricamento Massivo</span>
            </Button>
            <Button
              onClick={() => setShowModal(true)}
              data-testid="add-recipe-btn"
              className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>Aggiungi Ricetta</span>
            </Button>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <Input
              type="text"
              placeholder="Cerca ricette..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="search-recipes-input"
              className="pl-10"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            data-testid="filter-category-select"
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="all">Tutte le categorie</option>
            {categories.map(cat => (
              <option key={cat} value={cat} className="capitalize">{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
            ))}
          </select>
        </div>

        {/* Recipes Grid */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-xl text-gray-600">Caricamento...</div>
          </div>
        ) : filteredRecipes.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-gray-600 text-lg mb-4">
              {searchTerm || selectedCategory !== 'all'
                ? 'Nessuna ricetta trovata'
                : 'Nessuna ricetta ancora. Crea la tua prima ricetta!'}
            </p>
            {!searchTerm && selectedCategory === 'all' && (
              <Button
                onClick={() => setShowModal(true)}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                Crea la prima ricetta
              </Button>
            )}
          </Card>
        ) : (
          <Card className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Nome Ricetta</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Categoria</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Food Cost (per porzione)</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Prezzo di Vendita</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Food Cost %</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Margine</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecipes.map((recipe) => {
                    const costPerServing = recipe.cost_per_serving || 0;
                    const sellingPrice = recipe.selling_price || 0;
                    const foodCostPercentage = sellingPrice > 0 ? (costPerServing / sellingPrice) * 100 : 0;
                    const margin = sellingPrice > 0 ? sellingPrice - costPerServing : 0;

                    return (
                      <tr key={recipe.id} className="border-b border-gray-100 hover:bg-orange-50 transition-colors">
                        <td className="py-4 px-4">
                          <div className="flex flex-col">
                            <Link
                              to={`/recipes/${recipe.id}`}
                              data-testid={`view-recipe-${recipe.id}`}
                              className="text-lg font-bold text-gray-900 hover:text-orange-600 transition-colors"
                            >
                              {recipe.name}
                            </Link>
                            {recipe.description && (
                              <span className="text-xs text-gray-500 line-clamp-1">{recipe.description}</span>
                            )}
                            {recipe.allergens && recipe.allergens.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {recipe.allergens.map((allergen, idx) => (
                                  <span 
                                    key={idx} 
                                    className="inline-flex items-center px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded"
                                    title="Allergene presente"
                                  >
                                    ⚠️ {allergen}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full capitalize">
                            {recipe.category}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-lg font-bold text-orange-600" data-testid={`recipe-cost-${recipe.id}`}>
                            {formatEuro(costPerServing)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          {sellingPrice > 0 ? (
                            <span className="text-lg font-semibold text-gray-900">
                              {formatEuro(sellingPrice)}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400 italic">Non impostato</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center">
                          {sellingPrice > 0 ? (
                            <span 
                              className={`text-lg font-bold ${
                                foodCostPercentage < 30 ? 'text-green-600' : 
                                foodCostPercentage < 40 ? 'text-yellow-600' : 'text-red-600'
                              }`}
                              data-testid={`food-cost-percentage-${recipe.id}`}
                            >
                              {foodCostPercentage.toFixed(1).replace('.', ',')}%
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right">
                          {sellingPrice > 0 ? (
                            <span className="text-lg font-bold text-green-600">
                              {formatEuro(margin)}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-center space-x-2">
                            <button
                              onClick={() => handleEdit(recipe)}
                              data-testid={`edit-recipe-${recipe.id}`}
                              className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors flex items-center justify-center"
                              title="Modifica ricetta"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <Link
                              to={`/recipes/${recipe.id}`}
                              className="bg-orange-600 hover:bg-orange-700 text-white p-2 rounded-lg transition-colors flex items-center justify-center"
                              title="Vedi dettagli"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={() => handleDelete(recipe.id)}
                              data-testid={`delete-recipe-header-${recipe.id}`}
                              className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors flex items-center justify-center"
                              title="Elimina ricetta"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
                  {editingId ? 'Modifica Ricetta' : 'Nuova Ricetta'}
                </h2>
                <button
                  onClick={resetForm}
                  data-testid="close-recipe-modal-btn"
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome Ricetta *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="es. Carbonara"
                    data-testid="recipe-name-input"
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="category">Categoria *</Label>
                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      required
                      data-testid="recipe-category-select"
                      className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat} className="capitalize">
                          {cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="servings">Porzioni *</Label>
                    <Input
                      id="servings"
                      name="servings"
                      type="number"
                      value={formData.servings}
                      onChange={handleChange}
                      required
                      placeholder="4"
                      data-testid="recipe-servings-input"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Descrizione</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Breve descrizione della ricetta..."
                    data-testid="recipe-description-input"
                    className="mt-1"
                    rows={3}
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <Label>Ingredienti *</Label>
                    <Button
                      type="button"
                      onClick={addIngredientRow}
                      data-testid="add-ingredient-row-btn"
                      className="text-sm bg-orange-100 text-orange-700 hover:bg-orange-200 px-3 py-1"
                    >
                      + Aggiungi
                    </Button>
                  </div>

                  {ingredients.length === 0 ? (
                    <p className="text-amber-600 text-sm bg-amber-50 p-3 rounded">Prima aggiungi degli ingredienti nella sezione Ingredienti</p>
                  ) : (
                    <div className="space-y-2">
                      {recipeIngredients.map((ri, index) => (
                        <div key={index} className="flex gap-2">
                          <select
                            value={ri.ingredient_id}
                            onChange={(e) => handleIngredientChange(index, 'ingredient_id', e.target.value)}
                            required
                            data-testid={`recipe-ingredient-select-${index}`}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                          >
                            <option value="">Seleziona ingrediente</option>
                            {ingredients.map(ing => (
                              <option key={ing.id} value={ing.id}>
                                {ing.name} (€{ing.price}/{ing.unit})
                              </option>
                            ))}
                          </select>
                          <Input
                            type="number"
                            step="0.01"
                            value={ri.quantity_needed}
                            onChange={(e) => handleIngredientChange(index, 'quantity_needed', e.target.value)}
                            required
                            placeholder="Quantità"
                            data-testid={`recipe-ingredient-quantity-${index}`}
                            className="w-32"
                          />
                          {recipeIngredients.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeIngredientRow(index)}
                              className="text-red-600 hover:text-red-700 px-2"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <Label>Immagine Ricetta</Label>
                  <div className="space-y-3 mt-1">
                    {/* Preview Image */}
                    {(imagePreview || formData.image_url) && (
                      <div className="relative">
                        <img 
                          src={imagePreview || formData.image_url} 
                          alt="Preview" 
                          className="w-full h-48 object-cover rounded-lg border-2 border-gray-200"
                        />
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute top-2 right-2 bg-red-600 text-white p-2 rounded-full hover:bg-red-700 shadow-lg"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Upload Button */}
                    {!imagePreview && !formData.image_url && (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-orange-500 transition-colors">
                        <input
                          id="image-file-input"
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                        <label
                          htmlFor="image-file-input"
                          className="cursor-pointer flex flex-col items-center"
                        >
                          {uploadingImage ? (
                            <>
                              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mb-3"></div>
                              <p className="text-gray-600">Caricamento...</p>
                            </>
                          ) : (
                            <>
                              <Upload className="w-12 h-12 text-gray-400 mb-3" />
                              <p className="text-gray-700 font-medium mb-1">
                                Clicca per caricare un'immagine
                              </p>
                              <p className="text-sm text-gray-500">
                                JPG, PNG o WebP (max 5MB)
                              </p>
                            </>
                          )}
                        </label>
                      </div>
                    )}

                    {/* URL Input (optional alternative) */}
                    <div className="text-center text-sm text-gray-500">oppure</div>
                    <div>
                      <Input
                        id="image_url"
                        name="image_url"
                        value={formData.image_url}
                        onChange={(e) => {
                          handleChange(e);
                          if (e.target.value) {
                            setImagePreview(e.target.value);
                          }
                        }}
                        placeholder="Inserisci URL immagine (https://...)"
                        data-testid="recipe-image-input"
                        disabled={uploadingImage}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="selling_price">Prezzo di Vendita (IVA esclusa) €</Label>
                  <Input
                    id="selling_price"
                    name="selling_price"
                    type="number"
                    step="0.01"
                    value={formData.selling_price}
                    onChange={handleChange}
                    placeholder="0.00"
                    data-testid="recipe-selling-price-input"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Allergeni Presenti</Label>
                  <p className="text-sm text-gray-500 mb-2">Seleziona gli allergeni presenti nella ricetta (Reg. UE 1169/2011)</p>
                  <div className="mt-2 space-y-2">
                    {allergens.length === 0 ? (
                      <p className="text-gray-400 text-sm bg-gray-50 p-3 rounded">Caricamento allergeni...</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-3">
                        {allergens.map((allergen, index) => (
                          <label key={index} className="flex items-center space-x-2 p-2 hover:bg-orange-50 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.allergens.includes(allergen)}
                              onChange={(e) => {
                                const updatedAllergens = e.target.checked
                                  ? [...formData.allergens, allergen]
                                  : formData.allergens.filter(a => a !== allergen);
                                setFormData(prev => ({ ...prev, allergens: updatedAllergens }));
                              }}
                              data-testid={`allergen-checkbox-${index}`}
                              className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 h-4 w-4"
                            />
                            <span className="text-sm text-gray-700">{allergen}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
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
                    data-testid="save-recipe-btn"
                    disabled={ingredients.length === 0}
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white disabled:bg-gray-300"
                  >
                    {editingId ? 'Aggiorna Ricetta' : 'Crea Ricetta'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* Bulk Upload Modal */}
        {showBulkUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-3xl p-8 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Caricamento Massivo Ricette</h2>
                <button
                  onClick={closeBulkUploadModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-6">
                {/* Instructions */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-2 flex items-center">
                    <FileSpreadsheet className="w-5 h-5 mr-2" />
                    Come funziona
                  </h3>
                  <ol className="text-sm text-blue-800 space-y-1 ml-7 list-decimal">
                    <li>Scarica il template Excel</li>
                    <li>Compila con le tue ricette</li>
                    <li>Carica il file compilato</li>
                  </ol>
                </div>

                {/* Download Template */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-700 mb-4">Scarica il template Excel per iniziare</p>
                  <Button
                    onClick={handleDownloadRecipesTemplate}
                    variant="outline"
                    className="border-2 border-green-600 text-green-600 hover:bg-green-50"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    Scarica Template
                  </Button>
                </div>

                {/* File Upload */}
                <div className="space-y-3">
                  <Label>Carica file Excel compilato</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-orange-500 transition-colors">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="excel-recipes-upload"
                    />
                    <label
                      htmlFor="excel-recipes-upload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <Upload className="w-12 h-12 text-gray-400 mb-3" />
                      <p className="text-gray-700 mb-1">
                        {uploadFile ? uploadFile.name : 'Clicca per selezionare un file'}
                      </p>
                      <p className="text-sm text-gray-500">
                        Formati supportati: .xlsx, .xls
                      </p>
                    </label>
                  </div>
                </div>

                {/* Upload Result */}
                {uploadResult && (
                  <div className={`rounded-lg p-4 ${uploadResult.created > 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                    <h4 className={`font-semibold mb-2 ${uploadResult.created > 0 ? 'text-green-900' : 'text-red-900'}`}>
                      {uploadResult.message}
                    </h4>
                    <div className="text-sm space-y-1">
                      <p className="text-green-700">✓ Ricette create: {uploadResult.created}</p>
                      {uploadResult.skipped > 0 && (
                        <p className="text-yellow-700">⚠ Righe saltate: {uploadResult.skipped}</p>
                      )}
                      {uploadResult.errors && uploadResult.errors.length > 0 && (
                        <div className="mt-3">
                          <p className="font-semibold text-red-700 mb-1">Errori:</p>
                          <ul className="list-disc ml-5 text-red-600 space-y-1">
                            {uploadResult.errors.map((error, index) => (
                              <li key={index}>{error}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Upload Button */}
                <div className="flex space-x-3 pt-4">
                  <Button
                    type="button"
                    onClick={closeBulkUploadModal}
                    variant="outline"
                    className="flex-1"
                    disabled={uploading}
                  >
                    Chiudi
                  </Button>
                  <Button
                    onClick={handleBulkUpload}
                    disabled={!uploadFile || uploading}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-300"
                  >
                    {uploading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Caricamento...
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 mr-2" />
                        Carica Ricette
                      </>
                    )}
                  </Button>
                </div>

                {/* Format Instructions */}
                <div className="bg-gray-50 rounded-lg p-4 text-sm">
                  <p className="font-semibold text-gray-700 mb-3">📋 Istruzioni Formato Excel:</p>
                  
                  <div className="space-y-3">
                    <div>
                      <p className="font-semibold text-green-700 mb-1">Colonne Obbligatorie:</p>
                      <ul className="space-y-1 text-gray-600 ml-4">
                        <li>• <strong>nome</strong>: Nome ricetta</li>
                        <li>• <strong>categoria</strong>: antipasti, primi, secondi, contorni, dolci</li>
                        <li>• <strong>porzioni</strong>: Numero porzioni (es: 4)</li>
                      </ul>
                    </div>
                    
                    <div>
                      <p className="font-semibold text-blue-700 mb-1">Colonne Opzionali:</p>
                      <ul className="space-y-1 text-gray-600 ml-4">
                        <li>• <strong>descrizione</strong>: Descrizione breve</li>
                        <li>• <strong>prezzo_vendita</strong>: Prezzo in euro (es: 12.50)</li>
                        <li>• <strong>immagine_url</strong>: URL immagine</li>
                        <li>• <strong>allergeni</strong>: Separati da virgola (es: Glutine, Uova)</li>
                        <li>• <strong>ingredienti</strong>: Formato nome:quantità;nome:quantità</li>
                      </ul>
                    </div>

                    <div>
                      <p className="font-semibold text-orange-700 mb-1">Esempio Formato Ingredienti:</p>
                      <code className="block bg-white p-2 rounded text-xs">
                        pasta:400; pomodoro:200; basilico:10
                      </code>
                      <p className="text-xs text-gray-500 mt-1">
                        ⚠️ I nomi devono corrispondere ESATTAMENTE agli ingredienti nel tuo inventario
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Recipes;