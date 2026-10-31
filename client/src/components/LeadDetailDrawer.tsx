import React, { useState, useEffect } from 'react';
import { Lead, Activity, ActivityType, LeadStatus, User } from '../types';
import { apiClient } from '../api/client';
import {
  X,
  Building,
  Mail,
  Phone,
  Calendar,
  DollarSign,
  User as UserIcon,
  Clock,
  Send,
  MessageSquare,
  PhoneCall,
  CheckCircle2,
  UserCheck,
  CalendarDays,
  Tag,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

interface LeadDetailDrawerProps {
  leadId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onLeadUpdated: () => void;
  users: User[];
}

const ACTIVITY_ICONS: Record<string, { icon: any; color: string; bg: string }> = {
  NOTE: { icon: FileText, color: 'text-indigo-600', bg: 'bg-indigo-50 border-indigo-200' },
  STATUS_CHANGE: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  ASSIGNMENT: { icon: UserCheck, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
  CALL: { icon: PhoneCall, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  EMAIL: { icon: Mail, color: 'text-sky-600', bg: 'bg-sky-50 border-sky-200' },
  MEETING: { icon: CalendarDays, color: 'text-rose-600', bg: 'bg-rose-50 border-rose-200' },
};

export const LeadDetailDrawer: React.FC<LeadDetailDrawerProps> = ({
  leadId,
  isOpen,
  onClose,
  onLeadUpdated,
  users,
}) => {
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // New activity form state
  const [activityType, setActivityType] = useState<ActivityType>('NOTE');
  const [activityTitle, setActivityTitle] = useState('');
  const [activityDesc, setActivityDesc] = useState('');
  const [activityFollowUp, setActivityFollowUp] = useState('');
  const [isSubmittingActivity, setIsSubmittingActivity] = useState(false);

  // Fetch lead and its chronological activities
  const fetchLeadData = async () => {
    if (!leadId) return;
    setIsLoading(true);
    try {
      const [leadRes, actRes] = await Promise.all([
        apiClient<{ success: boolean; data: Lead }>(`/leads/${leadId}`),
        apiClient<{ success: boolean; data: Activity[] }>(`/leads/${leadId}/activities`),
      ]);
      if (leadRes.success) setLead(leadRes.data);
      if (actRes.success) setActivities(actRes.data);
    } catch (err) {
      console.error('Failed to load lead details', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && leadId) {
      fetchLeadData();
    } else {
      setLead(null);
      setActivities([]);
    }
  }, [isOpen, leadId]);

  // Handle Quick Status Change
  const handleStatusChange = async (newStatus: LeadStatus) => {
    if (!lead) return;
    try {
      const res = await apiClient<{ success: boolean; data: Lead }>(`/leads/${lead._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.success) {
        setLead(res.data);
        onLeadUpdated();
        // Refresh activity timeline
        const actRes = await apiClient<{ success: boolean; data: Activity[] }>(
          `/leads/${lead._id}/activities`
        );
        if (actRes.success) setActivities(actRes.data);
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  // Handle Owner Reassignment
  const handleOwnerChange = async (newOwnerId: string) => {
    if (!lead) return;
    try {
      const res = await apiClient<{ success: boolean; data: Lead }>(`/leads/${lead._id}`, {
        method: 'PUT',
        body: JSON.stringify({ assignedTo: newOwnerId || null }),
      });
      if (res.success) {
        setLead(res.data);
        onLeadUpdated();
        const actRes = await apiClient<{ success: boolean; data: Activity[] }>(
          `/leads/${lead._id}/activities`
        );
        if (actRes.success) setActivities(actRes.data);
      }
    } catch (err) {
      console.error('Failed to reassign owner', err);
    }
  };

  // Submit Activity / Note
  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || !activityTitle.trim()) return;

    setIsSubmittingActivity(true);
    try {
      const res = await apiClient<{ success: boolean; data: Activity }>(
        `/leads/${lead._id}/activities`,
        {
          method: 'POST',
          body: JSON.stringify({
            type: activityType,
            title: activityTitle.trim(),
            description: activityDesc.trim(),
            nextFollowUp: activityFollowUp || undefined,
          }),
        }
      );

      if (res.success) {
        setActivityTitle('');
        setActivityDesc('');
        setActivityFollowUp('');
        fetchLeadData();
        onLeadUpdated();
      }
    } catch (err) {
      console.error('Failed to add activity', err);
    } finally {
      setIsSubmittingActivity(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-white shadow-2xl flex flex-col border-l border-slate-200">
          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70 flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {lead ? lead.name : 'Loading lead...'}
                </h2>
                {lead && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                    {lead.source}
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-500 flex items-center">
                <Building className="w-3.5 h-3.5 mr-1 text-slate-400" />
                {lead?.company}
              </p>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isLoading || !lead ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-brand-600"></div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {/* Quick Status & Assignment Bar */}
              <div className="p-6 bg-white space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Status Picker */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Current Lifecycle Status
                    </label>
                    <select
                      value={lead.status}
                      onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    >
                      <option value="New">🔵 New</option>
                      <option value="Contacted">🟡 Contacted</option>
                      <option value="Qualified">🟣 Qualified</option>
                      <option value="Won">🟢 Won</option>
                      <option value="Lost">🔴 Lost</option>
                    </select>
                  </div>

                  {/* Owner Assignment Picker */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Assigned Lead Owner
                    </label>
                    <select
                      value={lead.assignedTo?._id || lead.assignedTo?.id || ''}
                      onChange={(e) => handleOwnerChange(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    >
                      <option value="">-- Unassigned --</option>
                      {users.map((u) => (
                        <option key={u._id || u.id} value={u._id || u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Key Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Email</span>
                    <p className="font-semibold text-slate-800 truncate mt-0.5">{lead.email}</p>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Phone</span>
                    <p className="font-semibold text-slate-800 truncate mt-0.5">{lead.phone || 'N/A'}</p>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Opportunity Value</span>
                    <p className="font-bold text-emerald-600 mt-0.5">
                      ${(lead.dealValue).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 sm:col-span-3">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Next Follow-Up</span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {['Won', 'Lost'].includes(lead.status) ? (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                          lead.status === 'Won' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}>
                          Closed ({lead.status}) — No active follow-up required
                        </span>
                      ) : lead.nextFollowUp ? (
                        format(new Date(lead.nextFollowUp), 'EEEE, MMMM d, yyyy')
                      ) : (
                        'No follow-up scheduled'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Add Note / Activity Box */}
              <div className="p-6 bg-slate-50/70">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center">
                  <MessageSquare className="w-3.5 h-3.5 mr-1.5 text-brand-600" />
                  Add Activity or Follow-up Note
                </h3>

                <form onSubmit={handleCreateActivity} className="space-y-3">
                  {/* Activity Type Selector */}
                  <div className="flex flex-wrap gap-1.5">
                    {(['NOTE', 'CALL', 'MEETING', 'EMAIL'] as ActivityType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setActivityType(type)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                          activityType === type
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  {/* Activity Title */}
                  <input
                    type="text"
                    value={activityTitle}
                    onChange={(e) => setActivityTitle(e.target.value)}
                    placeholder={
                      activityType === 'CALL'
                        ? 'e.g. Discovery call summary'
                        : activityType === 'MEETING'
                        ? 'e.g. Executive demo meeting'
                        : 'e.g. Discussed pricing options...'
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    required
                  />

                  {/* Activity Description */}
                  <textarea
                    rows={2}
                    value={activityDesc}
                    onChange={(e) => setActivityDesc(e.target.value)}
                    placeholder="Provide details, action items, or customer response..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-none"
                  />

                  {/* Schedule Next Follow-Up */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    {['Won', 'Lost'].includes(lead.status) ? (
                      <span className="text-[11px] text-slate-400 italic">
                        Follow-up scheduling is disabled for closed deals ({lead.status}).
                      </span>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[11px] text-slate-600 font-medium">Update Follow-Up:</span>
                        <input
                          type="date"
                          value={activityFollowUp}
                          onChange={(e) => setActivityFollowUp(e.target.value)}
                          className="px-2 py-1 text-xs bg-white border border-slate-300 rounded-md focus:outline-none"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmittingActivity || !activityTitle.trim()}
                      className="inline-flex items-center justify-center space-x-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg shadow-sm transition-all"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingActivity ? 'Saving...' : 'Post Activity'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Chronological Activity Feed */}
              <div className="p-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-4 flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                  Activity History & Audit Trail ({activities.length})
                </h3>

                {activities.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No activity recorded yet.</p>
                ) : (
                  <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {activities.map((act) => {
                      const iconConfig = ACTIVITY_ICONS[act.type] || ACTIVITY_ICONS.NOTE;
                      const IconComponent = iconConfig.icon;

                      let timeAgo = '';
                      try {
                        timeAgo = formatDistanceToNow(new Date(act.createdAt), { addSuffix: true });
                      } catch (e) {}

                      return (
                        <div key={act._id} className="relative group">
                          {/* Dot / Icon */}
                          <div
                            className={`absolute -left-6 top-0 w-5 h-5 rounded-full flex items-center justify-center border ${iconConfig.bg} ${iconConfig.color}`}
                          >
                            <IconComponent className="w-2.5 h-2.5" />
                          </div>

                          <div className="bg-slate-50/80 hover:bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 transition-all">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-slate-900">{act.title}</span>
                              <span className="text-[10px] text-slate-400 font-medium">{timeAgo}</span>
                            </div>

                            {act.description && (
                              <p className="text-xs text-slate-600 whitespace-pre-line mt-1">
                                {act.description}
                              </p>
                            )}

                            <div className="flex items-center space-x-2 mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                              <span>Logged by: <strong className="text-slate-600">{act.performedBy?.name || 'System'}</strong></span>
                              <span>•</span>
                              <span>{format(new Date(act.createdAt), 'MMM d, yyyy h:mm a')}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
