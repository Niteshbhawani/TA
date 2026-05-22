import React, { useState, useEffect } from 'react';
import { OfficerProfile } from '../types';
import { saveUserProfile } from '../firebase';
import { User, Badge, Landmark, Calendar, FileText, ChevronRight, Save, Edit2, X, Check, ShieldAlert } from 'lucide-react';

interface MyProfileProps {
  userId: string;
  initialProfile: OfficerProfile;
  onProfileUpdated: (updated: OfficerProfile) => void;
  onBack: () => void;
}

export default function MyProfile({ userId, initialProfile, onProfileUpdated, onBack }: MyProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState<OfficerProfile>({ ...initialProfile });
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setProfile({ ...initialProfile });
  }, [initialProfile]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({
      ...prev,
      [name]: name === 'basicPay' ? Number(value) || 0 : value
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);
    setSaving(true);

    if (!profile.name.trim()) {
      setErrorMsg('Name is a required field.');
      setSaving(false);
      return;
    }
    if (!profile.pfNumber.trim()) {
      setErrorMsg('PF Number is a required field.');
      setSaving(false);
      return;
    }

    try {
      await saveUserProfile(userId, profile);
      onProfileUpdated(profile);
      setIsEditing(false);
      setSuccessMsg('Profile updated and synchronized to Firestore cloud storage!');
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error.message || 'Error occurred while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Header block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <User className="w-5 h-5 text-[#5a5a40]" />
            RPF Personnel Profile / मेरी प्रोफाइल
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Configured cloud identity for Travelling Allowance claims compilation.
          </p>
        </div>
        <div className="flex gap-2">
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs transition"
            >
              <Edit2 className="w-4 h-4 text-[#5a5a40]" />
              Edit Account Info
            </button>
          ) : (
            <button
              onClick={() => {
                setProfile({ ...initialProfile });
                setIsEditing(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs transition"
            >
              <X className="w-4 h-4 text-slate-400" />
              Cancel Editing
            </button>
          )}
          <button
            onClick={onBack}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition"
          >
            Go Dashboard
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="bg-[#2d302a] text-stone-100 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-[#c8d4a5] text-[#2d302a] font-bold text-xl rounded-full flex items-center justify-center border-2 border-stone-100">
              {profile.name ? profile.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'RP'}
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#c8d4a5]">{profile.name || 'Anonymous User'}</h2>
              <p className="text-xs text-stone-300 font-mono mt-0.5">{profile.designation} • PF: {profile.pfNumber || 'N/A'}</p>
            </div>
          </div>
          <div className="text-left sm:text-right font-mono text-xs text-stone-300">
            <div>HQ: {profile.headquarter}</div>
            <div>Pay Scale: {profile.scaleOfPay}</div>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* PF Number */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">PF / Employee Number</label>
              <input
                type="text"
                name="pfNumber"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40] font-mono"
                value={profile.pfNumber}
                onChange={handleInputChange}
                required
              />
            </div>

            {/* Name */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">FullName</label>
              <input
                type="text"
                name="name"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                value={profile.name}
                onChange={handleInputChange}
                required
              />
            </div>

            {/* Designation */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Designation</label>
              <select
                name="designation"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                value={profile.designation}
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

            {/* Basic Pay */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Basic Pay (Rs.)</label>
              <input
                type="number"
                name="basicPay"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40] font-mono"
                value={profile.basicPay}
                onChange={handleInputChange}
                required
              />
            </div>

            {/* Scale Of Pay */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Scale Of Pay</label>
              <input
                type="text"
                name="scaleOfPay"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                value={profile.scaleOfPay}
                onChange={handleInputChange}
              />
            </div>

            {/* Date Of Appointment */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Date of Appointment</label>
              <input
                type="date"
                name="dateOfAppointment"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40] font-mono"
                value={profile.dateOfAppointment}
                onChange={handleInputChange}
              />
            </div>

            {/* Branch */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Security Branch</label>
              <input
                type="text"
                name="branch"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                value={profile.branch}
                onChange={handleInputChange}
              />
            </div>

            {/* Division */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Division</label>
              <input
                type="text"
                name="division"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                value={profile.division}
                onChange={handleInputChange}
              />
            </div>

            {/* Headquarters / Post */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">HQ / Post Station</label>
              <input
                type="text"
                name="headquarter"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                value={profile.headquarter}
                onChange={handleInputChange}
              />
            </div>

            {/* Rule Governed */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Rule Governed By</label>
              <input
                type="text"
                name="ruleGoverned"
                disabled={!isEditing}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 disabled:opacity-75 focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                value={profile.ruleGoverned}
                onChange={handleInputChange}
              />
            </div>

          </div>

          {isEditing && (
            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
              <button
                type="button"
                onClick={() => {
                  setProfile({ ...initialProfile });
                  setIsEditing(false);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
              >
                Discard Change
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5a5a40] text-stone-100 rounded-lg text-xs font-semibold hover:bg-[#4a4a35] transition shadow-xs disabled:opacity-75"
              >
                <Save className="w-4.5 h-4.5" />
                {saving ? 'Saving...' : 'Save Profile details'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
