import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Edit2, Trash2, Search, Upload, Download, FileSpreadsheet } from 'lucide-react';
import { formatEuro } from '../utils/formatCurrency';
import SubscriptionBanner from '../components/SubscriptionBanner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Ingredients = ({ user, onLogout }) => {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const fileInputRef = useRef(null);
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
      // Sort ingredients alphabetically by name
      const sortedIngredients = [...response.data].sort((a, b) => 
        a.name.localeCompare(b.name, 'it', { sensitivity: 'base' })
      );
      setIngredients(sortedIngredients);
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
    console.log('🔵 handleSubmit started');
    console.log('📝 Form data:', formData);
    
    try {
      const token = localStorage.getItem('token');
      console.log('🔑 Token in localStorage:', !!token);
      console.log('🍪 Using cookies for auth (withCredentials: true)');
      
      const config = {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      };

      console.log('📡 Sending request...');
      console.log('  Edit mode:', !!editingId);
      console.log('  Endpoint:', editingId ? `${API}/ingredients/${editingId}` : `${API}/ingredients`);

      // Prepare data: convert empty strings to null for optional fields
      const preparedData = {
        ...formData,
        quantity_in_stock: formData.quantity_in_stock === '' ? null : formData.quantity_in_stock,
        supplier: formData.supplier === '' ? null : formData.supplier,
        last_purchase_date: formData.last_purchase_date === '' ? null : formData.last_purchase_date
      };
      
      console.log('📦 Prepared data:', preparedData);

      let response;
      if (editingId) {
        response = await axios.put(`${API}/ingredients/${editingId}`, preparedData, config);
        console.log('✅ Update response:', response.status);
      } else {
        response = await axios.post(`${API}/ingredients`, preparedData, config);
        console.log('✅ Create response:', response.status);
      }

      console.log('📊 Response data:', response.data);
      console.log('🔄 Fetching updated ingredients list...');
      await fetchIngredients();
      console.log('✅ Ingredients refreshed');
      
      console.log('🧹 Resetting form...');
      resetForm();
      console.log('✅ Form reset complete');
      
      alert('✅ Ingrediente salvato con successo!');
      
    } catch (error) {
      console.error('❌ Error saving ingredient:', error);
      console.error('📋 Error details:');
      console.error('  Message:', error.message);
      console.error('  Response status:', error.response?.status);
      console.error('  Response data:', error.response?.data);
      console.error('  Full error:', error);
      
      let errorMessage = 'Errore nel salvataggio dell\'ingrediente';
      
      if (error.response?.status === 401) {
        errorMessage = 'Sessione scaduta. Effettua il login e riprova.';
      } else if (error.response?.status === 422) {
        const details = error.response?.data?.detail;
        if (Array.isArray(details)) {
          errorMessage = 'Errori di validazione:\n' + details.map(d => `- ${d.msg}`).join('\n');
        } else {
          errorMessage = `Errore di validazione: ${details}`;
        }
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      }
      
      alert(errorMessage + '\n\n⚠️ Controlla la Console (F12) per più dettagli.');
    }
  };

  const handleEdit = (ingredient) => {
    setFormData({
      name: ingredient.name,
      price: ingredient.price.toString(),
      unit: ingredient.unit,
      quantity_in_stock: ingredient.quantity_in_stock != null ? ingredient.quantity_in_stock.toString() : '',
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

  const handleDownloadTemplate = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/ingredients/template`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true,
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'template_ingredienti.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading template:', error);
      alert('Errore nel download del template');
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
      const formData = new FormData();
      formData.append('file', uploadFile);

      const response = await axios.post(`${API}/ingredients/bulk-upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        withCredentials: true
      });

      setUploadResult(response.data);
      
      // Refresh ingredients list
      if (response.data.created > 0) {
        await fetchIngredients();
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

  const filteredIngredients = ingredients.filter(ing =>
    ing.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (ing.supplier && ing.supplier.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="ingredients-page" className="space-y-8">
        {/* Subscription Status Banner */}
        <SubscriptionBanner />
        
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Ingredienti</h1>
            <p className="text-gray-600">Gestisci il tuo inventario e i prezzi</p>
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
              data-testid="add-ingredient-btn"
              className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>Aggiungi Ingrediente</span>
            </Button>
          </div>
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
          <Card className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Nome Ingrediente</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Prezzo/Unità</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Unità</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Quantità in Scorta</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Valore Totale</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Fornitore</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Ultimo Acquisto</th>
                    <th className="text-center py-3 px-4 font-semibold text-gray-700">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIngredients.map((ingredient) => {
                    const totalValue = ingredient.price * ingredient.quantity_in_stock;
                    
                    return (
                      <tr key={ingredient.id} className="border-b border-gray-100 hover:bg-orange-50 transition-colors">
                        <td className="py-4 px-4">
                          <span className="text-lg font-bold text-gray-900">{ingredient.name}</span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-lg font-bold text-orange-600">
                            {formatEuro(ingredient.price)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full">
                            {ingredient.unit}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-lg font-semibold text-gray-900">
                            {ingredient.quantity_in_stock} {ingredient.unit}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-lg font-bold text-green-600">
                            {formatEuro(totalValue)}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          {ingredient.supplier ? (
                            <span className="text-sm text-gray-900">{ingredient.supplier}</span>
                          ) : (
                            <span className="text-sm text-gray-400 italic">Non specificato</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center">
                          {ingredient.last_purchase_date ? (
                            <span className="text-sm text-gray-600">{ingredient.last_purchase_date}</span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-center space-x-2">
                            <button
                              onClick={() => handleEdit(ingredient)}
                              data-testid={`edit-ingredient-${ingredient.id}`}
                              className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors flex items-center justify-center"
                              title="Modifica ingrediente"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(ingredient.id)}
                              data-testid={`delete-ingredient-${ingredient.id}`}
                              className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors flex items-center justify-center"
                              title="Elimina ingrediente"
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
                  <Label htmlFor="quantity_in_stock">Quantità in scorta</Label>
                  <Input
                    id="quantity_in_stock"
                    name="quantity_in_stock"
                    type="number"
                    step="0.01"
                    value={formData.quantity_in_stock}
                    onChange={handleChange}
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

        {/* Bulk Upload Modal */}
        {showBulkUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Caricamento Massivo Ingredienti</h2>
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
                    <li>Scarica il template Excel cliccando sul pulsante qui sotto</li>
                    <li>Compila il file con i tuoi ingredienti</li>
                    <li>Carica il file compilato</li>
                  </ol>
                </div>

                {/* Download Template */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-700 mb-4">Scarica il template Excel per iniziare</p>
                  <Button
                    onClick={handleDownloadTemplate}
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
                      id="excel-upload"
                    />
                    <label
                      htmlFor="excel-upload"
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
                      <p className="text-green-700">✓ Ingredienti creati: {uploadResult.created}</p>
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
                        Carica Ingredienti
                      </>
                    )}
                  </Button>
                </div>

                {/* Column Requirements */}
                <div className="bg-gray-50 rounded-lg p-4 text-sm">
                  <p className="font-semibold text-gray-700 mb-2">Colonne nel file Excel:</p>
                  <div className="mb-3">
                    <p className="font-semibold text-green-700 mb-1">Obbligatorie:</p>
                    <ul className="space-y-1 text-gray-600">
                      <li>• <strong>nome</strong>: Nome dell'ingrediente</li>
                      <li>• <strong>prezzo</strong>: Prezzo per unità</li>
                      <li>• <strong>unita</strong>: Unità di misura (kg, g, L, ml, pz)</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-blue-700 mb-1">Opzionali:</p>
                    <ul className="space-y-1 text-gray-600">
                      <li>• <strong>quantita</strong>: Quantità in stock (default: 0)</li>
                      <li>• <strong>fornitore</strong>: Nome fornitore</li>
                      <li>• <strong>data_acquisto</strong>: Data ultimo acquisto</li>
                    </ul>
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

export default Ingredients;
