import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api from '../services/api';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const getLocalClients = () => {
    try {
      return JSON.parse(localStorage.getItem('framebill_local_clients') || '[]');
    } catch {
      return [];
    }
  };

  const saveLocalClients = (list) => {
    localStorage.setItem('framebill_local_clients', JSON.stringify(list));
  };

  const fetchClients = async (q = '') => {
    try {
      const res = await api.get('/clients', { params: { q } });
      const apiClients = res.data.items || [];
      const localClients = getLocalClients();
      const merged = [...apiClients];
      localClients.forEach((lc) => {
        if (!merged.some((ac) => (ac.client_name || '').toLowerCase() === (lc.client_name || '').toLowerCase())) {
          merged.push(lc);
        }
      });
      setClients(merged);
    } catch {
      let local = getLocalClients();
      if (q.trim()) {
        const query = q.trim().toLowerCase();
        local = local.filter(
          (c) =>
            (c.client_name || '').toLowerCase().includes(query) ||
            (c.company_name || '').toLowerCase().includes(query) ||
            (c.email || '').toLowerCase().includes(query)
        );
      }
      setClients(local);
    }
  };

  useEffect(() => {
    fetchClients(search).catch(() => {});
  }, [search]);

  const openNew = () => {
    setEditingId(null);
    reset({
      client_name: '',
      company_name: '',
      email: '',
      phone: '',
      billing_address: '',
      city: '',
      state: '',
      country: 'India',
      postal_code: '',
      gstin: '',
    });
    setShowForm(true);
  };

  const openEdit = (client) => {
    setEditingId(client.id);
    reset(client);
    setShowForm(true);
  };

  const onSubmit = async (data) => {
    const payload = { ...data, email: data.email || null };
    try {
      if (editingId && !String(editingId).startsWith('local-')) {
        await api.put(`/clients/${editingId}`, payload);
      } else if (!editingId) {
        await api.post('/clients', payload);
      } else {
        throw new Error('LOCAL_CLIENT');
      }
    } catch {
      const local = getLocalClients();
      if (editingId) {
        saveLocalClients(local.map((c) => (c.id === editingId ? { ...c, ...payload } : c)));
      } else {
        saveLocalClients([{ ...payload, id: `local-client-${Date.now()}` }, ...local]);
      }
    }
    setShowForm(false);
    fetchClients(search);
  };

  const handleDelete = async (id) => {
    try {
      if (!String(id).startsWith('local-')) {
        await api.delete(`/clients/${id}`);
      } else {
        throw new Error('LOCAL_CLIENT');
      }
    } catch {
      saveLocalClients(getLocalClients().filter((c) => c.id !== id));
    }
    fetchClients(search);
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-ink">Clients</h1>
          <p className="text-sm text-muted">Manage your video editing clients for quick invoice autofill.</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-ink text-surface rounded hover:bg-neutral-800 transition"
        >
          <Plus className="w-4 h-4" />
          Add Client
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-muted absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search clients by name, company, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded bg-surface focus:outline-none focus:border-ink"
        />
      </div>

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="bg-surface border border-line rounded-lg p-6 space-y-4">
          <h2 className="text-sm font-semibold">{editingId ? 'Edit Client' : 'New Client'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="client_name" className="block text-xs font-medium mb-1">Client Name *</label>
              <input id="client_name" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('client_name', { required: 'Client name is required' })} />
              {errors.client_name && <p className="text-xs text-red-600 mt-1">{errors.client_name.message}</p>}
            </div>
            <div>
              <label htmlFor="company_name" className="block text-xs font-medium mb-1">Company</label>
              <input id="company_name" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('company_name')} />
            </div>
            <div>
              <label htmlFor="client_email" className="block text-xs font-medium mb-1">Email</label>
              <input id="client_email" type="email" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('email')} />
            </div>
            <div>
              <label htmlFor="client_phone" className="block text-xs font-medium mb-1">Phone</label>
              <input id="client_phone" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('phone')} />
            </div>
            <div>
              <label htmlFor="client_state" className="block text-xs font-medium mb-1">State</label>
              <input id="client_state" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('state')} />
            </div>
            <div>
              <label htmlFor="client_gstin" className="block text-xs font-medium mb-1">GSTIN</label>
              <input id="client_gstin" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('gstin')} />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm font-medium bg-ink text-surface rounded">
              {isSubmitting ? 'Saving...' : 'Save Client'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm border border-line rounded">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-canvas border-b border-line text-xs text-muted uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">State</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {clients.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">No clients found.</td>
              </tr>
            ) : (
              clients.map((c) => (
                <tr key={c.id} className="hover:bg-canvas/50">
                  <td className="px-4 py-3 font-medium">{c.client_name}</td>
                  <td className="px-4 py-3 text-muted">{c.company_name || '—'}</td>
                  <td className="px-4 py-3 text-muted">{c.email || '—'}</td>
                  <td className="px-4 py-3 text-muted">{c.state || '—'}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => openEdit(c)} className="p-1 text-muted hover:text-ink" aria-label="Edit">
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    <button onClick={() => handleDelete(c.id)} className="p-1 text-muted hover:text-red-600" aria-label="Delete">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
