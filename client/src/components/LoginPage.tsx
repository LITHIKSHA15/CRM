import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Layers, ShieldCheck, ArrowRight, Lock, Mail, Building2, UserCheck } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, demoAccounts, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
    setIsSubmitting(true);
    try {
      await login(demoEmail, 'password123');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-slate-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-teal-400 items-center justify-center text-white shadow-xl shadow-brand-500/20 mb-4">
          <Layers className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          Tatva<span className="text-brand-400">CRM</span>
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Multi-Tenant SaaS Lead Management & Pipeline Engine
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl px-4">
        <div className="bg-white text-slate-800 py-8 px-6 sm:px-10 rounded-2xl shadow-2xl border border-slate-200">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Standard Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@acme.com"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Default password for all demo accounts: <code>password123</code>
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-md hover:shadow-lg transition-all"
            >
              <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Evaluation Quick-Demo Section */}
          <div className="mt-8 pt-6 border-t border-slate-200">
            <div className="flex items-center space-x-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-brand-600" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                1-Click Multi-Tenant Demo Switcher
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Click any account below to immediately test SaaS tenant isolation between two distinct client workspaces:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {demoAccounts.map((item) => (
                <div
                  key={item.tenant.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100/80 transition-colors"
                >
                  <div className="flex items-center space-x-1.5 font-bold text-xs text-slate-900 mb-1">
                    <Building2 className="w-3.5 h-3.5 text-brand-600" />
                    <span>{item.tenant.name}</span>
                  </div>
                  <span className="inline-block text-[10px] font-mono text-slate-400 mb-2">
                    workspace: {item.tenant.slug}
                  </span>

                  <div className="space-y-1.5">
                    {item.users.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleQuickDemoLogin(u.email)}
                        className="w-full text-left px-2.5 py-1.5 bg-white border border-slate-200 hover:border-brand-500 hover:text-brand-700 rounded-md text-xs font-medium flex items-center justify-between shadow-sm transition-all"
                      >
                        <div className="flex items-center space-x-1.5 truncate">
                          <UserCheck className="w-3 h-3 text-slate-400" />
                          <span className="truncate">{u.name}</span>
                        </div>
                        <span className="text-[10px] font-bold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded">
                          {u.role}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
