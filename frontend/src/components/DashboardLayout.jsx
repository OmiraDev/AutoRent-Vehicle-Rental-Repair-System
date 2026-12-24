import { useState } from "react";

const DEFAULT_NAV = [
  { key: "dashboard", label: "Dashboard", path: "/" },
  { key: "vehicles", label: "Vehicles", path: "/vehicles" },
  { key: "bookings", label: "Bookings", path: "/bookings" },
  { key: "maintenance", label: "Maintenance", path: "/maintenance" },
];

export default function DashboardLayout({ title = "AutoRent", subtitle = "", activeKey = "vehicles", navItems = DEFAULT_NAV, onNavigate, actions, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const handleNavClick = (e, item) => { if (onNavigate) { e.preventDefault(); onNavigate(item); } setSidebarOpen(false); };
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-slate-900 focus:text-white focus:px-3 focus:py-2 focus:rounded">Skip to main content</a>
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setSidebarOpen((p) => !p)} aria-expanded={sidebarOpen} aria-controls="dashboard-sidebar" aria-label="Toggle navigation menu" className="lg:hidden px-2.5 py-1.5 rounded border border-slate-300 text-sm font-medium">Menu</button>
          <div>
            <h1 className="text-lg font-semibold leading-tight">{title}</h1>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      <div className="flex-1 flex relative">
        <aside id="dashboard-sidebar" aria-label="Primary navigation" className={`${sidebarOpen ? "block" : "hidden"} lg:block w-60 shrink-0 bg-white border-r border-slate-200 p-4`}>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = item.key === activeKey;
              return (
                <a key={item.key} href={item.path} aria-current={isActive ? "page" : undefined} onClick={(e) => handleNavClick(e, item)} className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}>{item.label}</a>
              );
            })}
          </nav>
        </aside>
        <main id="main-content" className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
