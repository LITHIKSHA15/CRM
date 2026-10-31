import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Building2,
  Users,
  LogOut,
  ChevronDown,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const Navbar: React.FC<{ onNewLeadClick: () => void }> = ({ onNewLeadClick }) => {
  const { user, tenant, logout, demoAccounts, login } = useAuth();
  const [showTenantDropdown, setShowTenantDropdown] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Workspace Indicator */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg text-slate-900 tracking-tight">Tatva<span className="text-brand-600">CRM</span></span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                Multi-Tenant SaaS
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden md:block"></div>

          {/* Active Tenant Workspace Pill */}
          <div className="relative">
            <button
              onClick={() => setShowTenantDropdown(!showTenantDropdown)}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200/80 hover:bg-teal-100/70 transition-all text-left"
              title="Click to switch workspace demo account"
            >
              <Building2 className="w-4 h-4 text-brand-600" />
              <div className="leading-tight">
                <span className="block text-xs font-semibold text-brand-900">
                  {tenant?.name || 'Workspace'}
                </span>
                <span className="block text-[10px] text-brand-600 font-mono">
                  Tenant: {tenant?.slug}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-brand-600 ml-1" />
            </button>

            {/* Tenant Switcher Dropdown */}
            {showTenantDropdown && (
              <div
                className="absolute left-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in zoom-in-95 duration-150"
                onMouseLeave={() => setShowTenantDropdown(false)}
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <ShieldCheck className="w-4 h-4 text-brand-600" />
                    <span>Switch Tenant Workspace</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Strict Data Isolation</span>
                </div>

                <div className="space-y-2">
                  {demoAccounts.map((item) => {
                    const isCurrent = item.tenant.slug === tenant?.slug;
                    return (
                      <div
                        key={item.tenant.id}
                        className={`p-2.5 rounded-lg border transition-all ${
                          isCurrent
                            ? 'bg-teal-50/60 border-teal-300'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-slate-800">{item.tenant.name}</span>
                          {isCurrent && (
                            <span className="text-[10px] bg-teal-600 text-white font-semibold px-1.5 py-0.5 rounded">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="space-y-1">
                          {item.users.map((u) => (
                            <button
                              key={u.id}
                              onClick={async () => {
                                setShowTenantDropdown(false);
                                await login(u.email);
                              }}
                              className={`w-full text-left text-xs px-2 py-1 rounded flex items-center justify-between transition-colors ${
                                user?.email === u.email
                                  ? 'bg-teal-200/50 text-teal-900 font-semibold'
                                  : 'hover:bg-slate-200/60 text-slate-600'
                              }`}
                            >
                              <span>{u.name} ({u.role})</span>
                              <span className="text-[10px] text-slate-400">{u.email}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Controls & User Profile */}
        <div className="flex items-center space-x-3">
          <button
            onClick={onNewLeadClick}
            className="hidden sm:inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm hover:shadow transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>+ New Lead</span>
          </button>

          {/* User profile */}
          <div className="flex items-center space-x-2.5 pl-3 border-l border-slate-200">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
                {user?.name?.charAt(0) || 'U'}
              </div>
            )}
            <div className="hidden lg:block text-left leading-tight">
              <span className="block text-xs font-bold text-slate-800">{user?.name}</span>
              <span className="block text-[10px] text-slate-500 font-medium">{user?.role}</span>
            </div>

            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
