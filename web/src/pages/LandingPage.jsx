import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Briefcase,
  Building2,
  Calculator,
  Download,
  FileText,
  Globe,
  Menu,
  Minus,
  Palette,
  PenTool,
  Plus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  User,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Reveal from '../components/Reveal';

const FAQS = [
  ['Is this invoice generator free to use?', 'Yes, you can create, customize, and download professional A4 PDF invoices for free.'],
  ['Do I need to create an account?', 'Yes, a quick free account lets you save your agency logo, clients, and invoice history securely.'],
  ['Can I download invoices as PDF?', 'Yes, every invoice generates a crisp, print-ready A4 PDF via our backend ReportLab engine.'],
  ['Can I add my company logo?', 'Yes, upload your agency logo once and it appears on every invoice and PDF automatically.'],
  ['Can I create invoices for international clients?', 'Yes, FrameBill supports INR, USD, EUR, GBP, AED, CAD, AUD, and SGD with live exchange rates.'],
  ['Can I add taxes and discounts?', 'Yes, configure GST (CGST+SGST or IGST), custom tax %, fixed or percentage discounts, and additional fees.'],
  ['Can I edit an invoice after creating it?', 'Draft invoices can be edited anytime; issued invoices preserve their exact snapshot for accounting accuracy.'],
  ['Is my business information secure?', 'Yes, all data is isolated per user with encrypted passwords and httpOnly JWT authentication.'],
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [spot, setSpot] = useState({ x: 50, y: 30 });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleHeroMove = (e) => {
    if (window.matchMedia?.('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col selection:bg-white selection:text-black">
      {/* Sticky Navbar */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#050505]/80 backdrop-blur-md border-b border-white/10'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight group">
            <span className="w-7 h-7 rounded-md bg-gradient-to-br from-white via-neutral-200 to-neutral-400 text-black flex items-center justify-center text-xs font-bold shadow-[0_2px_10px_rgba(255,255,255,0.25),inset_0_1px_1px_rgba(255,255,255,0.9)] transition-transform duration-300 group-hover:scale-105">
              F
            </span>
            FrameBill
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-[#A1A1AA]">
            {[
              ['#features', 'Features'],
              ['#how-it-works', 'How it works'],
              ['#who-its-for', 'Who it’s for'],
              ['#faq', 'FAQ'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="relative py-1 hover:text-white transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-white after:transition-all after:duration-300 hover:after:w-full"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <Link to="/login" className="text-sm text-[#A1A1AA] hover:text-white transition">
              Sign in
            </Link>
            <Link
              to="/register"
              className="group inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-white text-black rounded-full hover:bg-neutral-200 transition active:scale-[0.98]"
            >
              Create Invoice
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 text-white/80 hover:text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-[#0B0B0B] border-b border-white/10 px-6 py-4 space-y-3 text-sm">
            <a href="#features" onClick={() => setMobileOpen(false)} className="block text-[#A1A1AA] hover:text-white">Features</a>
            <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="block text-[#A1A1AA] hover:text-white">How it works</a>
            <a href="#who-its-for" onClick={() => setMobileOpen(false)} className="block text-[#A1A1AA] hover:text-white">Who it’s for</a>
            <a href="#faq" onClick={() => setMobileOpen(false)} className="block text-[#A1A1AA] hover:text-white">FAQ</a>
            <div className="pt-2 flex gap-3">
              <Link to="/login" className="px-4 py-2 border border-white/15 rounded-full text-xs">Sign in</Link>
              <Link to="/register" className="px-4 py-2 bg-white text-black rounded-full text-xs font-medium">Create Invoice</Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Cinematic Hero */}
        <section
          onMouseMove={handleHeroMove}
          className="relative overflow-hidden border-b border-white/10"
          style={{
            backgroundImage: `radial-gradient(600px circle at ${spot.x}% ${spot.y}%, rgba(255,255,255,0.06), transparent 60%)`,
          }}
        >
          <div className="max-w-6xl mx-auto px-6 pt-20 pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <Reveal>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-[#A1A1AA]">
                  <Sparkles className="w-3.5 h-3.5 text-white" /> Built for Creators & Agencies
                </span>
              </Reveal>
              <Reveal delay={80}>
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.08]">
                  Create invoices that look as good as <span className="text-[#A1A1AA]">your work.</span>
                </h1>
              </Reveal>
              <Reveal delay={160}>
                <p className="text-base sm:text-lg text-[#A1A1AA] max-w-xl leading-relaxed">
                  Create professional invoices in minutes. Customize, preview and download your invoices with ease.
                </p>
              </Reveal>
              <Reveal delay={240}>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    to="/register"
                    className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium bg-white text-black rounded-full hover:bg-neutral-200 transition active:scale-[0.98]"
                  >
                    Create Invoice
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                  <a
                    href="#how-it-works"
                    className="px-6 py-3.5 text-sm font-medium text-white border border-white/15 rounded-full hover:border-white/35 transition"
                  >
                    See How It Works
                  </a>
                </div>
              </Reveal>
            </div>

            {/* Floating Invoice Preview Mockup */}
            <Reveal delay={200} className="lg:col-span-5 lg:col-start-8">
              <div
                onMouseMove={(e) => {
                  if (window.matchMedia?.('(pointer: coarse)').matches) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  const px = (e.clientX - r.left) / r.width - 0.5;
                  const py = (e.clientY - r.top) / r.height - 0.5;
                  setTilt({ rx: -py * 4, ry: px * 4 });
                }}
                onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
                style={{
                  transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                  transition: 'transform 180ms ease-out',
                }}
                className="bg-[#111111] border border-white/10 hover:border-white/25 rounded-xl p-5 shadow-2xl"
              >
                <div className="flex justify-between items-start border-b border-white/10 pb-4 mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-[#A1A1AA]">Agency</p>
                    <p className="text-base font-semibold mt-0.5">FrameBill Studio</p>
                  </div>
                  <div className="text-right text-xs text-[#A1A1AA]">
                    <p className="text-white font-semibold">INV-2026-001</p>
                    <p>Due: Net 15</p>
                  </div>
                </div>
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#A1A1AA]">YouTube Long-Form Editing</span>
                    <span className="font-medium">₹6,000.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A1A1AA]">Color Grading</span>
                    <span className="font-medium">₹1,500.00</span>
                  </div>
                </div>
                <div className="border-t border-white/10 mt-4 pt-4 flex justify-between items-center">
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Total (incl. 18% GST)</p>
                    <p className="text-lg font-semibold">₹8,850.00</p>
                  </div>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white text-black rounded-lg hover:bg-neutral-200 transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PDF
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="flex justify-center pb-6">
            <a href="#trust" aria-label="Scroll down" className="text-[#A1A1AA] hover:text-white animate-bounce">
              <ArrowDown className="w-4 h-4" />
            </a>
          </div>
        </section>

        {/* Trust Strip */}
        <section id="trust" className="bg-[#0B0B0B] border-b border-white/10 py-10">
          <div className="max-w-6xl mx-auto px-6 text-center space-y-5">
            <p className="text-xs uppercase tracking-widest text-[#A1A1AA]">
              Made for independent professionals and growing businesses
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {[
                [User, 'Freelancers'],
                [Video, 'Content Creators'],
                [Sparkles, 'Creative Studios'],
                [Building2, 'Marketing Agencies'],
                [Briefcase, 'Consultants'],
                [Store, 'Small Businesses'],
              ].map(([Icon, item]) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111111] border border-white/10 text-sm font-medium text-white/90 hover:border-white/25 transition"
                >
                  <Icon className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Features */}
        <section id="features" className="max-w-6xl mx-auto px-6 py-24">
          <Reveal>
            <div className="max-w-xl mb-12">
              <p className="text-xs uppercase tracking-widest text-[#A1A1AA] mb-2">Features</p>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Everything you need. Nothing you don't.</h2>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              [Zap, 'Create in minutes', 'Add your agency details, client info and video editing services without complicated forms.'],
              [FileText, 'Instant A4 PDFs', 'Download polished, print-ready black-and-white A4 PDFs generated on the server.'],
              [Calculator, 'Automatic calculations', 'Calculate subtotals, GST (CGST+SGST / IGST), discounts and balances automatically.'],
              [Palette, 'Your brand, your invoice', 'Upload your agency logo once and include your bank/UPI payment instructions.'],
              [Globe, 'Multi-currency support', 'Bill in INR, USD, EUR, GBP, AED, CAD, AUD, or SGD with exchange-rate snapshots.'],
              [Smartphone, 'Works on every device', 'Create, preview and manage invoices from desktop, tablet or mobile.'],
            ].map(([Icon, title, desc], idx) => (
              <Reveal key={title} delay={idx * 80}>
                <div className="group bg-[#111111] border border-white/10 hover:border-white/30 hover:-translate-y-1 hover:scale-[1.015] transition-all duration-300 rounded-xl p-6 h-full">
                  <div className="w-10 h-10 rounded-lg bg-[#171717] border border-white/10 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-105">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="text-sm text-[#A1A1AA] mt-2 leading-relaxed">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-[#0B0B0B] border-y border-white/10 py-24">
          <div className="max-w-5xl mx-auto px-6">
            <Reveal>
              <div className="text-center mb-14">
                <p className="text-xs uppercase tracking-widest text-[#A1A1AA] mb-2">How It Works</p>
                <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Three simple steps. One professional invoice.</h2>
              </div>
            </Reveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                ['01', 'Add Your Details', 'Enter your agency name, logo, client and delivery date.'],
                ['02', 'Customize Your Invoice', 'Pick video editing presets, rates, currency and GST.'],
                ['03', 'Download & Send', 'Export your A4 PDF and track partial or full payments.'],
              ].map(([num, title, desc], idx) => (
                <Reveal key={num} delay={idx * 100}>
                  <div className="bg-[#111111] border border-white/10 hover:border-white/25 hover:scale-[1.015] transition-all duration-300 rounded-xl p-6">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#171717] border border-white/10 text-xs font-mono text-white">
                      {num}
                    </span>
                    <h3 className="text-lg font-semibold mt-3">{title}</h3>
                    <p className="text-sm text-[#A1A1AA] mt-2">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Who It's For */}
        <section id="who-its-for" className="max-w-6xl mx-auto px-6 py-24">
          <Reveal>
            <div className="max-w-xl mb-12">
              <p className="text-xs uppercase tracking-widest text-[#A1A1AA] mb-2">Who It’s For</p>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Built for people who do great work.</h2>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              [User, 'Freelancers', 'Spend less time invoicing and more time delivering client work.'],
              [Video, 'Content Creators', 'Invoice brands, sponsorships and collaborations professionally.'],
              [Building2, 'Agency Owners', 'Generate consistent, branded invoices for retainers and projects.'],
              [PenTool, 'Designers', 'Present creative deliverables with clean, distraction-free layouts.'],
              [Briefcase, 'Consultants', 'Itemize hours, rates and payment terms with total clarity.'],
              [Store, 'Small Businesses', 'Track paid, unpaid and overdue invoices in one place.'],
            ].map(([Icon, title, desc], idx) => (
              <Reveal key={title} delay={idx * 60}>
                <div className="bg-[#111111] border border-white/10 hover:border-white/25 hover:scale-[1.015] transition-all duration-300 rounded-xl p-6">
                  <Icon className="w-4 h-4 text-white/80 mb-3" />
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="text-sm text-[#A1A1AA] mt-1.5">{desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Why Choose Us */}
        <section className="max-w-4xl mx-auto px-6 pb-24">
          <Reveal>
            <h2 className="text-2xl md:text-3xl font-semibold text-center mb-8">Professional invoicing, minus the complexity.</h2>
            <div className="bg-[#111111] border border-white/10 rounded-xl overflow-hidden">
              <div className="grid grid-cols-2 bg-[#171717] border-b border-white/10 text-sm font-semibold">
                <div className="p-4 text-[#A1A1AA]">Traditional invoicing</div>
                <div className="p-4 text-white">FrameBill</div>
              </div>
              {[
                ['Complicated software', 'Simple, focused interface'],
                ['Manual calculations', 'Automatic totals, GST & discounts'],
                ['Generic layouts', 'Clean, branded A4 PDFs'],
                ['Time-consuming formatting', 'Ready-to-use video editing presets'],
              ].map(([left, right], idx) => (
                <Reveal key={left} delay={idx * 90}>
                  <div className="group grid grid-cols-2 border-b last:border-b-0 border-white/10 text-sm hover:bg-[#171717] transition-all duration-300">
                    <div className="p-4 text-[#A1A1AA] group-hover:text-white/60 transition-colors">{left}</div>
                    <div className="p-4 font-medium text-white group-hover:translate-x-1.5 transition-transform duration-300">{right}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </Reveal>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-3xl mx-auto px-6 pb-24">
          <Reveal>
            <h2 className="text-2xl md:text-3xl font-semibold text-center mb-8">Frequently Asked Questions</h2>
          </Reveal>
          <div className="space-y-3">
            {FAQS.map(([q, a], idx) => (
              <div key={q} className="bg-[#111111] border border-white/10 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-5 py-4 text-left text-sm font-medium flex items-center justify-between hover:bg-[#171717] transition"
                >
                  {q}
                  {openFaq === idx ? <Minus className="w-4 h-4 text-[#A1A1AA]" /> : <Plus className="w-4 h-4 text-[#A1A1AA]" />}
                </button>
                {openFaq === idx && <p className="px-5 pb-4 text-sm text-[#A1A1AA]">{a}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-6xl mx-auto px-6 pb-24">
          <Reveal>
            <div className="bg-[#111111] border border-white/15 rounded-2xl p-10 md:p-14 flex flex-wrap items-center justify-between gap-6">
              <div>
                <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Your next invoice deserves to look better.</h2>
                <p className="text-base text-[#A1A1AA] mt-2">Create your first professional invoice today.</p>
              </div>
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium bg-white text-black rounded-full hover:bg-neutral-200 transition"
              >
                Create Your First Invoice
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="bg-[#050505] border-t border-white/10 py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-2 text-white font-semibold">
            <ShieldCheck className="w-4 h-4" /> FrameBill
          </div>
          <div className="flex gap-6">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#how-it-works" className="hover:text-white transition">How it works</a>
            <a href="#who-its-for" className="hover:text-white transition">Who it’s for</a>
            <a href="#faq" className="hover:text-white transition">FAQ</a>
          </div>
          <span>© {new Date().getFullYear()} FrameBill. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
