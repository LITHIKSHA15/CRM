import React, { useState } from 'react';
import { DashboardSummary } from '../types';
import {
  Users,
  DollarSign,
  Trophy,
  Clock,
  AlertCircle,
  TrendingUp,
  History,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface DashboardStatsProps {
  summary: DashboardSummary | null;
  onFilterStatus?: (status: string) => void;
  onSelectLead?: (leadId: string) => void;
}

const STATUS_COLORS: Record<string, { bg: string; text: string; bar: string }> = {
  New: { bg: 'bg-blue-50', text: 'text-blue-700', bar: 'bg-blue-500' },
  Contacted: { bg: 'bg-amber-50', text: 'text-amber-700', bar: 'bg-amber-500' },
  Qualified: { bg: 'bg-purple-50', text: 'text-purple-700', bar: 'bg-purple-500' },
  Won: { bg: 'bg-emerald-50', text: 'text-emerald-700', bar: 'bg-emerald-500' },
  Lost: { bg: 'bg-rose-50', text: 'text-rose-700', bar: 'bg-rose-500' },
};

export const DashboardStats: React.FC<DashboardStatsProps> = ({ summary, onFilterStatus, onSelectLead }) => {
  const [showActivities, setShowActivities] = useState(true);
  if (!summary) return null;

  const { metrics, statusDistribution, sourceDistribution, recentActivities = [] } = summary;

  return (
    <div className="space-y-4">
      {/* 4 Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Leads */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Leads</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{metrics.totalLeads}</p>
            <p className="text-xs text-slate-400 mt-0.5">{metrics.activeLeads} currently active</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Total Pipeline Value */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pipeline Value</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              ${(metrics.totalPipelineValue).toLocaleString()}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Estimated opportunity pool</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Won Revenue & Conversion */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Won Revenue</p>
            <div className="flex items-baseline space-x-2 mt-1">
              <p className="text-2xl font-extrabold text-emerald-600">
                ${(metrics.wonRevenue).toLocaleString()}
              </p>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                {metrics.conversionRate}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{metrics.wonLeads} deals closed</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
        </div>

        {/* Attention: Overdue & Today Follow-ups */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Follow-Ups Needed</p>
            <div className="flex items-baseline space-x-2 mt-1">
              <p className="text-2xl font-extrabold text-slate-900">
                {metrics.followUps.totalPending}
              </p>
              {metrics.followUps.overdue > 0 && (
                <span className="text-xs font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded flex items-center">
                  <AlertCircle className="w-3 h-3 mr-0.5" />
                  {metrics.followUps.overdue} overdue
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {metrics.followUps.dueToday} scheduled for today
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Visual Status Funnel & Breakdown */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-3 border-b border-slate-100 gap-2">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-brand-600" />
            <h3 className="text-sm font-bold text-slate-800">Lead Pipeline Status Distribution</h3>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {sourceDistribution.map((s) => (
              <span
                key={s.source}
                className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium"
              >
                {s.source}: <strong className="ml-1 text-slate-800">{s.count}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Multi-Segment Funnel Progress Bar */}
        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex mb-3">
          {statusDistribution.map((item) => {
            const percentage = metrics.totalLeads > 0 ? (item.count / metrics.totalLeads) * 100 : 0;
            if (percentage === 0) return null;
            const barColor = STATUS_COLORS[item.status]?.bar || 'bg-slate-400';
            return (
              <div
                key={item.status}
                style={{ width: `${percentage}%` }}
                title={`${item.status}: ${item.count} leads (${percentage.toFixed(0)}%)`}
                className={`${barColor} transition-all duration-300 hover:opacity-85 cursor-pointer`}
                onClick={() => onFilterStatus && onFilterStatus(item.status)}
              />
            );
          })}
        </div>

        {/* Interactive Status Pill Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {statusDistribution.map((item) => {
            const colors = STATUS_COLORS[item.status] || { bg: 'bg-slate-50', text: 'text-slate-700' };
            return (
              <button
                key={item.status}
                onClick={() => onFilterStatus && onFilterStatus(item.status)}
                className={`p-2 rounded-lg ${colors.bg} hover:ring-1 hover:ring-brand-500/50 text-left transition-all`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${colors.text}`}>{item.status}</span>
                  <span className="text-xs font-extrabold text-slate-900">{item.count}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  ${(item.value).toLocaleString()}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Workspace Activity Feed */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div
          onClick={() => setShowActivities(!showActivities)}
          className="flex items-center justify-between px-4 py-3 bg-slate-50/70 border-b border-slate-100 cursor-pointer hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-brand-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Recent Workspace Activity Feed ({recentActivities.length})
            </h3>
          </div>
          <button className="text-slate-400 hover:text-slate-600 p-1">
            {showActivities ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {showActivities && (
          <div className="p-4 divide-y divide-slate-100">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-2">No recent activities recorded yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recentActivities.map((act) => {
                  let timeAgo = '';
                  try {
                    timeAgo = formatDistanceToNow(new Date(act.createdAt), { addSuffix: true });
                  } catch (e) {}

                  const leadInfo = act.leadId as any;

                  return (
                    <div
                      key={act._id}
                      onClick={() => onSelectLead && leadInfo?._id && onSelectLead(leadInfo._id)}
                      className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-100/60 transition-colors cursor-pointer flex items-start space-x-2.5"
                    >
                      <div className="w-7 h-7 rounded-lg bg-teal-50 text-brand-700 border border-teal-200/60 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        {act.type === 'STATUS_CHANGE' ? '⚡' : act.type === 'CALL' ? '📞' : act.type === 'MEETING' ? '📅' : '📝'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-800 truncate">{act.title}</p>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-1">{timeAgo}</span>
                        </div>
                        {leadInfo?.name && (
                          <p className="text-[11px] text-slate-500 truncate">
                            Lead: <strong className="text-slate-700">{leadInfo.name}</strong> ({leadInfo.company})
                          </p>
                        )}
                        {act.description && (
                          <p className="text-[11px] text-slate-600 line-clamp-1 mt-0.5">
                            {act.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
