/**
 * Prints/exports a DOM element (such as InvoicePreviewA4) to A4 PDF via the browser's native
 * print engine so Unicode symbols like ₹ render accurately and all text remains selectable.
 */
export async function exportElementToPdf(element, filename = 'FrameBill_Invoice.pdf') {
  if (!element) return;

  const prevTitle = document.title;
  document.title = filename.replace(/\.pdf$/i, '');

  const printRoot = document.createElement('div');
  printRoot.id = 'framebill-print-root';
  printRoot.appendChild(element.cloneNode(true));

  const style = document.createElement('style');
  style.id = 'framebill-print-style';
  style.textContent = `
    @media print {
      @page { size: A4 portrait; margin: 0; }
      body > *:not(#framebill-print-root) { display: none !important; }
      #framebill-print-root {
        display: block !important;
        width: 210mm !important;
        margin: 0 auto !important;
        background: #ffffff !important;
      }
    }
    @media screen {
      #framebill-print-root { display: none; }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(printRoot);

  try {
    window.print();
  } finally {
    document.title = prevTitle;
    printRoot.remove();
    style.remove();
  }
}
