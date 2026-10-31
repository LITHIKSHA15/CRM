import React from 'react';
import { Lead, LeadStatus, User } from '../types';
import {
  Calendar,
  Clock,
  MoreVertical,
  User as UserIcon,
  Eye,
  Edit2,
  Trash2,
  AlertTriangle,
  Building,
  Mail,
  Phone,
} from 'lucide-react';
import { formatDistanceToNow, isPast, isToday, format } from 'date-fns';

interface LeadTableProps {
  leads: Lead[];
  isLoading: boolean;
  onSelectLead: (lead: Lead) => void;
  onEditLead: (lead: Lead) => void;
  onDeleteLead: (leadId: string) => void;
  onQuickStatusChange: (leadId: string, newStatus: LeadStatus) => void;
}

const STATUS_BADGES: Record<LeadStatus, { bg: string; text: string; dot: string }> = {
  New: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-700', dot: 'bg-blue-500' },
  Contacted: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', dot: 'bg-amber-500' },
  Qualified: { bg: 'bg-purple-50 border-purple-200', text: 'text-purple-700', dot: 'bg-purple-500' },
  Won: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  Lost: { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', dot: 'bg-rose-500' },
};

const SOURCE_COLORS: Record<string, string> = {
  Website: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Referral: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Google Ads': 'bg-amber-50 text-amber-700 border-amber-200',
  LinkedIn: 'bg-sky-50 text-sky-700 border-sky-200',
  'Cold Outreach': 'bg-slate-100 text-slate-700 border-slate-200',
  Other: 'bg-slate-50 text-slate-600 border-slate-200',
};

export const LeadTable: React.FC<LeadTableProps> = ({
  leads,
  isLoading,
  onSelectLead,
  onEditLead,
  onDeleteLead,
  onQuickStatusChange,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-brand-600 mb-3"></div>
        <p className="text-xs font-semibold text-slate-500">Loading leads...</p>
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <Building className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">No leads found</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          No records matched your search or filters within this tenant workspace. Try adjusting your search criteria or create a new lead.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3.5 px-4">Contact / Lead</th>
              <th className="py-3.5 px-4">Company</th>
              <th className="py-3.5 px-4">Source</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Owner</th>
              <th className="py-3.5 px-4">Next Follow-Up</th>
              <th className="py-3.5 px-4">Last Updated</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {leads.map((lead) => {
              const statusBadge = STATUS_BADGES[lead.status] || STATUS_BADGES.New;
              const sourceBadge = SOURCE_COLORS[lead.source] || SOURCE_COLORS.Other;

              // Follow-up status check
              let followUpElement = <span className="text-slate-400">Not scheduled</span>;
              if (['Won', 'Lost'].includes(lead.status)) {
                followUpElement = (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    lead.status === 'Won'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    {lead.status === 'Won' ? '✓ Closed (Won)' : '✕ Closed (Lost)'}
                  </span>
                );
              } else if (lead.nextFollowUp) {
                const fDate = new Date(lead.nextFollowUp);
                const isOverdue = isPast(fDate) && !isToday(fDate);
                const isDueToday = isToday(fDate);

                if (isOverdue) {
                  followUpElement = (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold border border-rose-200" title={`Overdue since ${format(fDate, 'MMM d, yyyy')}`}>
                      <AlertTriangle className="w-3 h-3 mr-1 text-rose-600" />
                      Overdue ({format(fDate, 'MMM d')})
                    </span>
                  );
                } else if (isDueToday) {
                  followUpElement = (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                      <Clock className="w-3 h-3 mr-1 text-amber-600" />
                      Due Today
                    </span>
                  );
                } else {
                  followUpElement = (
                    <span className="inline-flex items-center text-slate-600">
                      <Calendar className="w-3 h-3 mr-1 text-slate-400" />
                      {format(fDate, 'MMM d, yyyy')}
                    </span>
                  );
                }
              }

              // Last updated relative
              let updatedRelative = 'Recently';
              try {
                updatedRelative = formatDistanceToNow(new Date(lead.updatedAt || lead.lastActivityAt), { addSuffix: true });
              } catch (e) {}

              return (
                <tr
                  key={lead._id}
                  className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                  onClick={() => onSelectLead(lead)}
                >
                  {/* Contact / Name */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 group-hover:text-brand-600 transition-colors flex items-center space-x-2">
                      <span>{lead.name}</span>
                      {lead.dealValue > 0 && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          ${(lead.dealValue).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-3 text-[11px] text-slate-500 mt-0.5">
                      <span className="flex items-center">
                        <Mail className="w-3 h-3 mr-1 text-slate-400" />
                        {lead.email}
                      </span>
                      {lead.phone && (
                        <span className="hidden sm:flex items-center text-slate-400">
                          <Phone className="w-3 h-3 mr-1" />
                          {lead.phone}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Company */}
                  <td className="py-3.5 px-4 font-semibold text-slate-700">
                    {lead.company}
                  </td>

                  {/* Source */}
                  <td className="py-3.5 px-4">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${sourceBadge}`}>
                      {lead.source}
                    </span>
                  </td>

                  {/* Status Dropdown */}
                  <td
                    className="py-3.5 px-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="relative inline-block">
                      <select
                        value={lead.status}
                        onChange={(e) => onQuickStatusChange(lead._id, e.target.value as LeadStatus)}
                        className={`text-xs font-bold py-1 pl-2.5 pr-6 rounded-full border cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-brand-500/20 ${statusBadge.bg} ${statusBadge.text}`}
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Qualified">Qualified</option>
                        <option value="Won">Won</option>
                        <option value="Lost">Lost</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-current">
                        <svg className="fill-current h-3 w-3" viewBox="0 0 20 20">
                          <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                        </svg>
                      </div>
                    </div>
                  </td>

                  {/* Owner */}
                  <td className="py-3.5 px-4">
                    {lead.assignedTo ? (
                      <div className="flex items-center space-x-2">
                        {lead.assignedTo.avatar ? (
                          <img
                            src={lead.assignedTo.avatar}
                            alt={lead.assignedTo.name}
                            className="w-6 h-6 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">
                            {lead.assignedTo.name.charAt(0)}
                          </div>
                        )}
                        <span className="font-medium text-slate-800">{lead.assignedTo.name}</span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic text-[11px] flex items-center">
                        <UserIcon className="w-3.5 h-3.5 mr-1 text-slate-300" />
                        Unassigned
                      </span>
                    )}
                  </td>

                  {/* Next Follow-Up */}
                  <td className="py-3.5 px-4">
                    {followUpElement}
                  </td>

                  {/* Last Updated */}
                  <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                    {updatedRelative}
                  </td>

                  {/* Action Buttons */}
                  <td
                    className="py-3.5 px-4 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end space-x-1">
                      <button
                        onClick={() => onSelectLead(lead)}
                        title="View Detail & Activity Timeline"
                        className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onEditLead(lead)}
                        title="Edit Lead"
                        className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteLead(lead._id)}
                        title="Delete Lead"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
