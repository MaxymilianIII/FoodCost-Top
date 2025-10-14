import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Users, Download, TrendingUp, Package, BookOpen, Search, Trash2, AlertTriangle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Admin = ({ user, onLogout }) => {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');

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

      const [usersRes, statsRes] = await Promise.all([
        axios.get(`${API}/admin/users`, config),
        axios.get(`${API}/admin/stats`, config)
      ]);

      setUsers(usersRes.data);
      setStats(statsRes.data);
      setError('');
    } catch (error) {
      console.error('Error fetching admin data:', error);
      if (error.response?.status === 403) {
        setError('Accesso negato: solo amministratori possono accedere a questa pagina');
      } else {
        setError('Errore nel caricamento dei dati');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, userEmail) => {
    if (!window.confirm(
      `⚠️ ATTENZIONE!\n\nSei sicuro di voler eliminare l'account di:\n${userEmail}\n\n` +
      `Questa azione:\n` +
      `• Eliminerà l'account utente\n` +
      `• Cancellerà TUTTI gli ingredienti\n` +
      `• Cancellerà TUTTE le ricette\n` +
      `• Cancellerà TUTTI i menu\n` +
      `• Cancellerà TUTTE le sessioni\n\n` +
      `Questa operazione è IRREVERSIBILE!\n\n` +
      `Digitare OK per confermare`
    )) {
      return;
    }

    // Double confirmation
    const confirmation = prompt(
      `Per confermare l'eliminazione, digita esattamente:\nELIMINA ${userEmail}`
    );

    if (confirmation !== `ELIMINA ${userEmail}`) {
      alert('Eliminazione annullata. Il testo di conferma non corrisponde.');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/admin/users/${userId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });

      alert('✅ Account eliminato con successo');
      // Refresh users list
      fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      alert(`Errore nell'eliminazione: ${error.response?.data?.detail || error.message}`);
    }
  };

  const handleExportEmails = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/admin/export-emails`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true,
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'users_emails.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting emails:', error);
      alert('Errore nell\'esportazione delle email');
    }
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('it-IT', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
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

  if (error) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <Card className="p-12 text-center">
          <p className="text-red-600 text-lg mb-4">{error}</p>
        </Card>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      <div data-testid="admin-page" className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
            <p className="text-gray-600">Gestione utenti e statistiche piattaforma</p>
          </div>
          <Button
            onClick={handleExportEmails}
            data-testid="export-emails-btn"
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
          >
            <Download className="w-5 h-5" />
            <span>Esporta Email CSV</span>
          </Button>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="p-6 hover:shadow-lg transition-shadow bg-gradient-to-br from-blue-50 to-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-700 mb-1">Utenti Totali</p>
                  <p className="text-4xl font-bold text-blue-900" data-testid="total-users">
                    {stats.total_users}
                  </p>
                </div>
                <Users className="w-12 h-12 text-blue-600 opacity-80" />
              </div>
            </Card>

            <Card className="p-6 hover:shadow-lg transition-shadow bg-gradient-to-br from-green-50 to-green-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-700 mb-1">Nuovi Oggi</p>
                  <p className="text-4xl font-bold text-green-900" data-testid="users-today">
                    {stats.users_today}
                  </p>
                </div>
                <TrendingUp className="w-12 h-12 text-green-600 opacity-80" />
              </div>
            </Card>

            <Card className="p-6 hover:shadow-lg transition-shadow bg-gradient-to-br from-purple-50 to-purple-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-700 mb-1">Questa Settimana</p>
                  <p className="text-4xl font-bold text-purple-900" data-testid="users-week">
                    {stats.users_this_week}
                  </p>
                </div>
                <Users className="w-12 h-12 text-purple-600 opacity-80" />
              </div>
            </Card>

            <Card className="p-6 hover:shadow-lg transition-shadow bg-gradient-to-br from-orange-50 to-orange-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-orange-700 mb-1">Questo Mese</p>
                  <p className="text-4xl font-bold text-orange-900" data-testid="users-month">
                    {stats.users_this_month}
                  </p>
                </div>
                <Users className="w-12 h-12 text-orange-600 opacity-80" />
              </div>
            </Card>

            <Card className="p-6 hover:shadow-lg transition-shadow bg-gradient-to-br from-pink-50 to-pink-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-pink-700 mb-1">Ricette Totali</p>
                  <p className="text-4xl font-bold text-pink-900">
                    {stats.total_recipes}
                  </p>
                </div>
                <BookOpen className="w-12 h-12 text-pink-600 opacity-80" />
              </div>
            </Card>

            <Card className="p-6 hover:shadow-lg transition-shadow bg-gradient-to-br from-teal-50 to-teal-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-teal-700 mb-1">Ingredienti Totali</p>
                  <p className="text-4xl font-bold text-teal-900">
                    {stats.total_ingredients}
                  </p>
                </div>
                <Package className="w-12 h-12 text-teal-600 opacity-80" />
              </div>
            </Card>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Cerca utenti per email o nome..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="search-users-input"
            className="pl-10"
          />
        </div>

        {/* Users Table */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Utenti Registrati ({filteredUsers.length})
          </h2>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Email</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Nome</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Data Registrazione</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-700">Admin</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-700">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-8 text-gray-500">
                      Nessun utente trovato
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-900">{u.email}</td>
                      <td className="py-3 px-4 text-gray-900">{u.name}</td>
                      <td className="py-3 px-4 text-gray-600">{formatDate(u.created_at)}</td>
                      <td className="py-3 px-4 text-center">
                        {u.is_admin ? (
                          <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full">
                            Admin
                          </span>
                        ) : (
                          <span className="inline-block px-3 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                            Utente
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {u.email === user?.email ? (
                          <span className="text-xs text-gray-400 italic">Account corrente</span>
                        ) : (
                          <Button
                            onClick={() => handleDeleteUser(u.id, u.email)}
                            variant="destructive"
                            size="sm"
                            className="bg-red-600 hover:bg-red-700 text-white flex items-center space-x-1"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Elimina</span>
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Admin;
