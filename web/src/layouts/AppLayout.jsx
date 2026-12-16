import { Building2, FilePlus2, FileText, LayoutDashboard, LayoutTemplate, LogOut, Settings, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/invoices/new', label: 'Create Invoice', icon: FilePlus2 },
  { to: '/invoices', label: 'All Invoices', icon: FileText },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/business', label: 'Business Profile', icon: Building2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] text-[#111315]">
      <aside className="w-60 bg-[#111315] text-white flex flex-col justify-between p-4">
        <div>
          <div className="px-2 py-3 mb-4 border-b border-white/10 flex items-center gap-2.5">
            <span className="w-6 h-6 rounded bg-white text-[#111315] flex items-center justify-center text-xs font-bold">F</span>
            <span className="text-base font-semibold tracking-tight">FrameBill</span>
          </div>
          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => {
                  const noHighlight =
                    to === '/invoices/new' ||
                    to === '/invoices' ||
                    to === '/invoices/new?template=editorial';
                  return `flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-lg transition ${
                    isActive && !noHighlight
                      ? 'bg-[#23262A] text-white font-medium'
                      : 'text-neutral-400 hover:text-white hover:bg-[#1C1F23]'
                  }`;
                }}
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
