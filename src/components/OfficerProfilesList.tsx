/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OfficerProfile } from '../types';
import { Plus, Trash2, Edit2, Users, Search, Save, X, ArrowLeft, Shield } from 'lucide-react';

interface OfficerProfilesListProps {
  profiles: OfficerProfile[];
  onSaveProfile: (profile: OfficerProfile) => void;
  onDeleteProfile: (id: string) => void;
  onBack: () => void;
}

const emptyProfile = (): OfficerProfile => ({
  id: '',
  pfNumber: '',
  name: '',
  designation: 'Constable',
  branch: 'Security Branch',
  division: 'CKP Division',
  headquarter: 'RPF/POST/BUF',
  basicPay: 21700,
  scaleOfPay: '5,200-20,200',
  dateOfAppointment: '',
  ruleGoverned: 'S. Rule',
  gradePay: 2000
});

export default function OfficerProfilesList({
  profiles,
  onSaveProfile,
  onDeleteProfile,
  onBack
}: OfficerProfilesListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProfile, setEditingProfile] = useState<OfficerProfile | null>(null);

  // Filter profiles based on search
  const filteredProfiles = profiles.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.pfNumber.includes(searchTerm) ||
    p.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.headquarter.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const startNewProfile = () => {
    const fresh = emptyProfile();
    fresh.id = 'prof_' + Date.now();
    setEditingProfile(fresh);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!editingProfile) return;
    const { name, value } = e.target;
    
    setEditingProfile({
      ...editingProfile,
      [name]: name === 'basicPay' || name === 'gradePay' ? Number(value) || 0 : value
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile) return;
    
    if (!editingProfile.pfNumber.trim() || !editingProfile.name.trim()) {
      alert('PF Number and Officers Name are required fields!');
      return;
    }
    
    onSaveProfile(editingProfile);
    setEditingProfile(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back Button and Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              Manage RPF Staff Profiles
            </h1>
            <p className="text-slate-500 text-xs mt-0.5">Define master details to speed up monthly claim generation</p>
          </div>
        </div>
        
        {!editingProfile && (
          <button
            onClick={startNewProfile}
            className="inline-flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-medium px-4 py-2 rounded-lg text-sm transition"
          >
            <Plus className="w-4 h-4" />
            Add New Personnel
          </button>
        )}
      </div>

      {editingProfile ? (
        /* Edit or Create Profile Form View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2 text-sm">
              <Shield className="w-4 h-4 text-slate-500" />
              {editingProfile.id && profiles.some(p => p.id === editingProfile.id) 
                ? `Edit Staff Details: ${editingProfile.name}` 
                : 'Regist New RPF Officer / Staff'}
            </h3>
            <button
              onClick={() => setEditingProfile(null)}
              className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* PF No */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  PF / Employee Number *
                </label>
                <input
                  type="text"
                  name="pfNumber"
                  required
                  placeholder="e.g. 18229804815"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.pfNumber}
                  onChange={handleInputChange}
                />
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Officer Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Nitesh Kumar"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.name}
                  onChange={handleInputChange}
                />
              </div>

              {/* Designation */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Designation
                </label>
                <select
                  name="designation"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.designation}
                  onChange={handleInputChange}
                >
                  <option value="Constable">Constable</option>
                  <option value="Head Constable">Head Constable</option>
                  <option value="Assistant Sub-Inspector (ASI)">Assistant Sub-Inspector (ASI)</option>
                  <option value="Sub-Inspector (SI)">Sub-Inspector (SI)</option>
                  <option value="Inspector">Inspector</option>
                  <option value="Assistant Security Commissioner (ASC)">Assistant Commissioner (ASC)</option>
                  <option value="Divisional Security Commissioner (DSC)">Divisional Commissioner (DSC)</option>
                </select>
              </div>

              {/* Branch */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Security Branch
                </label>
                <input
                  type="text"
                  name="branch"
                  placeholder="e.g. Security Branch"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.branch}
                  onChange={handleInputChange}
                />
              </div>

              {/* Division */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Division
                </label>
                <input
                  type="text"
                  name="division"
                  placeholder="e.g. CKP Division"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.division}
                  onChange={handleInputChange}
                />
              </div>

              {/* Headquarters Post */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Headquarter / RPF Post
                </label>
                <input
                  type="text"
                  name="headquarter"
                  placeholder="e.g. RPF/POST/BUF"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.headquarter}
                  onChange={handleInputChange}
                />
              </div>

              {/* Basic Pay */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Basic Pay (Rs.)
                </label>
                <input
                  type="number"
                  name="basicPay"
                  placeholder="e.g. 26000"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono"
                  value={editingProfile.basicPay}
                  onChange={handleInputChange}
                />
              </div>

              {/* Grade Pay */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Grade Pay (Rs.)
                </label>
                <input
                  type="number"
                  name="gradePay"
                  placeholder="e.g. 2000"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono"
                  value={editingProfile.gradePay}
                  onChange={handleInputChange}
                />
              </div>

              {/* Scale of pay */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Scale of Pay
                </label>
                <input
                  type="text"
                  name="scaleOfPay"
                  placeholder="e.g. 5,200-20,200"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.scaleOfPay}
                  onChange={handleInputChange}
                />
              </div>

              {/* Appointment Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Date of Appointment
                </label>
                <input
                  type="date"
                  name="dateOfAppointment"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono"
                  value={editingProfile.dateOfAppointment}
                  onChange={handleInputChange}
                />
              </div>

              {/* Rule governed */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Rules Governed By
                </label>
                <input
                  type="text"
                  name="ruleGoverned"
                  placeholder="e.g. S. Rule"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  value={editingProfile.ruleGoverned}
                  onChange={handleInputChange}
                />
              </div>

            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingProfile(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-lg text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-sm font-semibold transition flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-4 h-4" />
                Save Profile
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Profiles Search List View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center">
            <div className="relative w-full max-w-md">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Search staff by name or PF..."
                className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredProfiles.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                No profiles match your search criteria. Add a profile using the button above.
              </div>
            ) : (
              filteredProfiles.map(p => (
                <div key={p.id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/50 transition">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800 text-base">{p.name}</span>
                      <span className="px-2 py-0.5 roundedbg-slate-100 bg-slate-100 text-slate-600 text-[10px] font-bold tracking-wider uppercase font-mono">
                        {p.designation}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-1.5 mt-2.5 text-xs text-slate-500 font-medium">
                      <div>
                        <span className="text-slate-400">PF Number:</span>{' '}
                        <span className="font-mono text-slate-700">{p.pfNumber}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Office/Post:</span>{' '}
                        <span className="text-slate-700">{p.headquarter}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Division:</span>{' '}
                        <span className="text-slate-700">{p.division}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Basic Pay:</span>{' '}
                        <span className="font-mono text-slate-700">₹{p.basicPay.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => setEditingProfile(p)}
                      className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 rounded-lg transition"
                      title="Edit Profile"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete profile for RPF Staff ${p.name}? All saved journals targeting this officer will remain but their direct link may be broken.`)) {
                          onDeleteProfile(p.id);
                        }
                      }}
                      className="p-2 border border-slate-200 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition"
                      title="Delete Profile"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
