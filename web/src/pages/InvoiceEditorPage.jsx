import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Plus, Trash2, Upload, X } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import InvoicePreviewA4 from '../components/InvoicePreviewA4';
import api from '../services/api';
import { CURRENCIES, formatMoney } from '../utils/currency';
import { exportElementToPdf } from '../utils/pdfExport';
import { SERVICE_PRESETS } from '../utils/presets';

export default function InvoiceEditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState(() => searchParams.get('template') || 'classic');
  const [business, setBusiness] = useState(null);
  const [agencyName, setAgencyName] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [clients, setClients] = useState([]);
  const [clientId, setClientId] = useState('');
  const [clientNameText, setClientNameText] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  const [deliveryDate, setDeliveryDate] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [lineItems, setLineItems] = useState([{ item: 'YouTube Long-Form Editing', delivered_date: '', quantity: '1', rate: '3000' }]);
  const [discountType, setDiscountType] = useState('fixed');
  const [discountValue, setDiscountValue] = useState('0');
  const [additionalFees, setAdditionalFees] = useState('0');
  const [taxMode, setTaxMode] = useState('gst');
  const [taxRate, setTaxRate] = useState('18');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [notes, setNotes] = useState('Thank you for choosing our video editing services.');
  const [signatureData, setSignatureData] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [issuedInvoice, setIssuedInvoice] = useState(null);
  const printRef = useRef(null);

  useEffect(() => {
    api.get('/business').then((r) => {
      setBusiness(r.data);
      if (r.data?.business_name) setAgencyName(r.data.business_name);
    }).catch(() => {});
    api.get('/clients', { params: { limit: 100 } }).then((r) => {
      const list = r.data.items || [];
      setClients(list);
      if (!id && list[0]) {
        setClientId(list[0].id);
        setClientNameText(list[0].client_name);
      }
    }).catch(() => {});
    if (id) {
      const populateForm = (inv) => {
        setClientNameText(inv.client_snapshot?.client_name || inv.client_name || '');
        setInvoiceDate(inv.invoice_date || '');
        setDueDate(inv.due_date || '');
        setProjectTitle(inv.project_title || '');
        setCurrency(inv.currency || 'INR');
        setLineItems(inv.line_items?.length ? inv.line_items : [{ item: '', delivered_date: '', quantity: '1', rate: '0' }]);
        setDiscountType(inv.discount_type || 'fixed');
        setDiscountValue(String(inv.discount_value ?? '0'));
        setAdditionalFees(String(inv.additional_fees ?? '0'));
        setTaxMode(inv.tax_details?.mode || inv.tax_mode || 'none');
        setTaxRate(String(inv.tax_details?.rate ?? inv.tax_rate ?? '0'));
        setPaymentTerms(inv.payment_terms || '');
        setNotes(inv.notes || '');
        setSignatureData(inv.signature_data || '');
      };

      api.get(`/invoices/${id}`).then((r) => populateForm(r.data)).catch(() => {
        try {
          const local = JSON.parse(localStorage.getItem('framebill_local_invoices') || '[]');
          const found = local.find((item) => item.id === id);
          if (found) populateForm(found);
        } catch {
          // ignore
        }
      });
    }
  }, [id]);

  const selectedClient = useMemo(() => clients.find((c) => c.id === clientId), [clients, clientId]);

  const totals = useMemo(() => {
    const subtotal = lineItems.reduce(
      (acc, r) => acc + Math.max(0, Number(r.quantity || 0)) * Math.max(0, Number(r.rate || 0)),
      0
    );
    const disc = discountType === 'percent' ? (subtotal * Number(discountValue || 0)) / 100 : Number(discountValue || 0);
    const clampedDisc = Math.min(subtotal, Math.max(0, disc));
    const fees = Math.max(0, Number(additionalFees || 0));
    const taxable = Math.max(0, subtotal - clampedDisc + fees);
    const rate = Math.max(0, Number(taxRate || 0));
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    let totalTax = 0;
    let gstType = 'none';

    if (taxMode === 'gst' && rate > 0) {
      const sameState =
        business?.state &&
        selectedClient?.state &&
        business.state.trim().toLowerCase() === selectedClient.state.trim().toLowerCase();
      if (sameState) {
        gstType = 'cgst_sgst';
        cgst = (taxable * (rate / 2)) / 100;
        sgst = cgst;
        totalTax = cgst + sgst;
      } else {
        gstType = 'igst';
        igst = (taxable * rate) / 100;
        totalTax = igst;
      }
    } else if (taxMode === 'custom' && rate > 0) {
      gstType = 'custom';
      totalTax = (taxable * rate) / 100;
    }

    return {
      subtotal: subtotal.toFixed(2),
      discountAmount: clampedDisc.toFixed(2),
      additionalFees: fees.toFixed(2),
      taxDetails: {
        mode: taxMode,
        gst_type: gstType,
        rate: rate.toFixed(2),
        cgst: cgst.toFixed(2),
        sgst: sgst.toFixed(2),
        igst: igst.toFixed(2),
        total_tax: totalTax.toFixed(2),
      },
      grandTotal: (taxable + totalTax).toFixed(2),
    };
  }, [lineItems, discountType, discountValue, additionalFees, taxMode, taxRate, business, selectedClient]);

  const addRow = (presetName = '') => {
    setLineItems((prev) => [...prev, { item: presetName, delivered_date: '', quantity: '1', rate: '0' }]);
  };

  const updateRow = (idx, field, val) => {
    setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const removeRow = (idx) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveLocalClient = (name) => {
    const trimmed = (name || '').trim();
    if (!trimmed) return;
    try {
      const stored = JSON.parse(localStorage.getItem('framebill_local_clients') || '[]');
      const exists = stored.some((c) => (c.client_name || '').toLowerCase() === trimmed.toLowerCase());
      if (!exists) {
        const newClient = {
          id: `local-client-${Date.now()}`,
          client_name: trimmed,
          company_name: '',
          email: '',
          phone: '',
          country: 'India',
        };
        localStorage.setItem('framebill_local_clients', JSON.stringify([newClient, ...stored]));
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleDownloadPdf = async (invId, invNumber) => {
    if (!invId || String(invId).startsWith('local-')) {
      await exportElementToPdf(printRef.current, `FrameBill_${invNumber || 'invoice'}.pdf`);
      return;
    }
    const base = import.meta.env.VITE_API_BASE_URL || '/api';
    const link = document.createElement('a');
    link.href = `${base}/invoices/${invId}/pdf`;
    link.download = `FrameBill_${invNumber || 'invoice'}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSave = async (status) => {
    if (!clientId && !clientNameText.trim()) {
      setErrorMsg('Please enter or select a client name.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    const payload = {
      client_id: clientId,
      client_name: clientNameText.trim(),
      invoice_date: invoiceDate,
      due_date: dueDate,
      delivery_date: deliveryDate,
      project_title: projectTitle,
      currency,
      line_items: lineItems.map((row) => ({
        item: row.item || 'Service',
        delivered_date: row.delivered_date || '',
        quantity: String(row.quantity ?? '1'),
        rate: String(row.rate ?? '0'),
      })),
      discount_type: discountType,
      discount_value: String(discountValue ?? '0'),
      additional_fees: String(additionalFees ?? '0'),
      tax_mode: taxMode,
      tax_rate: String(taxRate ?? '0'),
      payment_terms: paymentTerms,
      notes,
      signature_data: signatureData,
      status,
    };
    try {
      let savedData = null;
      if (id && !String(id).startsWith('local-')) {
        const res = await api.put(`/invoices/${id}`, payload);
        savedData = res.data;
      } else if (!id) {
        const res = await api.post('/invoices', payload);
        savedData = res.data;
      } else {
        throw new Error('LOCAL_INVOICE');
      }
      saveLocalClient(clientNameText);
      if (status === 'unpaid') {
        setIssuedInvoice(savedData || { ...payload, id: id || `local-${Date.now()}`, invoice_number: 'INV-001' });
      } else {
        navigate('/invoices');
      }
    } catch (err) {
      if (err?.message === 'LOCAL_INVOICE' || !err?.response || err.response.status >= 500 || err.response.status === 401 || err.response.status === 404 || err.code === 'ERR_NETWORK') {
        const stored = JSON.parse(localStorage.getItem('framebill_local_invoices') || '[]');
        const existing = id ? stored.find((inv) => inv.id === id) : null;
        const localRecord = {
          ...payload,
          id: id || `local-${Date.now()}`,
          invoice_number: existing?.invoice_number || `INV-${String(stored.length + 1).padStart(3, '0')}`,
          client_snapshot: { client_name: clientNameText.trim() },
          subtotal: totals.subtotal,
          grand_total: totals.grandTotal,
          balance_due: status === 'paid' ? 0 : totals.grandTotal,
          created_at: existing?.created_at || new Date().toISOString(),
        };
        const updated = id
          ? stored.map((inv) => (inv.id === id ? localRecord : inv))
          : [localRecord, ...stored];
        localStorage.setItem('framebill_local_invoices', JSON.stringify(updated));
        saveLocalClient(clientNameText);
        if (status === 'unpaid') {
          setIssuedInvoice(localRecord);
        } else {
          navigate('/invoices');
        }
        return;
      }
      setErrorMsg(err.response?.data?.detail || 'Failed to save invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setClientId('');
    setClientNameText('');
    setProjectTitle('');
    setLineItems([{ item: '', delivered_date: '', quantity: 1, rate: 0 }]);
    setDiscountValue(0);
    setAdditionalFees(0);
    setPaymentTerms('');
    setNotes('');
    setSignatureData('');
    setErrorMsg('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Create Invoice</h1>
            <p className="text-sm text-muted">Build and preview your invoice in under a minute.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm border border-line rounded-lg bg-surface hover:bg-canvas transition"
            >
              <Eye className="w-4 h-4" /> Preview
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-4 py-2 text-sm border border-line rounded-lg bg-surface hover:bg-canvas transition"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('unpaid')}
              className="px-5 py-2 text-sm font-medium bg-ink text-surface rounded-lg hover:bg-neutral-800 transition"
            >
              {saving ? 'Saving...' : 'Issue Invoice'}
            </button>
          </div>
        </div>

        {errorMsg && <div className="p-3 text-xs border border-red-200 bg-red-50 text-red-700 rounded">{errorMsg}</div>}

        <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="agency_name" className="block text-xs font-medium mb-1">Your Agency Name</label>
              <input
                id="agency_name"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                placeholder="e.g. CutCraft Studio"
                className="w-full px-3 py-2 text-sm border border-line rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Agency Logo (1 logo)</label>
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs border border-line rounded cursor-pointer hover:bg-canvas w-full">
                <Upload className="w-3.5 h-3.5" />
                <span>{logoPreview ? 'Logo selected' : 'Upload agency logo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setLogoPreview(URL.createObjectURL(file));
                  }}
                />
              </label>
            </div>
            <div>
              <label htmlFor="client_select" className="block text-xs font-medium mb-1">Client *</label>
              <input
                id="client_select"
                list="client-options"
                value={clientNameText}
                onChange={(e) => {
                  const val = e.target.value;
                  setClientNameText(val);
                  const found = clients.find((c) => c.client_name === val);
                  setClientId(found ? found.id : '');
                }}
                placeholder="Type or select a client..."
                className="w-full px-3 py-2 text-sm border border-line rounded bg-surface"
              />
              <datalist id="client-options">
                {clients.map((c) => (
                  <option key={c.id} value={c.client_name} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="project_title" className="block text-xs font-medium mb-1">Service Offers</label>
              <input
                id="project_title"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g. Monthly Editing & Web Retainer"
                className="w-full px-3 py-2 text-sm border border-line rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Invoice Date</label>
              <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-line rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-line rounded" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Payment Terms / Method</label>
              <select value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className="w-full px-3 py-2 text-sm border border-line rounded bg-surface">
                <option value="">Select payment terms...</option>
                {['UPI', 'Net Banking', 'Bank Transfer', 'Cash', 'PayPal', 'Due on Receipt', 'Net 7', 'Net 15', 'Net 30', 'Custom'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line">
            <div>
              <label className="block text-xs font-medium mb-1">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="px-3 py-2 text-sm border border-line rounded bg-surface">
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Line Items</h2>
            <select
              onChange={(e) => {
                if (e.target.value) addRow(e.target.value);
                e.target.value = '';
              }}
              className="px-2.5 py-1.5 text-xs border border-line rounded bg-surface"
            >
              <option value="">+ Add Preset Service...</option>
              {SERVICE_PRESETS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-muted text-left">
                <th className="py-2">Item</th>
                <th className="py-2 w-32">Delivered</th>
                <th className="py-2 w-20">Quantity</th>
                <th className="py-2 w-28">Rate</th>
                <th className="py-2 w-28 text-right">Amount</th>
                <th className="py-2 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lineItems.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-2">
                    <input
                      value={row.item}
                      onChange={(e) => updateRow(idx, 'item', e.target.value)}
                      placeholder="Service description"
                      className="w-full px-2 py-1.5 text-sm border border-line rounded"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="date"
                      value={row.delivered_date || ''}
                      onChange={(e) => updateRow(idx, 'delivered_date', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-line rounded"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={row.quantity}
                      onChange={(e) => updateRow(idx, 'quantity', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-line rounded"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.rate}
                      onChange={(e) => updateRow(idx, 'rate', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-line rounded"
                    />
                  </td>
                  <td className="py-2 text-right font-medium">
                    {formatMoney(Math.max(0, Number(row.quantity || 0)) * Math.max(0, Number(row.rate || 0)), currency)}
                  </td>
                  <td className="py-2 text-right">
                    <button type="button" onClick={() => removeRow(idx)} className="text-muted hover:text-red-600" aria-label="Remove item">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <button type="button" onClick={() => addRow('')} className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:underline">
            <Plus className="w-3.5 h-3.5" /> Add Custom Item
          </button>
        </div>

        <div className="bg-surface border border-line rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Discount ({discountType === 'percent' ? '%' : currency})</label>
            <div className="flex gap-1">
              <select value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="px-2 py-2 text-xs border border-line rounded bg-surface">
                <option value="fixed">Fixed</option>
                <option value="percent">%</option>
              </select>
              <input type="number" min="0" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="w-full px-2 py-2 text-sm border border-line rounded" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Additional Fees</label>
            <input type="number" min="0" value={additionalFees} onChange={(e) => setAdditionalFees(e.target.value)} className="w-full px-3 py-2 text-sm border border-line rounded" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Tax Mode & Rate (%)</label>
            <div className="flex gap-1">
              <select value={taxMode} onChange={(e) => setTaxMode(e.target.value)} className="px-2 py-2 text-xs border border-line rounded bg-surface">
                <option value="none">None</option>
                <option value="gst">GST</option>
                <option value="custom">Custom</option>
              </select>
              <input type="number" min="0" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full px-2 py-2 text-sm border border-line rounded" />
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium mb-1">Terms &amp; Conditions</label>
            <textarea
              rows={2}
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="Enter terms & conditions..."
              className="w-full px-3 py-2 text-sm border border-line rounded bg-surface"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
              className="w-full px-3 py-2 text-sm border border-line rounded resize-none overflow-hidden"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium mb-1">Digital Signature (Optional)</label>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs border border-line rounded cursor-pointer hover:bg-canvas flex-1">
                <Upload className="w-3.5 h-3.5" />
                <span>{signatureData ? 'Signature uploaded' : 'Upload signature image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setSignatureData(String(reader.result || ''));
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
              {signatureData && (
                <button
                  type="button"
                  onClick={() => setSignatureData('')}
                  className="px-3 py-2 text-xs border border-red-200 text-red-600 rounded hover:bg-red-50 transition"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 text-[13px] font-medium text-muted border border-line rounded-lg hover:text-ink hover:bg-surface transition"
          >
            Reset
          </button>
        </div>

      </div>

      <div className="fixed -left-[9999px] top-0 w-[794px] bg-white pointer-events-none" aria-hidden="true">
        <div ref={printRef}>
          <InvoicePreviewA4
            business={business}
            agencyName={agencyName}
            logoPreview={logoPreview}
            client={selectedClient}
            clientNameText={clientNameText}
            invoiceDate={invoiceDate}
            dueDate={dueDate}
            deliveryDate={deliveryDate}
            projectTitle={projectTitle}
            currency={currency}
            lineItems={lineItems}
            subtotal={totals.subtotal}
            discountAmount={totals.discountAmount}
            additionalFees={totals.additionalFees}
            taxDetails={totals.taxDetails}
            taxRate={taxRate}
            grandTotal={totals.grandTotal}
            paymentTerms={paymentTerms}
            notes={notes}
            template={template}
          />
        </div>
      </div>

      {issuedInvoice && (
        <div
          onClick={() => setIssuedInvoice(null)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-line"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-base font-semibold text-ink">Invoice Issued</span>
              <button
                type="button"
                aria-label="Close download popup"
                onClick={() => setIssuedInvoice(null)}
                className="p-1.5 rounded-lg border border-line text-ink hover:bg-canvas transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-muted">
              Invoice <span className="font-medium text-ink">{issuedInvoice.invoice_number}</span> for{' '}
              <span className="font-medium text-ink">{issuedInvoice.client_name || clientNameText}</span> has been saved.
            </p>
            <div className="flex pt-2">
              <button
                type="button"
                onClick={() => handleDownloadPdf(issuedInvoice.id, issuedInvoice.invoice_number)}
                className="w-full px-4 py-2 text-sm font-medium bg-ink text-surface rounded-lg hover:bg-neutral-800 transition"
              >
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {showPreview && (
        <div
          onClick={() => setShowPreview(false)}
          className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-4 pt-10 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface rounded-xl max-w-3xl w-full p-6 space-y-4 relative shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm font-semibold text-ink">Invoice Preview</span>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setShowPreview(false)}
                className="p-1.5 rounded-lg border border-line text-ink hover:bg-canvas transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <InvoicePreviewA4
              business={business}
              agencyName={agencyName}
              logoPreview={logoPreview}
              client={selectedClient}
              clientNameText={clientNameText}
              invoiceDate={invoiceDate}
              dueDate={dueDate}
              deliveryDate={deliveryDate}
              projectTitle={projectTitle}
              currency={currency}
              lineItems={lineItems}
              subtotal={totals.subtotal}
              discountAmount={totals.discountAmount}
              additionalFees={totals.additionalFees}
              taxDetails={totals.taxDetails}
              taxRate={taxRate}
              grandTotal={totals.grandTotal}
              paymentTerms={paymentTerms}
              notes={notes}
              template={template}
            />
          </div>
        </div>
      )}
    </div>
  );
}
