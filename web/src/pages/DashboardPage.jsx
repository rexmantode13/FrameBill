import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  FilePlus2,
  FileText,
  LogOut,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatMoney } from '../utils/currency';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    api
      .get('/analytics/overview')
      .then((res) => setOverview(res.data))
      .catch(() => {
        try {
          const local = JSON.parse(localStorage.getItem('framebill_local_invoices') || '[]');
          const statusCounts = {};
          const totalsByCurrency = {};
          local.forEach((inv) => {
            const st = inv.status || 'draft';
            statusCounts[st] = (statusCounts[st] || 0) + 1;
            const cur = inv.currency || 'INR';
            if (!totalsByCurrency[cur]) {
              totalsByCurrency[cur] = { invoiced: 0, paid: 0, pending: 0 };
            }
            const total = parseFloat(inv.grand_total) || 0;
            const balance = parseFloat(inv.balance_due ?? total) || 0;
            totalsByCurrency[cur].invoiced += total;
            if (st === 'paid') {
              totalsByCurrency[cur].paid += total;
            } else if (st !== 'cancelled' && st !== 'draft') {
              totalsByCurrency[cur].pending += balance;
            }
          });
          setOverview({
            total_invoices: local.length,
            status_counts: statusCounts,
            totals_by_currency: totalsByCurrency,
          });
        } catch {
          // ignore storage errors
        }
      });
    api
      .get('/analytics/revenue')
      .then((res) => setRevenue(res.data || []))
      .catch(() => {});
  }, []);

  const counts = overview?.status_counts || {};
  const currencies = Object.entries(overview?.totals_by_currency || {});
  const primaryCurrency = currencies[0]?.[0] || 'INR';
  const primaryInvoiced = currencies[0]?.[1]?.invoiced || '0.00';

  const handleSearch = (e) => {
    e.preventDefault();
    navigate('/invoices');
  };

  return (
    <div className="max-w-6xl space-y-6 text-[#111827]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoices..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E7E5E0] rounded-xl text-[#111827] placeholder-[#6B7280] focus:outline-none focus:border-[#1E2F23]"
          />
        </form>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Notifications"
            className="p-2 bg-white border border-[#E7E5E0] rounded-xl text-[#6B7280] hover:text-[#111827] transition"
          >
            <Bell className="w-4 h-4" />
          </button>
          <Link
            to="/invoices/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#111315] text-white rounded-xl hover:bg-neutral-800 transition"
          >
            Create Invoice <Plus className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2 pl-2 border-l border-[#E7E5E0]">
            <span className="text-xs font-medium text-[#111827] hidden sm:inline">{user?.name}</span>
            <button
              type="button"
              onClick={logout}
              title="Log out"
              className="p-2 bg-white border border-[#E7E5E0] rounded-xl text-[#6B7280] hover:text-[#111827] transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Greeting */}
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#111827]">
          Welcome back, {user?.name?.split(' ')[0] || 'Creator'}!
        </h1>
        <p className="text-sm text-[#6B7280] mt-1">Here's what's happening with your invoices today.</p>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: FileText,
            label: 'Total Invoices',
            value: overview?.total_invoices ?? Object.values(counts).reduce((a, b) => a + b, 0),
          },
          { icon: CheckCircle2, label: 'Paid Invoices', value: counts.paid ?? 0 },
          {
            icon: Clock,
            label: 'Pending Invoices',
            value: (counts.unpaid ?? 0) + (counts.partially_paid ?? 0) + (counts.overdue ?? 0),
          },
          { icon: DollarSign, label: 'Total Revenue', value: formatMoney(primaryInvoiced, primaryCurrency) },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-white border border-[#E7E5E0] rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-[#EBF0E9] flex items-center justify-center">
                <Icon className="w-4 h-4 text-[#1E2F23]" />
              </div>
              <svg className="w-16 h-6 text-[#2F5233]" viewBox="0 0 64 24" fill="none">
                <path d="M2 20 L16 14 L28 17 L42 8 L54 11 L62 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-semibold text-[#111827]">{value}</p>
              <p className="text-xs text-[#6B7280] mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Middle Row: Revenue Overview + Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E7E5E0] rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-[#111827]">Revenue Overview</h2>
            <span className="text-xs text-[#6B7280]">Monthly</span>
          </div>
          {revenue.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-sm text-[#6B7280] border border-dashed border-[#E7E5E0] rounded-lg">
              Create your first invoice to see monthly revenue trends.
            </div>
          ) : (
            <div className="space-y-3">
              {revenue.slice(-6).map((r) => (
                <div key={`${r.month}-${r.currency}`} className="flex items-center justify-between text-sm">
                  <span className="text-[#6B7280]">{r.month}</span>
                  <span className="font-medium text-[#111827]">{formatMoney(r.revenue, r.currency)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E7E5E0] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#111827]">Recent Invoices</h2>
            <Link to="/invoices" className="text-xs text-[#6B7280] hover:text-[#111827] inline-flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {(overview?.recent_invoices || []).length === 0 ? (
            <p className="text-sm text-[#6B7280] py-8 text-center">No invoices yet.</p>
          ) : (
            <ul className="divide-y divide-[#E7E5E0]">
              {overview.recent_invoices.map((inv) => (
                <li key={inv.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#F8F7F4] border border-[#E7E5E0] flex items-center justify-center shrink-0">
                      <FileText className="w-3.5 h-3.5 text-[#1E2F23]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#111827] truncate">{inv.client_name}</p>
                      <p className="text-xs text-[#6B7280]">{inv.invoice_number}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium text-[#111827]">{formatMoney(inv.grand_total, inv.currency)}</p>
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] rounded-full capitalize ${
                        inv.status === 'paid'
                          ? 'bg-[#EBF0E9] text-[#1E2F23]'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {inv.status.replace('_', ' ')}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
