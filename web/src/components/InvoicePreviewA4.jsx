import { formatMoney } from '../utils/currency';

function formatDate(val) {
  if (!val) return '';
  const m = String(val).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return val;
}

const TEMPLATE_THEMES = {
  classic: {
    containerBg: 'bg-white',
    accentBar: 'bg-neutral-700 text-white',
    headerAccent: null,
  },
  craftvision: {
    containerBg: 'bg-[#FDF9F2]',
    accentBar: 'bg-[#1D1B18] text-white',
    headerAccent: 'linear-gradient(135deg, #1D1B18 0%, #C89B54 55%, transparent 55%)',
    footerAccent: 'linear-gradient(315deg, #1D1B18 0%, #C89B54 45%, transparent 45%)',
  },
  webcraft: {
    containerBg: 'bg-white',
    accentBar: 'bg-[#0A224E] text-white',
    headerAccent: 'linear-gradient(135deg, #0A224E 0%, #1D5BD6 55%, transparent 55%)',
    footerAccent: 'linear-gradient(315deg, #0A224E 0%, #1D5BD6 45%, transparent 45%)',
  },
};

export default function InvoicePreviewA4({
  business,
  agencyName,
  logoPreview,
  client,
  clientNameText,
  invoiceNumber = 'INV-2026-001',
  invoiceDate,
  dueDate,
  deliveryDate,
  projectTitle,
  currency,
  lineItems,
  subtotal,
  discountAmount,
  additionalFees,
  taxDetails,
  taxRate,
  grandTotal,
  paymentTerms,
  notes,
  template = 'classic',
}) {
  const theme = TEMPLATE_THEMES[template] || TEMPLATE_THEMES.classic;
  const displayAgency = agencyName || business?.business_name || 'Your Studio';
  const displayClient = client?.client_name || clientNameText || 'Client Name';
  const logoSrc = logoPreview || business?.logo_url;
  const initials =
    displayAgency
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'FB';

  return (
    <div
      className={`relative overflow-hidden w-full max-w-[794px] mx-auto ${theme.containerBg} text-neutral-900 p-10 text-[13.5px] leading-relaxed font-sans select-text`}
      style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
    >
      {theme.headerAccent && (
        <div
          className="pointer-events-none absolute top-0 right-0 w-72 h-24 opacity-90"
          style={{ background: theme.headerAccent }}
          aria-hidden="true"
        />
      )}

      {/* Header: Logo + Agency stacked on left, Editorial "Invoice" on right */}
      <div className="relative flex items-start justify-between pb-6">
        <div className="space-y-2">
          {logoSrc ? (
            <img src={logoSrc} alt="Logo" className="w-16 h-16 object-contain" />
          ) : (
            <div
              className={`w-16 h-16 rounded-xl ${theme.accentBar} flex items-center justify-center font-serif text-xl font-semibold tracking-wider`}
            >
              {initials}
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-neutral-900 tracking-wide uppercase">
              {displayAgency}
            </p>
            {business?.tagline && (
              <p className="text-xs text-neutral-500">{business.tagline}</p>
            )}
          </div>
        </div>

        <h1 className="mt-5 font-serif text-4xl font-normal tracking-tight text-neutral-900">
          Invoice
        </h1>
      </div>

      {/* Billed To & Invoice Details */}
      <div className="relative flex flex-wrap items-start justify-between gap-6 pb-8 text-[14px]">
        <div className="space-y-0.5 max-w-[55%] mt-3">
          <p className="text-[15.5px] font-semibold text-neutral-900 mb-1">Billed to:</p>
          <p className="font-medium text-neutral-900">{displayClient}</p>
          {client?.company_name && <p className="text-neutral-600">{client.company_name}</p>}
          {client?.phone && <p className="text-neutral-600">{client.phone}</p>}
          {client?.email && <p className="text-neutral-600">{client.email}</p>}
          {client?.billing_address && <p className="text-neutral-600">{client.billing_address}</p>}
          {(client?.city || client?.state || client?.postal_code) && (
            <p className="text-neutral-600">
              {[client.city, client.state, client.postal_code].filter(Boolean).join(', ')}
            </p>
          )}
          {projectTitle && (
            <p className="text-neutral-700 pt-1">
              <span className="font-semibold text-neutral-900">Project:</span> {projectTitle}
            </p>
          )}
        </div>

        <div className="text-right space-y-1">
          <p className="font-semibold text-neutral-900">Invoice No. {invoiceNumber}</p>
          {invoiceDate && (
            <p className="font-medium text-neutral-900">Issue Date: {formatDate(invoiceDate)}</p>
          )}
          {dueDate && (
            <p className="font-medium text-neutral-900">Due Date: {formatDate(dueDate)}</p>
          )}
          {deliveryDate && (
            <p className="font-medium text-neutral-900">Delivered: {formatDate(deliveryDate)}</p>
          )}
          {paymentTerms && (
            <p className="font-medium text-neutral-900">Payment Term - {paymentTerms}</p>
          )}
        </div>
      </div>

      {/* Line Items Table */}
      <table className="relative w-full border-collapse mb-6">
        <thead>
          <tr
            className={`${theme.accentBar} text-left`}
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
          >
            <th className="py-2.5 px-3 font-semibold rounded-l-md w-[42%]">Item</th>
            <th className="py-2.5 px-3 font-semibold">Delivered</th>
            <th className="py-2.5 px-3 font-semibold text-center">Quantity</th>
            <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
            <th className="py-2.5 px-3 font-semibold text-right rounded-r-md">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-300 border-b border-neutral-300">
          {lineItems.map((row, idx) => {
            const qty = parseFloat(row.quantity) || 0;
            const rate = parseFloat(row.rate) || 0;
            const lineTotal = qty * rate;
            return (
              <tr key={idx}>
                <td className="py-3 pr-3 font-medium text-neutral-900">
                  {row.item || 'Untitled Service'}
                </td>
                <td className="py-3 px-3 text-neutral-600">
                  {formatDate(row.delivered_date) || '—'}
                </td>
                <td className="py-3 px-3 text-center text-neutral-800">{qty}</td>
                <td className="py-3 px-3 text-right text-neutral-800">
                  {formatMoney(rate, currency)}
                </td>
                <td className="py-3 pl-3 text-right font-medium text-neutral-900">
                  {formatMoney(lineTotal, currency)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Totals */}
      <div className="relative flex justify-end mb-10">
        <div className="w-72 space-y-2">
          <div className="flex justify-between px-3 text-neutral-800">
            <span className="font-semibold">Subtotal</span>
            <span>{formatMoney(subtotal, currency)}</span>
          </div>
          {parseFloat(discountAmount) > 0 && (
            <div className="flex justify-between px-3 text-neutral-600">
              <span>Discount</span>
              <span>-{formatMoney(discountAmount, currency)}</span>
            </div>
          )}
          {parseFloat(additionalFees) > 0 && (
            <div className="flex justify-between px-3 text-neutral-600">
              <span>Additional Fees</span>
              <span>{formatMoney(additionalFees, currency)}</span>
            </div>
          )}
          {taxDetails?.lines?.length > 0 ? (
            taxDetails.lines.map((t, i) => (
              <div key={i} className="flex justify-between px-3 text-neutral-800">
                <span className="font-semibold">{t.label}</span>
                <span>{formatMoney(t.amount, currency)}</span>
              </div>
            ))
          ) : parseFloat(taxRate) > 0 ? (
            <div className="flex justify-between px-3 text-neutral-800">
              <span className="font-semibold">GST ({taxRate}%)</span>
              <span>
                {formatMoney(((parseFloat(subtotal) || 0) * parseFloat(taxRate)) / 100, currency)}
              </span>
            </div>
          ) : (
            <div className="flex justify-between px-3 text-neutral-800">
              <span className="font-semibold">GST (0%)</span>
              <span>{formatMoney(0, currency)}</span>
            </div>
          )}
          <div
            className={`flex justify-between items-center ${theme.accentBar} px-4 py-2.5 mt-2 rounded-md`}
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
          >
            <span className="text-sm font-bold">Total</span>
            <span className="text-base font-bold">{formatMoney(grandTotal, currency)}</span>
          </div>
        </div>
      </div>

      {/* Bottom: Terms & Conditions and Notes */}
      {(paymentTerms || notes || business?.bank_details) && (
        <div className="relative pt-4 border-t border-neutral-200 space-y-3">
          {paymentTerms && (
            <div className="space-y-1">
              <p className="text-[15.5px] font-semibold text-neutral-900">Terms &amp; Conditions</p>
              <p className="text-[13.5px] text-neutral-600 whitespace-pre-line">{paymentTerms}</p>
            </div>
          )}
          {notes && (
            <div className="space-y-1">
              <p className="text-[15.5px] font-semibold text-neutral-900">Notes</p>
              <p className="text-[13.5px] text-neutral-600 whitespace-pre-line">{notes}</p>
            </div>
          )}
          {business?.bank_details && (
            <p className="text-[13.5px] text-neutral-600">{business.bank_details}</p>
          )}
        </div>
      )}

      {theme.footerAccent && (
        <div
          className="pointer-events-none absolute bottom-0 right-0 w-72 h-20 opacity-90"
          style={{ background: theme.footerAccent }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
