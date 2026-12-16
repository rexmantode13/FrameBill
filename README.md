# FrameBill 🧾

**FrameBill** is a Modern Invoice Generator built for creative studios, tech agencies, video editors, freelancers. Design, preview, manage, and export print-ready A4 PDF Invoices in under a minute.

---

## Why FrameBill? ( Pros & Advantages )

- **Built for Creatives & Agencies**: Includes **Delivered** dates per line item.
- **Fast Workflow**: One-click **Mark as Paid / Unpaid**, Invoice duplication, client autofill, and Real-Time Dashboard KPIs.
**Project** tracking, and tailored templates ( Editorial Minimal, CraftVision, WebCraft) instead of generic corporate forms.
- **Exact A4 PDF Export**: What you see in the live preview is exactly what you download — fitted to A4 with selectable, copyable text and crisp Unicode currency symbols (`₹`, `$`, `€`, `£`).
- **Works Online & Offline**: Automatic `localStorage` fallback ensures you can create invoices, save drafts, and manage clients even without an active backend connection.
- **Smart Tax & Multi-Currency Support**: Supports GST calculation, discounts, additional fees, and multiple currencies (`INR`, `USD`, `EUR`, `GBP`) with `DD-MM-YYYY` date formatting.

---

## How FrameBill Differs from Traditional Invoice Makers

| Feature | Traditional Invoice Makers | FrameBill |
| :--- | :--- | :--- |
| **Target Audience** | Generic retail / accounting | Tech Agencies, Video editors & Creative Studios  |
| **Templates** | Cluttered or rigid layouts | 3 clean, modern A4 templates (**Editorial Minimal**, **CraftVision**, **WebCraft**) |
| **PDF Output** | Often rasterized or misaligned | Fitted A4 layout with **selectable/copyable text** |
| **Offline Mode** | Requires constant server/login | Seamless `localStorage` fallback for invoices & clients |
| **Line Items** | Basic item + price | Includes **Delivered Date**, **Quantity**, **Unit Price**, and **Total** |

---

## Tech Stack

- **Frontend (`web/`)**: React 18, Vite 6, Tailwind CSS, React Router 7, Lucide Icons, Vitest
- **Backend (`api/`)**: FastAPI, Uvicorn, Pydantic v2, PyMongo, ReportLab, PyJWT
- **Deployment**: Vercel (`web/vercel.json`) & Render (`render.yaml`)

---

## Local Setup

### Frontend (`web/`)
```bash
cd web
npm install
npm run dev
```
Runs at `http://localhost:5173/`.

### Backend (`api/`)
```bash
cd api
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Copy `api/.env.example` to `api/.env` and configure your environment variables.


---

## 🧛 Author


**Rex Mantode**
- GitHub: [rexmantode13](https://github.com/rexmantode13)

