import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const TEMPLATES = [
  {
    id: 'classic',
    name: 'Editorial Minimal',
    desc: 'Clean white A4 layout with charcoal highlights.',
    bg: 'bg-white',
    bar: 'bg-neutral-700',
    accent: null,
  },
  {
    id: 'craftvision',
    name: 'CraftVision',
    desc: 'Warm Ivory canvas with gold & charcoal diagonal accents for Creatives / Creative studios & Video Editors.',
    bg: 'bg-[#FDF9F2]',
    bar: 'bg-[#1D1B18]',
    accent: 'linear-gradient(135deg, #1D1B18 0%, #C89B54 55%, transparent 55%)',
  },
  {
    id: 'webcraft',
    name: 'WebCraft',
    desc: 'Crisp white layout with deep navy & blue diagonal accents for Tech Agencies & Developers.',
    bg: 'bg-white',
    bar: 'bg-[#0A224E]',
    accent: 'linear-gradient(135deg, #0A224E 0%, #1D5BD6 55%, transparent 55%)',
  },
];

export default function TemplatesPage() {
  const navigate = useNavigate();

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink">Invoice Templates</h1>
        <p className="text-sm text-muted">
          Choose a template to create a new invoice with your studio details and items.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {TEMPLATES.map((tpl) => (
          <div
            key={tpl.id}
            className="bg-surface border border-line rounded-xl overflow-hidden flex flex-col justify-between hover:border-ink transition"
          >
            <div className={`relative h-40 ${tpl.bg} p-4 border-b border-line overflow-hidden`}>
              {tpl.accent && (
                <div
                  className="absolute top-0 right-0 w-28 h-12 opacity-90"
                  style={{ background: tpl.accent }}
                />
              )}
              <div className="flex items-center justify-between mb-4">
                <div className={`w-7 h-7 rounded-md ${tpl.bar}`} />
                <span className="font-serif text-base text-neutral-900">Invoice</span>
              </div>
              <div className={`h-3 w-full rounded ${tpl.bar} mb-2`} />
              <div className="space-y-1.5">
                <div className="h-2 w-3/4 bg-neutral-200 rounded" />
                <div className="h-2 w-1/2 bg-neutral-200 rounded" />
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">{tpl.name}</h2>
                <p className="text-xs text-muted mt-1 leading-relaxed">{tpl.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/invoices/new?template=${tpl.id}`)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-ink text-surface rounded-lg hover:bg-neutral-800 transition"
              >
                Use Template <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
