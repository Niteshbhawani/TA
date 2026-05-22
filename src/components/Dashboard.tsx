/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OfficerProfile, TAJournal } from '../types';
import { 
  FileText, 
  Users, 
  Sliders, 
  Plus, 
  Search, 
  Copy, 
  Trash2, 
  Printer, 
  Edit3, 
  Coins, 
  Calendar,
  ShieldCheck,
  Languages,
  CheckCircle2,
  FileSpreadsheet
} from 'lucide-react';

interface DashboardProps {
  profiles: OfficerProfile[];
  journals: TAJournal[];
  onViewChange: (view: string, targetId?: string) => void;
  onDeleteJournal: (id: string) => void;
  onCloneJournal: (id: string) => void;
}

export default function Dashboard({
  profiles,
  journals,
  onViewChange,
  onDeleteJournal,
  onCloneJournal
}: DashboardProps) {
  // Search and Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState('');

  // Extract unique claim months for filtration
  const uniqueMonths = Array.from(new Set(journals.map(j => j.monthClaimed))).sort().reverse();

  // Filter journals list
  const filteredJournals = journals.filter(journal => {
    const profile = profiles.find(p => p.id === journal.profileId);
    
    // Filter matches
    const nameMatch = profile ? profile.name.toLowerCase().includes(searchTerm.toLowerCase()) : false;
    const pfMatch = profile ? profile.pfNumber.includes(searchTerm) : false;
    const designMatch = profile ? profile.designation.toLowerCase().includes(searchTerm.toLowerCase()) : false;
    
    const matchesSearch = searchTerm === '' || nameMatch || pfMatch || designMatch;
    const matchesMonth = selectedMonth === '' || journal.monthClaimed === selectedMonth;
    const matchesProfile = selectedProfileId === '' || journal.profileId === selectedProfileId;
    
    return matchesSearch && matchesMonth && matchesProfile;
  });

  // KPI calculations
  const totalClaims = journals.length;
  const draftClaimsCount = journals.filter(j => j.isDraft).length;
  const finalizedClaimsCount = journals.filter(j => !j.isDraft).length;
  const totalTAAmount = journals.reduce((sum, j) => sum + j.totalAmount, 0);

  // Helper to format Month (e.g. 2026-05 to "May 2026")
  const formatMonth = (monthString: string) => {
    if (!monthString) return '';
    try {
      const [year, month] = monthString.split('-');
      const date = new Date(Number(year), Number(month) - 1, 1);
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } catch {
      return monthString;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Header welcome badge */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 h-full w-1/3 opacity-10 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-blue-400 to-transparent pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 z-10 relative">
          <div>
            <div className="flex items-center gap-2 text-indigo-300 font-mono text-xs uppercase tracking-wider mb-2">
              <ShieldCheck className="w-4 h-4" />
              Railway Protection Force • RPF TA Portal
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight font-sans">
              Traveling Allowance Portal
            </h1>
            <p className="text-slate-300 text-sm mt-2 max-w-xl">
              Compile, calculate, and print official TA Journals automatically. Optimized for RPF posts, divisions, and security branches.
            </p>
          </div>
          <div>
            <button
              onClick={() => onViewChange('new-claim')}
              id="new-ta-claim-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-medium px-5 py-3 rounded-lg shadow-sm transition h-11"
            >
              <Plus className="w-4 h-4" />
              Prepare New TA Journal
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Claims</p>
            <p className="text-xl sm:text-2xl font-bold font-mono mt-0.5">{totalClaims}</p>
          </div>
        </div>
        
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Claimed</p>
            <p className="text-xl sm:text-2xl font-bold font-mono text-emerald-600 mt-0.5">₹{totalTAAmount.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
            <Edit3 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Draft Journals</p>
            <p className="text-xl sm:text-2xl font-bold font-mono text-amber-600 mt-0.5">{draftClaimsCount}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Active Staff</p>
            <p className="text-xl sm:text-2xl font-bold font-mono mt-0.5">{profiles.length}</p>
          </div>
        </div>
      </div>

      {/* Main Filter Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-500" />
          Search &amp; Filter TA Records
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Text Search */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by Name, PF No, Designation..."
              className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all h-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Profile Filter Dropdown */}
          <div>
            <select
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all h-10"
              value={selectedProfileId}
              onChange={(e) => setSelectedProfileId(e.target.value)}
            >
              <option value="">All RPF Personnel</option>
              {profiles.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.designation} - PF: {p.pfNumber})</option>
              ))}
            </select>
          </div>

          {/* Month Filter Dropdown */}
          <div>
            <select
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all h-10"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              <option value="">All Months</option>
              {uniqueMonths.map(m => (
                <option key={m} value={m}>{formatMonth(m)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Claims List Table Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">
              Journeys &amp; Claims History
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredJournals.length} record{filteredJournals.length !== 1 ? 's' : ''} based on your interest
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onViewChange('profiles')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-800 rounded-lg text-xs font-semibold transition"
            >
              <Users className="w-3.5 h-3.5" />
              Manage Staff Profiles
            </button>
            <button
              onClick={() => onViewChange('rates')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-800 rounded-lg text-xs font-semibold transition"
            >
              <Sliders className="w-3.5 h-3.5" />
              Admin Rate Slabs
            </button>
          </div>
        </div>

        {filteredJournals.length === 0 ? (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center p-4 bg-slate-50 text-slate-400 rounded-full mb-3">
              <FileText className="w-10 h-10 stroke-1" />
            </div>
            <h4 className="font-semibold text-slate-800 text-sm">No TA Journals Found</h4>
            <p className="text-slate-500 text-xs mt-1 max-w-md mx-auto">
              There are no created journals matching your active search filters or date selection. Create a new journal or adjust your filters.
            </p>
            {(searchTerm || selectedMonth || selectedProfileId) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedMonth('');
                  setSelectedProfileId('');
                }}
                className="mt-4 text-xs font-semibold text-indigo-500 hover:text-indigo-600"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                  <th className="px-6 py-3.5">PF Number &amp; Claimant</th>
                  <th className="px-6 py-3.5">Assigned Post &amp; Div</th>
                  <th className="px-6 py-3.5">Month Requested</th>
                  <th className="px-6 py-3.5 text-center">Duty Days</th>
                  <th className="px-6 py-3.5 text-right">Net TA (Rs.)</th>
                  <th className="px-6 py-3.5 text-center">Status</th>
                  <th className="px-6 py-3.5 text-right">Claims Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJournals.map(journal => {
                  const profile = profiles.find(p => p.id === journal.profileId);
                  if (!profile) return null;
                  
                  return (
                    <tr key={journal.id} className="hover:bg-slate-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800">{profile.name}</div>
                        <div className="text-xs text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>PF: {profile.pfNumber}</span>
                          <span className="text-slate-300">•</span>
                          <span>{profile.designation}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-700 text-xs font-medium">{profile.headquarter}</div>
                        <div className="text-slate-400 text-[10px] uppercase font-mono mt-0.5">{profile.division}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-700 text-xs font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatMonth(journal.monthClaimed)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center text-sm font-mono font-medium text-slate-600">
                        {journal.totalDays} Days
                      </td>
                      <td className="px-6 py-4 text-right text-sm font-bold text-slate-900 font-mono">
                        ₹{journal.totalAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {journal.isDraft ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                            Draft
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            Final
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          {/* Rich High-Visibility Print Button */}
                          <button
                            onClick={() => onViewChange('print', journal.id)}
                            title="Print / View A4 Bilingual PDF"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#5a5a40] hover:bg-[#4a4a35] text-stone-100 rounded-lg text-xs font-bold transition-colors shadow-xs"
                            id={`print-direct-btn-${journal.id}`}
                          >
                            <Printer className="w-3.5 h-3.5 text-[#c8d4a5]" />
                            Print / प्रिंट
                          </button>
                          
                          <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                            {/* Clone/Duplicate */}
                            <button
                              onClick={() => onCloneJournal(journal.id)}
                              title="Duplicate format for next month"
                              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            >
                              <Copy className="w-4 h-4" />
                            </button>

                            {/* Edit */}
                            <button
                              onClick={() => onViewChange('edit-claim', journal.id)}
                              title="Edit entries"
                              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete the TA Claim for ${profile.name} - ${formatMonth(journal.monthClaimed)}?`)) {
                                  onDeleteJournal(journal.id);
                                }
                              }}
                              title="Delete claim"
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RPF Guide Note block */}
      <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-5 text-amber-900/90 flex gap-4 text-sm">
        <div className="p-2 bg-amber-100 rounded-lg text-amber-800 self-start hidden sm:block">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h4 className="font-semibold text-slate-900">RPF Journal Prep Reminders</h4>
          <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 mt-2">
            <li><strong>Time Absence Check</strong>: Departure time &amp; return time calculated automatically. Returns &gt; 12 hours yield 100%, 6-12 hours yield 70%, under 6 hours yield 30% of standard DA.</li>
            <li><strong>Official Format</strong>: Use the print view to download the perfect A4-aligned formal bilingual countersign columns paper sheet, just like physical RPF Post books.</li>
            <li><strong>Duplication</strong>: For personnel making similar train route escorts month after month, use the <strong>Duplicate Code</strong> tool to clone and shift dates with 1-click.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
