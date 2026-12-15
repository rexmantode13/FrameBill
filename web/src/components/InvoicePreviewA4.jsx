import { formatMoney } from '../utils/currency';

export default function InvoicePreviewA4({
  business,
  agencyName,
  logoPreview,
  client,
  clientNameText,
  invoiceNumber = 'INV-2026-001',
  invoiceDate,
  dueDate,
  projectTitle,
  currency,
  lineItems,
  subtotal,
  discountAmount,
  additionalFees,
  taxDetails,
  grandTotal,
  paymentTerms,
  notes,
  signatureData,
}) {
  const displayLogo = logoPreview || business?.logo_url;
  const displayAgency = agencyName || business?.business_name || 'Your Agency';
  const displayClient = clientNameText || client?.client_name || 'Client Name';

  return (
    <div
      className="relative bg-[#0B111E] text-[#F8FAFC] rounded-xl overflow-hidden text-[12px] shadow-2xl border border-[#1E293B]"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
    >
      <div className="p-5 sm:p-8 space-y-5 relative z-10">
        {/* Top Header Banner */}
        <div className="flex flex-wrap justify-between items-center gap-4 rounded-xl border border-[#1FE098]/50 bg-[#131B2B] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {displayLogo ? (
              <img src={displayLogo} alt="Agency logo" className="h-10 max-w-[120px] object-contain rounded" />
            ) : (
              <div className="h-9 w-9 rounded-full border-2 border-[#1FE098] flex items-center justify-center shrink-0">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1FE098]" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-extrabold tracking-wide text-white uppercase truncate">
                {displayAgency}
              </p>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#1FE098] uppercase truncate">
                {projectTitle || 'Creative Studio'}
              </p>
            </div>
          </div>

          <div className="text-right ml-auto">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wider text-white leading-none">
              INVOICE
            </h1>
            <p className="text-[11px] font-medium text-[#1FE098] mt-1 tracking-wider">
              #{invoiceNumber}
            </p>
          </div>
        </div>

        {/* 3-Column Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Card 1: INVOICE TO */}
          <div className="rounded-xl bg-[#161E2E] border border-[#1F2937] p-4 space-y-1">
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#94A3B8] uppercase">
              Invoice To
            </p>
            <p className="text-sm font-bold text-white truncate">{displayClient}</p>
            {client?.company_name && (
              <p className="text-[11px] text-[#CBD5E1] truncate">{client.company_name}</p>
            )}
            {client?.state && (
              <p className="text-[11px] text-[#94A3B8] truncate">{client.state}</p>
            )}
            {client?.email && (
              <p className="text-[11px] text-[#1FE098] truncate">{client.email}</p>
            )}
          </div>

          {/* Card 2: INVOICE DETAILS */}
          <div className="rounded-xl bg-[#161E2E] border border-[#1F2937] p-4 space-y-1.5">
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#94A3B8] uppercase">
              Invoice Details
            </p>
            <div className="flex justify-between gap-2 text-[11px]">
              <span className="text-[#94A3B8]">Invoice No:</span>
              <span className="font-semibold text-white">#{invoiceNumber}</span>
            </div>
            <div className="flex justify-between gap-2 text-[11px]">
              <span className="text-[#94A3B8]">Issue Date:</span>
              <span className="font-semibold text-white">{invoiceDate || '—'}</span>
            </div>
            {dueDate && (
              <div className="flex justify-between gap-2 text-[11px]">
                <span className="text-[#94A3B8]">Due Date:</span>
                <span className="font-semibold text-white">{dueDate}</span>
              </div>
            )}
            <div className="flex justify-between gap-2 text-[11px]">
              <span className="text-[#94A3B8]">Currency:</span>
              <span className="font-semibold text-[#1FE098]">{currency || 'INR'}</span>
            </div>
          </div>

          {/* Card 3: TOTAL AMOUNT DUE */}
          <div className="rounded-xl bg-[#0D2B24] border border-[#1FE098]/70 p-4 flex flex-col justify-center items-center text-center">
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#1FE098] uppercase">
              Total Amount Due
            </p>
            <p className="text-xl sm:text-2xl font-extrabold text-white mt-1 tracking-tight">
              {formatMoney(grandTotal, currency)}
            </p>
            {dueDate && (
              <p className="text-[10px] text-[#94A3B8] mt-1">Due by {dueDate}</p>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1.5 min-w-[480px]">
            <thead>
              <tr className="bg-[#1FE098] text-[#0B111E] text-[10px] font-extrabold uppercase tracking-wider">
                <th className="py-2.5 px-3 text-left rounded-l-lg">No.</th>
                <th className="py-2.5 px-3 text-left">Item Description</th>
                <th className="py-2.5 px-3 text-left">Delivered</th>
                <th className="py-2.5 px-3 text-right">Price</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right rounded-r-lg">Total</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((row, idx) => (
                <tr key={idx} className="bg-[#161E2E] text-[11px]">
                  <td className="py-2.5 px-3 font-bold text-[#1FE098] rounded-l-lg">
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-white">
                    {row.item || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-[#94A3B8]">
                    {row.delivered_date || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#CBD5E1]">
                    {formatMoney(row.rate, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#CBD5E1]">
                    {String(row.quantity || 0).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-white rounded-r-lg">
                    {formatMoney(Number(row.quantity || 0) * Number(row.rate || 0), currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom Section: Terms/Notes (left) & Totals/Signature (right) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 items-end">
          <div className="space-y-3">
            {(paymentTerms || notes) && (
              <div className="space-y-1.5 text-[11px] text-[#94A3B8]">
                {paymentTerms && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white">
                      Terms & Conditions
                    </p>
                    <p className="mt-0.5 leading-relaxed">{paymentTerms}</p>
                  </div>
                )}
                {notes && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white">
                      Notes
                    </p>
                    <p className="mt-0.5 leading-relaxed">{notes}</p>
                  </div>
                )}
              </div>
            )}
            <p className="text-[11px] font-bold tracking-wider text-[#1FE098] uppercase">
              Thank you for your business!
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="space-y-1 text-[11px] px-1">
              <div className="flex justify-between text-[#CBD5E1]">
                <span>Sub Total</span>
                <span className="font-semibold text-white">{formatMoney(subtotal, currency)}</span>
              </div>
              {Number(taxDetails?.total_tax) > 0 && (
                <div className="flex justify-between text-[#CBD5E1]">
                  <span>Tax ({taxDetails.rate}%)</span>
                  <span className="font-semibold text-white">
                    {formatMoney(taxDetails.total_tax, currency)}
                  </span>
                </div>
              )}
              {Number(discountAmount) > 0 && (
                <div className="flex justify-between text-[#CBD5E1]">
                  <span>Discount</span>
                  <span className="font-semibold text-[#1FE098]">
                    -{formatMoney(discountAmount, currency)}
                  </span>
                </div>
              )}
              {Number(additionalFees) > 0 && (
                <div className="flex justify-between text-[#CBD5E1]">
                  <span>Additional Fees</span>
                  <span className="font-semibold text-white">
                    {formatMoney(additionalFees, currency)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center rounded-lg bg-[#1FE098] text-[#0B111E] px-4 py-2.5 font-extrabold text-sm">
              <span className="uppercase tracking-wider text-xs">Grand Total</span>
              <span>{formatMoney(grandTotal, currency)}</span>
            </div>

            <div className="pt-2 flex flex-col items-end">
              {signatureData ? (
                <img src={signatureData} alt="Signature" className="h-10 object-contain mb-1" />
              ) : (
                <div className="h-6" />
              )}
              <div className="w-36 border-t border-[#334155] pt-1 text-center">
                <p className="text-[10px] font-bold text-white uppercase tracking-wider">
                  {displayAgency}
                </p>
                <p className="text-[9px] text-[#94A3B8]">Authorized Signature</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Pill */}
        <div className="rounded-lg border border-[#1FE098]/40 bg-[#131B2B] px-4 py-2 flex flex-wrap justify-between items-center gap-2 text-[10px] text-[#CBD5E1]">
          <span>{business?.email || 'hello@framebill.io'}</span>
          {business?.gstin && <span>GSTIN: {business.gstin}</span>}
          <span>{displayAgency}</span>
        </div>
      </div>
    </div>
  );
}
