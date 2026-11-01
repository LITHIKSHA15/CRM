import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { Navbar } from './components/Navbar';
import { DashboardStats } from './components/DashboardStats';
import { LeadFilters } from './components/LeadFilters';
import { LeadTable } from './components/LeadTable';
import { LeadModal } from './components/LeadModal';
import { LeadDetailDrawer } from './components/LeadDetailDrawer';
import { RecentActivityFeed } from './components/RecentActivityFeed';
import { Lead, DashboardSummary, User, LeadStatus } from './types';
import { apiClient } from './api/client';
import { Sparkles, Building, RefreshCw } from 'lucide-react';

export const App: React.FC = () => {
  const { isAuthenticated, isLoading: isAuthLoading, tenant, user } = useAuth();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [tenantUsers, setTenantUsers] = useState<User[]>([]);
  const [isLeadsLoading, setIsLeadsLoading] = useState(false);

  // Filters State
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [source, setSource] = useState('ALL');
  const [assignedTo, setAssignedTo] = useState('ALL');

  // Modals & Drawers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialData, setModalInitialData] = useState<Lead | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Fetch Dashboard Summary
  const fetchDashboard = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiClient<{ success: boolean; data: DashboardSummary }>('/dashboard/summary');
      if (res.success) {
        setSummary(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard summary', err);
    }
  }, [isAuthenticated]);

  // Fetch Tenant Users (for dropdowns)
  const fetchTenantUsers = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiClient<{ success: boolean; data: User[] }>('/users');
      if (res.success) {
        setTenantUsers(res.data);
      }
    } catch (err) {
      console.error('Failed to load users', err);
    }
  }, [isAuthenticated]);

  // Fetch Leads List with current filters
  const fetchLeads = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLeadsLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (status !== 'ALL') params.append('status', status);
      if (source !== 'ALL') params.append('source', source);
      if (assignedTo !== 'ALL') params.append('assignedTo', assignedTo);

      const res = await apiClient<{ success: boolean; data: Lead[] }>(`/leads?${params.toString()}`);
      if (res.success) {
        setLeads(res.data);
      }
    } catch (err) {
      console.error('Failed to load leads', err);
    } finally {
      setIsLeadsLoading(false);
    }
  }, [isAuthenticated, search, status, source, assignedTo]);

  // Refetch when tenant changes or authentication resolves
  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboard();
      fetchTenantUsers();
      fetchLeads();
    }
  }, [isAuthenticated, tenant?.slug, fetchDashboard, fetchTenantUsers, fetchLeads]);

  // Handlers
  const handleQuickStatusChange = async (leadId: string, newStatus: LeadStatus) => {
    try {
      const res = await apiClient<{ success: boolean; data: Lead }>(`/leads/${leadId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.success) {
        fetchLeads();
        fetchDashboard();
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const handleSaveLead = async (leadData: Partial<Lead>) => {
    if (modalInitialData?._id) {
      await apiClient(`/leads/${modalInitialData._id}`, {
        method: 'PUT',
        body: JSON.stringify(leadData),
      });
    } else {
      await apiClient('/leads', {
        method: 'POST',
        body: JSON.stringify(leadData),
      });
    }
    fetchLeads();
    fetchDashboard();
  };

  const handleDeleteLead = async (leadId: string) => {
    if (!window.confirm('Are you sure you want to delete this lead? This action cannot be undone.')) {
      return;
    }
    try {
      await apiClient(`/leads/${leadId}`, { method: 'DELETE' });
      fetchLeads();
      fetchDashboard();
      if (selectedLeadId === leadId) setSelectedLeadId(null);
    } catch (err) {
      console.error('Failed to delete lead', err);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatus('ALL');
    setSource('ALL');
    setAssignedTo('ALL');
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-700 border-t-brand-500"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* SaaS Navigation */}
      <Navbar
        onNewLeadClick={() => {
          setModalInitialData(null);
          setIsModalOpen(true);
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Welcome & Context Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-200/60 gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Lead Management & Pipeline
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Workspace: <strong className="text-brand-700">{tenant?.name}</strong> • Logged in as <strong className="text-slate-700">{user?.name}</strong> ({user?.role})
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                fetchLeads();
                fetchDashboard();
              }}
              title="Refresh Data"
              className="p-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 shadow-sm transition-all"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setModalInitialData(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm hover:shadow transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>+ Create Lead</span>
            </button>
          </div>
        </div>

        {/* Dashboard Analytics & Status Funnel */}
        <DashboardStats
          summary={summary}
          onFilterStatus={(st) => setStatus(st)}
        />

        {/* Separation Divider: Sales Leads Directory */}
        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-slate-50 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Sales Leads Directory
            </span>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <LeadFilters
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={setStatus}
          source={source}
          onSourceChange={setSource}
          assignedTo={assignedTo}
          onAssignedToChange={setAssignedTo}
          users={tenantUsers}
          onReset={handleResetFilters}
        />

        {/* Leads Data Table */}
        <LeadTable
          leads={leads}
          isLoading={isLeadsLoading}
          onSelectLead={(lead) => setSelectedLeadId(lead._id)}
          onEditLead={(lead) => {
            setModalInitialData(lead);
            setIsModalOpen(true);
          }}
          onDeleteLead={handleDeleteLead}
          onQuickStatusChange={handleQuickStatusChange}
        />

        {/* Separation Divider: Workspace Activity Stream */}
        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-slate-50 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Workspace Activity Stream
            </span>
          </div>
        </div>

        {/* Standalone Activity & Audit History Section */}
        <RecentActivityFeed
          activities={summary?.recentActivities || []}
          onSelectLead={(leadId) => setSelectedLeadId(leadId)}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-400">
          TatvaCRM Technical Assignment • Built with Node.js, Express, TypeScript, MongoDB, React & Tailwind CSS.
        </div>
      </footer>

      {/* Create / Edit Modal */}
      <LeadModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setModalInitialData(null);
        }}
        onSubmit={handleSaveLead}
        initialData={modalInitialData}
        users={tenantUsers}
      />

      {/* Slide-over Detail Drawer with Chronological Activity Feed */}
      <LeadDetailDrawer
        leadId={selectedLeadId}
        isOpen={!!selectedLeadId}
        onClose={() => setSelectedLeadId(null)}
        onLeadUpdated={() => {
          fetchLeads();
          fetchDashboard();
        }}
        users={tenantUsers}
      />
    </div>
  );
};
