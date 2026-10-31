import React, { useState } from 'react';
import { Activity } from '../types';
import { History, ChevronDown, ChevronUp, Clock, User, ArrowUpRight } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

interface RecentActivityFeedProps {
  activities: Activity[];
  onSelectLead: (leadId: string) => void;
}

const TYPE_CONFIG: Record<string, { label: string; icon: string; bg: string; text: string }> = {
  STATUS_CHANGE: { label: 'Status Update', icon: '⚡', bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700' },
  CALL: { label: 'Phone Call', icon: '📞', bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
  MEETING: { label: 'Meeting', icon: '📅', bg: 'bg-purple-50 border-purple-200', text: 'text-purple-700' },
  EMAIL: { label: 'Email', icon: '✉️', bg: 'bg-sky-50 border-sky-200', text: 'text-sky-700' },
  ASSIGNMENT: { label: 'Assignment', icon: '👤', bg: 'bg-indigo-50 border-indigo-200', text: 'text-indigo-700' },
  NOTE: { label: 'Note', icon: '📝', bg: 'bg-slate-100 border-slate-200', text: 'text-slate-700' },
};

export const RecentActivityFeed: React.FC<RecentActivityFeedProps> = ({
  activities,
  onSelectLead,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header with expand/collapse */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 cursor-pointer hover:bg-slate-100/60 transition-colors select-none"
      >
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-teal-50 text-brand-600 border border-teal-200/80 flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Workspace Activity & Audit History
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-slate-200/80 text-slate-700">
                {activities.length} recent
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Chronological log of notes, status progressions, calls, and assignments across all workspace leads
            </p>
          </div>
        </div>

        <button className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Expanded Activity Cards */}
      {isExpanded && (
        <div className="p-4 sm:p-5">
          {activities.length === 0 ? (
            <div className="text-center py-6">
              <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-medium">No activity recorded yet in this workspace.</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Activities will appear here when you create leads, update statuses, or log calls.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activities.map((act) => {
                const config = TYPE_CONFIG[act.type] || TYPE_CONFIG.NOTE;
                const leadInfo = act.leadId as any;

                let timeAgo = '';
                try {
                  timeAgo = formatDistanceToNow(new Date(act.createdAt), { addSuffix: true });
                } catch (e) {}

                return (
                  <div
                    key={act._id}
                    onClick={() => leadInfo?._id && onSelectLead(leadInfo._id)}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-brand-500/40 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row: Type Badge + Time */}
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${config.bg} ${config.text}`}
                        >
                          <span>{config.icon}</span>
                          <span>{config.label}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium flex items-center">
                          <Clock className="w-3 h-3 mr-1 text-slate-300" />
                          {timeAgo}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="text-xs font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-1">
                        {act.title}
                      </h3>

                      {/* Description snippet */}
                      {act.description && (
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-1 leading-relaxed">
                          {act.description}
                        </p>
                      )}
                    </div>

                    {/* Bottom Metadata: Lead name + Performed by */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                      {leadInfo?.name ? (
                        <span className="font-semibold text-slate-700 truncate flex items-center group-hover:underline">
                          {leadInfo.name}
                          <ArrowUpRight className="w-3 h-3 ml-0.5 text-slate-400 group-hover:text-brand-600" />
                        </span>
                      ) : (
                        <span className="italic text-slate-400">Lead detail</span>
                      )}

                      <span className="text-slate-400 truncate ml-2">
                        by {act.performedBy?.name || 'System'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
