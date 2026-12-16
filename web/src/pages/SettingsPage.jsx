import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function SettingsPage() {
  const [theme, setTheme] = useState(() => localStorage.getItem('framebill_theme') || 'light');
  const [defaultCurrency, setDefaultCurrency] = useState(() => localStorage.getItem('framebill_default_currency') || 'INR');

  useEffect(() => {
    localStorage.setItem('framebill_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('framebill_default_currency', defaultCurrency);
  }, [defaultCurrency]);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-[#6B7280]">Customize your FrameBill appearance and preferences.</p>
      </div>

      <div className="bg-white text-neutral-900 border border-[#E7E5E0] rounded-xl p-6 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">Appearance</h2>
          <p className="text-xs text-neutral-500 mt-0.5">Switch between Light and Dark mode.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition ${
              theme === 'light'
                ? 'bg-[#1E2F23] text-white border-[#1E2F23]'
                : 'border-[#E7E5E0] text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" /> Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition ${
              theme === 'dark'
                ? 'bg-white text-black border-white'
                : 'border-[#E7E5E0] text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" /> Dark
          </button>
        </div>
      </div>

      <div className="bg-white text-neutral-900 border border-[#E7E5E0] rounded-xl p-6 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">Default Currency</h2>
          <p className="text-xs text-neutral-500 mt-0.5">Pre-selected currency when creating new invoices.</p>
        </div>
        <select
          value={defaultCurrency}
          onChange={(e) => setDefaultCurrency(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-lg border border-[#E7E5E0] bg-white text-[#111827]"
        >
          <option value="INR">INR (₹)</option>
          <option value="USD">USD ($)</option>
          <option value="EUR">EUR (€)</option>
          <option value="GBP">GBP (£)</option>
        </select>
      </div>
    </div>
  );
}
