import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, CreditCard, Download, Pencil, RotateCcw, Search, Trash2, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import InvoicePreviewA4 from '../components/InvoicePreviewA4';
import api from '../services/api';
import { formatMoney } from '../utils/currency';
import { exportElementToPdf } from '../utils/pdfExport';

const STATUS_BADGES = {
  draft: 'bg-canvas text-muted border-line',
  unpaid: 'bg-surface text-ink border-line',
  partially_paid: 'bg-slate-100 text-slate-700 border-slate-200',
  paid: 'bg-ink text-surface border-ink',
  overdue: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-canvas text-muted border-line line-through',
};

export default function InvoiceHistoryPage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [payInvoice, setPayInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('bank');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [pdfTarget, setPdfTarget] = useState(null);
  const printRef = useRef(null);

  const getLocalInvoices = () => {
    try {
      return JSON.parse(localStorage.getItem('framebill_local_invoices') || '[]');
    } catch {
      return [];
    }
  };

  const saveLocalInvoices = (list) => {
    localStorage.setItem('framebill_local_invoices', JSON.stringify(list));
  };

  const fetchInvoices = async () => {
    try {
      const res = await api.get('/invoices', { params: { q: search, status: statusFilter } });
      setInvoices(res.data.items || []);
    } catch {
      let local = getLocalInvoices();
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        local = local.filter(
          (inv) =>
            (inv.invoice_number || '').toLowerCase().includes(q) ||
            (inv.client_name || '').toLowerCase().includes(q) ||
            (inv.project_title || '').toLowerCase().includes(q)
        );
      }
      if (statusFilter) {
        local = local.filter((inv) => inv.status === statusFilter);
      }
      setInvoices(local);
    }
  };

  useEffect(() => {
    fetchInvoices().catch(() => {});
  }, [search, statusFilter]);

  useEffect(() => {
    if (!pdfTarget || !printRef.current) return;
    exportElementToPdf(printRef.current, `FrameBill_${pdfTarget.invoice_number || 'invoice'}.pdf`).finally(() => {
      setPdfTarget(null);
    });
  }, [pdfTarget]);

  const handleDownloadPdf = (inv) => {
    if (String(inv.id).startsWith('local-')) {
      setPdfTarget(inv);
      return;
    }
    const base = import.meta.env.VITE_API_BASE_URL || '/api';
    const link = document.createElement('a');
    link.href = `${base}/invoices/${inv.id}/pdf`;
    link.download = `FrameBill_${inv.invoice_number}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleMarkUnpaid = async (inv) => {
    try {
      if (!String(inv.id).startsWith('local-')) {
        await api.put(`/invoices/${inv.id}`, { status: 'unpaid', balance_due: inv.grand_total });
      } else {
        throw new Error('LOCAL_INVOICE');
      }
    } catch {
      const local = getLocalInvoices();
      saveLocalInvoices(
        local.map((item) =>
          item.id === inv.id ? { ...item, status: 'unpaid', balance_due: item.grand_total } : item
        )
      );
    }
    fetchInvoices();
  };

  const handleDuplicate = async (id) => {
    try {
      await api.post(`/invoices/${id}/duplicate`);
    } catch {
      const local = getLocalInvoices();
      const orig = local.find((inv) => inv.id === id);
      if (orig) {
        const copy = {
          ...orig,
          id: `local-${Date.now()}`,
          invoice_number: `INV-${String(local.length + 1).padStart(3, '0')}`,
          status: 'draft',
          created_at: new Date().toISOString(),
        };
        saveLocalInvoices([copy, ...local]);
      }
    }
    fetchInvoices();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/invoices/${deleteTarget.id}`);
    } catch {
      const updated = getLocalInvoices().filter((inv) => inv.id !== deleteTarget.id);
      saveLocalInvoices(updated);
    }
    setDeleteTarget(null);
    fetchInvoices();
  };

  const handleCancel = async (id) => {
    try {
      await api.post(`/invoices/${id}/cancel`);
    } catch {
      const updated = getLocalInvoices().map((inv) =>
        inv.id === id ? { ...inv, status: 'cancelled' } : inv
      );
      saveLocalInvoices(updated);
    }
    fetchInvoices();
  };

  const handleMarkPaid = async (inv) => {
    const remaining = Number(inv.balance_due || inv.grand_total || 0);
    if (remaining <= 0) return;
    try {
      await api.post(`/invoices/${inv.id}/payments`, {
        amount: String(remaining),
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: 'bank',
        notes: 'Marked as paid',
      });
    } catch {
      const updated = getLocalInvoices().map((item) =>
        item.id === inv.id ? { ...item, status: 'paid', balance_due: 0 } : item
      );
      saveLocalInvoices(updated);
    }
    fetchInvoices();
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payInvoice) return;
    try {
      await api.post(`/invoices/${payInvoice.id}/payments`, {
        amount: payAmount,
        payment_date: payDate,
        payment_method: payMethod,
      });
    } catch {
      const paid = Number(payAmount || 0);
      const updated = getLocalInvoices().map((item) => {
        if (item.id !== payInvoice.id) return item;
        const remaining = Math.max(0, Number(item.balance_due ?? item.grand_total ?? 0) - paid);
        return { ...item, balance_due: remaining, status: remaining === 0 ? 'paid' : 'partial' };
      });
      saveLocalInvoices(updated);
    }
    setPayInvoice(null);
    setPayAmount('');
    fetchInvoices();
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink">Invoices</h1>
        <p className="text-sm text-muted">Search, download PDFs, duplicate, and track payments.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-muted absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by invoice #, client, or project..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded bg-surface"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-line rounded bg-surface"
        >
          <option value="">All Statuses</option>
          {['draft', 'unpaid', 'partially_paid', 'paid', 'overdue', 'cancelled'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      {payInvoice && (
        <form onSubmit={handleRecordPayment} className="bg-surface border border-line rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold">Record Payment for {payInvoice.invoice_number}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Amount ({payInvoice.currency})</label>
              <input type="number" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 text-sm border border-line rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input type="date" required value={payDate} onChange={(e) => setPayDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-line rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Method</label>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full px-3 py-2 text-sm border border-line rounded bg-surface">
                <option value="bank">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="paypal">PayPal</option>
                <option value="cash">Cash</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 text-sm font-medium bg-ink text-surface rounded">Save Payment</button>
            <button type="button" onClick={() => setPayInvoice(null)} className="px-4 py-2 text-sm border border-line rounded">Cancel</button>
          </div>
        </form>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-semibold text-ink">Delete Invoice?</h3>
            <p className="text-sm text-muted">
              Are you sure you want to delete <strong>{deleteTarget.invoice_number}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 text-sm border border-line rounded-lg">
                Cancel
              </button>
              <button onClick={handleDelete} className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-surface border border-line rounded-lg overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-canvas border-b border-line text-xs text-muted uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Invoice #</th>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Due</th>
              <th className="px-4 py-3 font-medium text-right">Total</th>
              <th className="px-4 py-3 font-medium text-right">Balance</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted">No invoices yet.</td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-canvas/50">
                  <td className="px-4 py-3 font-medium">{inv.invoice_number}</td>
                  <td className="px-4 py-3">{inv.client_snapshot?.client_name || '—'}</td>
                  <td className="px-4 py-3 text-muted">{inv.invoice_date}</td>
                  <td className="px-4 py-3 text-muted">{inv.due_date}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatMoney(inv.grand_total, inv.currency)}</td>
                  <td className="px-4 py-3 text-right">{formatMoney(inv.balance_due, inv.currency)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 text-xs border rounded capitalize ${STATUS_BADGES[inv.status] || STATUS_BADGES.draft}`}>
                      {inv.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button onClick={() => navigate(`/invoices/${inv.id}/edit`)} title="Edit Invoice" className="p-1 text-muted hover:text-ink">
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    <button onClick={() => handleDownloadPdf(inv)} title="Download PDF" className="p-1 text-muted hover:text-ink">
                      <Download className="w-4 h-4 inline" />
                    </button>
                    <button onClick={() => handleDuplicate(inv.id)} title="Duplicate" className="p-1 text-muted hover:text-ink">
                      <Copy className="w-4 h-4 inline" />
                    </button>
                    {inv.status !== 'unpaid' && inv.status !== 'cancelled' && (
                      <button
                        onClick={() => handleMarkUnpaid(inv)}
                        title="Mark as Unpaid"
                        className="p-1 text-muted hover:text-amber-600"
                      >
                        <RotateCcw className="w-4 h-4 inline" />
                      </button>
                    )}
                    {inv.status !== 'paid' && inv.status !== 'cancelled' && (
                      <>
                        <button
                          onClick={() => handleMarkPaid(inv)}
                          title="Mark as Paid"
                          className="p-1 text-muted hover:text-emerald-600"
                        >
                          <CheckCircle2 className="w-4 h-4 inline" />
                        </button>
                        <button
                          onClick={() => {
                            setPayInvoice(inv);
                            setPayAmount(inv.balance_due);
                          }}
                          title="Record Payment"
                          className="p-1 text-muted hover:text-ink"
                        >
                          <CreditCard className="w-4 h-4 inline" />
                        </button>
                      </>
                    )}
                    {inv.status !== 'cancelled' && inv.status !== 'paid' && (
                      <button onClick={() => handleCancel(inv.id)} title="Cancel Invoice" className="p-1 text-muted hover:text-amber-600">
                        <XCircle className="w-4 h-4 inline" />
                      </button>
                    )}
                    <button onClick={() => setDeleteTarget(inv)} title="Delete Invoice" className="p-1 text-muted hover:text-red-600">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pdfTarget && (
        <div className="fixed -left-[9999px] top-0 w-[794px] bg-white pointer-events-none" aria-hidden="true">
          <div ref={printRef}>
            <InvoicePreviewA4
              business={null}
              agencyName=""
              logoPreview=""
              client={pdfTarget.client_snapshot}
              clientNameText={pdfTarget.client_name || pdfTarget.client_snapshot?.client_name || ''}
              invoiceDate={pdfTarget.invoice_date}
              dueDate={pdfTarget.due_date}
              deliveryDate={pdfTarget.delivery_date}
              projectTitle={pdfTarget.project_title}
              currency={pdfTarget.currency}
              lineItems={pdfTarget.line_items || []}
              subtotal={pdfTarget.subtotal || pdfTarget.grand_total}
              discountAmount="0.00"
              additionalFees={pdfTarget.additional_fees || '0.00'}
              taxDetails={null}
              grandTotal={pdfTarget.grand_total}
              paymentTerms={pdfTarget.payment_terms}
              notes={pdfTarget.notes}
            />
          </div>
        </div>
      )}
    </div>
  );
}
