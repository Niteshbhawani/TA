/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { OfficerProfile, TAJournal, JourneyRow, TARateRule } from '../types';
import { 
  getSuggestedRate, 
  calculateAbsenceSlab, 
  recalculateJournalTotals, 
  numberToIndianWords,
  recalculateJourneysWithSameDayLogic
} from '../utils';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Save, 
  AlertCircle, 
  HelpCircle, 
  Undo, 
  Sparkles, 
  ArrowRight, 
  CalendarClock,
  Copy,
  Info,
  Printer
} from 'lucide-react';

interface ClaimBuilderProps {
  profiles: OfficerProfile[];
  rateRules: TARateRule[];
  existingJournalId?: string; // If editing
  journals: TAJournal[];
  onSaveJournal: (journal: TAJournal) => void;
  onSaveAndPrint?: (journal: TAJournal) => void;
  onBack: () => void;
}

export default function ClaimBuilder({
  profiles,
  rateRules,
  existingJournalId,
  journals,
  onSaveJournal,
  onSaveAndPrint,
  onBack
}: ClaimBuilderProps) {
  // -----------------------------------------------------
  // 1. Initialize State
  // -----------------------------------------------------
  const [profileId, setProfileId] = useState('');
  const [monthClaimed, setMonthClaimed] = useState(() => {
    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    return `${today.getFullYear()}-${mm}`;
  });
  const [freePassAllowed, setFreePassAllowed] = useState<'Allowed' | 'Not Allowed' | 'None'>('Allowed');
  const [journeys, setJourneys] = useState<JourneyRow[]>([]);

  const setJourneysAndRegroup = (newJourneys: JourneyRow[] | ((prev: JourneyRow[]) => JourneyRow[])) => {
    if (typeof newJourneys === 'function') {
      setJourneys(prev => recalculateJourneysWithSameDayLogic(newJourneys(prev)));
    } else {
      setJourneys(recalculateJourneysWithSameDayLogic(newJourneys));
    }
  };

  const [isDraft, setIsDraft] = useState(true);
  const [allowanceType, setAllowanceType] = useState('TA');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // -----------------------------------------------------
  // 1b. Auto-save & Restore State Logic
  // -----------------------------------------------------
  const [autosaveToRestore, setAutosaveToRestore] = useState<any | null>(null);
  const [lastAutoSaved, setLastAutoSaved] = useState<string>('');

  const formattedAutosaveTime = autosaveToRestore?.timestamp
    ? new Date(autosaveToRestore.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  const stateRef = React.useRef({
    profileId,
    monthClaimed,
    freePassAllowed,
    journeys,
    allowanceType,
    existingJournalId
  });

  useEffect(() => {
    stateRef.current = {
      profileId,
      monthClaimed,
      freePassAllowed,
      journeys,
      allowanceType,
      existingJournalId
    };
  }, [profileId, monthClaimed, freePassAllowed, journeys, allowanceType, existingJournalId]);

  // Interval timer for 30s auto-save to prevent data loss
  useEffect(() => {
    const interval = setInterval(() => {
      const currentData = stateRef.current;
      // Only auto-save if we have selected an officer profile or have some journeys entered
      if (currentData.profileId || currentData.journeys.length > 0) {
        const payload = {
          existingJournalId: currentData.existingJournalId,
          profileId: currentData.profileId,
          monthClaimed: currentData.monthClaimed,
          freePassAllowed: currentData.freePassAllowed,
          allowanceType: currentData.allowanceType,
          journeys: currentData.journeys,
          timestamp: Date.now()
        };
        localStorage.setItem('rpf_claim_autosave', JSON.stringify(payload));
        
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastAutoSaved(timeString);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Check if there is an autosave available to restore on mount
  useEffect(() => {
    const saved = localStorage.getItem('rpf_claim_autosave');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed.profileId || (parsed.journeys && parsed.journeys.length > 0))) {
          // Double-check alignment: make sure autosave belongs to the current journal being edited
          if (parsed.existingJournalId === existingJournalId) {
            setAutosaveToRestore(parsed);
          }
        }
      } catch (e) {
        console.error('Error parsing autosave state:', e);
      }
    }
  }, [existingJournalId]);

  const handleRestoreAutosave = () => {
    if (autosaveToRestore) {
      if (autosaveToRestore.profileId) setProfileId(autosaveToRestore.profileId);
      if (autosaveToRestore.monthClaimed) setMonthClaimed(autosaveToRestore.monthClaimed);
      if (autosaveToRestore.freePassAllowed) setFreePassAllowed(autosaveToRestore.freePassAllowed);
      if (autosaveToRestore.allowanceType) setAllowanceType(autosaveToRestore.allowanceType);
      if (autosaveToRestore.journeys) {
        setJourneysAndRegroup(autosaveToRestore.journeys);
      }
      setAutosaveToRestore(null);
    }
  };

  const handleDiscardAutosave = () => {
    localStorage.removeItem('rpf_claim_autosave');
    setAutosaveToRestore(null);
  };

  // -----------------------------------------------------
  // 2. Load existing claim if editing
  // -----------------------------------------------------
  useEffect(() => {
    if (existingJournalId) {
      const match = journals.find(j => j.id === existingJournalId);
      if (match) {
        setProfileId(match.profileId);
        setMonthClaimed(match.monthClaimed);
        setFreePassAllowed(match.freePassAllowed || 'Allowed');
        setJourneysAndRegroup(JSON.parse(JSON.stringify(match.journeys)));
        setIsDraft(match.isDraft);
        setAllowanceType(match.allowanceType || 'TA');
      }
    } else {
      // If creating new and we have profiles, default to first profile
      if (profiles.length > 0) {
        setProfileId(profiles[0].id);
      }
    }
  }, [existingJournalId, journals, profiles]);

  // -----------------------------------------------------
  // 3. Auto-adjust rates if Selected Profile changes
  // -----------------------------------------------------
  useEffect(() => {
    if (!existingJournalId && profileId) {
      // Get selected officer
      const currentOfficer = profiles.find(p => p.id === profileId);
      if (currentOfficer) {
        const baseRate = getSuggestedRate(currentOfficer.basicPay, rateRules);
        // If we have an empty journey list, we can prepopulating one row
        if (journeys.length === 0) {
          handleAddRow(baseRate);
        } else {
          // Update existing journey rows rates with new base rate if appropriate
          setJourneysAndRegroup(prev => prev.map(row => ({
            ...row,
            dailyRate: baseRate,
            calculatedAmount: computeCalculatedAmount(row.timeLeft, row.timeArrived, row.overrideSlab, baseRate, row.autoSlab)
          })));
        }
      }
    }
  }, [profileId, rateRules]);

  // -----------------------------------------------------
  // 4. Computation helper for row amount
  // -----------------------------------------------------
  const computeCalculatedAmount = (
    start: string, 
    end: string, 
    override: string, 
    rate: number, 
    autoVal: number
  ): number => {
    let activePercent = 100;
    if (override === 'Auto') {
      activePercent = autoVal;
    } else {
      activePercent = Number(override);
    }
    return Number((rate * (activePercent / 100)).toFixed(2));
  };

  // -----------------------------------------------------
  // 5. Actions: Add / Edit / Delete / Copy Row
  // -----------------------------------------------------
  const handleAddRow = (specifiedRate?: number) => {
    // Determine rate to use
    let rateToUse = 500;
    const selectedOfficer = profiles.find(p => p.id === profileId);
    if (selectedOfficer) {
      rateToUse = getSuggestedRate(selectedOfficer.basicPay, rateRules);
    }
    if (specifiedRate) rateToUse = specifiedRate;

    // Suggest a date: the day after the last entry, or first of the month
    let suggestedDate = '';
    if (journeys.length > 0) {
      const lastDate = journeys[journeys.length - 1].date;
      try {
        const d = new Date(lastDate);
        d.setDate(d.getDate() + 1);
        suggestedDate = d.toISOString().split('T')[0];
      } catch {
        suggestedDate = '';
      }
    } else if (monthClaimed) {
      suggestedDate = `${monthClaimed}-01`;
    }

    const newRow: JourneyRow = {
      id: 'row_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      date: suggestedDate,
      mode: 'Train',
      trainNo: '',
      timeLeft: '08:00',
      timeArrived: '18:00',
      fromStation: journeys.length > 0 ? journeys[journeys.length - 1].toStation : '',
      toStation: '',
      kms: 0,
      dayNight: 'Day',
      objectOfJourney: journeys.length > 0 ? journeys[journeys.length - 1].objectOfJourney : 'On Duty',
      dailyRate: rateToUse,
      overrideSlab: 'Auto',
      autoSlab: 70, // 10 hours is auto computed as 70%
      calculatedAmount: Number((rateToUse * 0.70).toFixed(2))
    };

    setJourneysAndRegroup([...journeys, newRow]);
  };

  const handleRowChange = (rowId: string, field: keyof JourneyRow, value: any) => {
    setJourneysAndRegroup(prev => prev.map(row => {
      if (row.id !== rowId) return row;

      // Make a fresh copy
      const updatedRow = { ...row, [field]: value };

      // Re-evaluate autoSlab if times alter
      if (field === 'timeLeft' || field === 'timeArrived') {
        const slab = calculateAbsenceSlab(updatedRow.timeLeft, updatedRow.timeArrived);
        updatedRow.autoSlab = slab;
      }

      // Re-evaluate calculatedAmount if times, rate, or slab selection alters
      if (field === 'timeLeft' || field === 'timeArrived' || field === 'overrideSlab' || field === 'dailyRate') {
        updatedRow.calculatedAmount = computeCalculatedAmount(
          updatedRow.timeLeft,
          updatedRow.timeArrived,
          updatedRow.overrideSlab,
          updatedRow.dailyRate,
          updatedRow.autoSlab
        );
      }

      return updatedRow;
    }));
  };

  const handleDeleteRow = (rowId: string) => {
    if (journeys.length === 1) {
      alert('Your TA Journal must contain at least 1 journey entry.');
      return;
    }
    setJourneysAndRegroup(prev => prev.filter(r => r.id !== rowId));
  };

  /**
   * Helper action to auto-fill From Station using To Station from previous row
   */
  const handleAutoFillFromStation = (idx: number) => {
    if (idx === 0) return;
    const prevToStation = journeys[idx - 1].toStation;
    if (prevToStation) {
      handleRowChange(journeys[idx].id, 'fromStation', prevToStation);
    }
  };

  /**
   * Copy/Clone an entire row inline to double the speed of creating return journeys!
   */
  const handleDuplicateRow = (row: JourneyRow) => {
    const cloned: JourneyRow = {
      ...JSON.parse(JSON.stringify(row)),
      id: 'row_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      // Swap stations automatically for returns
      fromStation: row.toStation,
      toStation: row.fromStation,
      timeLeft: row.timeArrived, // Assume leaves around arrival time or reset
      timeArrived: '23:59',
    };
    
    // Recalculate cloned values
    cloned.autoSlab = calculateAbsenceSlab(cloned.timeLeft, cloned.timeArrived);
    cloned.calculatedAmount = computeCalculatedAmount(
      cloned.timeLeft,
      cloned.timeArrived,
      cloned.overrideSlab,
      cloned.dailyRate,
      cloned.autoSlab
    );

    setJourneysAndRegroup([...journeys, cloned]);
  };

  // -----------------------------------------------------
  // 6. Running totals summary calculation
  // -----------------------------------------------------
  const totals = recalculateJournalTotals(journeys);

  // -----------------------------------------------------
  // 7. Core Save and Validation
  // -----------------------------------------------------
  const validateForm = (): boolean => {
    const list: string[] = [];
    
    if (!profileId) {
      list.push('Please select a valid Officer/Staff Profile.');
    }
    if (!monthClaimed) {
      list.push('Please set the claiming Month.');
    }
    if (journeys.length === 0) {
      list.push('Please add at least 1 journey entry.');
    }

    journeys.forEach((j, idx) => {
      const rowNum = idx + 1;
      if (!j.date) {
        list.push(`Row #${rowNum}: Date is missing.`);
      }
      if (!j.fromStation.trim()) {
        list.push(`Row #${rowNum}: From Station is empty.`);
      }
      if (!j.toStation.trim()) {
        list.push(`Row #${rowNum}: To Station is empty.`);
      }
      if (j.mode === 'Train' && !j.trainNo?.trim()) {
        list.push(`Row #${rowNum}: Mode is Train, but Rail/Train No. is empty.`);
      }
      if (!j.objectOfJourney.trim()) {
        list.push(`Row #${rowNum}: Purpose/Object of journey is empty.`);
      }
      if (!j.timeLeft || !j.timeArrived) {
        list.push(`Row #${rowNum}: Departure or arrival time is unset.`);
      }
    });

    setValidationErrors(list);
    return list.length === 0;
  };

  const handleSave = (submitAsDraft: boolean) => {
    setIsDraft(submitAsDraft);
    const isValid = validateForm();
    
    if (!submitAsDraft && !isValid) {
      // Show alerts on strict validation failure
      alert('Your TA Journal has incomplete fields. Please look at the error list shown above the save buttons!');
      return;
    }

    // Prepare complete payload
    const finalJournal: TAJournal = {
      id: existingJournalId || 'journal_' + Date.now(),
      profileId,
      monthClaimed,
      journeys,
      isDraft: submitAsDraft,
      freePassAllowed,
      allowanceType,
      createdAt: existingJournalId ? (journals.find(j => j.id === existingJournalId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      percentage30Days: totals.p30Days,
      percentage70Days: totals.p70Days,
      percentage100Days: totals.p100Days,
      totalDays: totals.totalDays,
      totalAmount: totals.totalAmount
    };

    onSaveJournal(finalJournal);
    // Clear auto-saved draft from localStorage to prevent stale restore prompts
    localStorage.removeItem('rpf_claim_autosave');
    alert(submitAsDraft ? 'Draft saved successfully!' : 'TA Claim compiled and finalized successfully!');
    onBack();
  };

  const handleSaveAndPrintAction = () => {
    const isValid = validateForm();
    if (!isValid) {
      alert('Your TA Journal has incomplete fields. Please look at the error list shown above the save buttons!');
      return;
    }

    const finalJournal: TAJournal = {
      id: existingJournalId || 'journal_' + Date.now(),
      profileId,
      monthClaimed,
      journeys,
      isDraft: false,
      freePassAllowed,
      allowanceType,
      createdAt: existingJournalId ? (journals.find(j => j.id === existingJournalId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      percentage30Days: totals.p30Days,
      percentage70Days: totals.p70Days,
      percentage100Days: totals.p100Days,
      totalDays: totals.totalDays,
      totalAmount: totals.totalAmount
    };

    // Clear auto-saved draft from localStorage to prevent stale restore prompts
    localStorage.removeItem('rpf_claim_autosave');

    if (onSaveAndPrint) {
      onSaveAndPrint(finalJournal);
    } else {
      onSaveJournal(finalJournal);
      onBack();
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      
      {/* Header element */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {existingJournalId ? 'Modify TA Journal Entry' : 'Prepare Travelling Allowance Journal'}
            </h1>
            <p className="text-slate-500 text-xs mt-0.5">Auto-compiles rates and duration thresholds automatically</p>
          </div>
        </div>

        {/* Dynamic Auto-saved indicator */}
        {lastAutoSaved && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 text-xs rounded-full border border-emerald-100 self-start sm:self-center font-medium shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Auto-saved at {lastAutoSaved}
          </div>
        )}
      </div>

      {/* Recover Autosave Prompt Banner */}
      {autosaveToRestore && (
        <div className="p-4 bg-indigo-50 border border-indigo-150 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-250">
          <div className="flex items-start gap-2.5 text-indigo-900">
            <Sparkles className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Unsaved draft detected / ड्राफ्ट मिला</p>
              <p className="text-indigo-700 text-xs mt-0.5">We found an auto-saved draft of journey entries from {formattedAutosaveTime}. Would you like to recover it?</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              onClick={handleDiscardAutosave}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-rose-600 font-semibold hover:bg-rose-50 rounded-lg transition"
            >
              Discard / हटाएं
            </button>
            <button
              onClick={handleRestoreAutosave}
              className="px-4 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-sm transition"
            >
              Restore / पुनर्प्राप्त करें
            </button>
          </div>
        </div>
      )}

      {/* Main Form Fields Container */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Officer Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Select Officer / Staff Claiming *
          </label>
          <select
            className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition h-10"
            value={profileId}
            onChange={(e) => setProfileId(e.target.value)}
          >
            <option value="" disabled>-- Choose RPF Personnel --</option>
            {profiles.map(p => (
              <option key={p.id} value={p.id}>{p.name} ({p.designation} - PF {p.pfNumber})</option>
            ))}
          </select>
          {profiles.length === 0 && (
            <p className="text-[11px] text-rose-500 font-medium mt-1">No profiles defined. Please register a staff member profile first.</p>
          )}
        </div>

        {/* Claim Month */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Claiming Month *
          </label>
          <input
            type="month"
            className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition font-mono h-10"
            value={monthClaimed}
            onChange={(e) => setMonthClaimed(e.target.value)}
          />
        </div>

        {/* Free Pass Allowance */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Free Pass / Locomotion Allowed?
          </label>
          <select
            className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition h-10"
            value={freePassAllowed}
            onChange={(e) => setFreePassAllowed(e.target.value as any)}
          >
            <option value="Allowed">Yes, Allowed / Granted</option>
            <option value="Not Allowed">No, Not Allowed</option>
            <option value="None">Not Applicable</option>
          </select>
        </div>

        {/* TA Claim Type */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Allowance Category
          </label>
          <input
            type="text"
            className="block w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-sm text-slate-500 cursor-not-allowed font-medium h-10"
            value={allowanceType}
            disabled
          />
        </div>

      </div>

      {/* Journeys Table Header & Action */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-slate-500" />
            <h3 className="font-semibold text-sm text-slate-900">
              Absence &amp; Journey Slabs Table
            </h3>
          </div>
          <button
            type="button"
            onClick={() => handleAddRow()}
            className="inline-flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold px-3 py-1.5 border border-indigo-200 rounded-lg text-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Journey Row
          </button>
        </div>

        {/* Scrollable journeys table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <th className="px-4 py-3 w-32">Date</th>
                <th className="px-3 py-3 w-28">Mode</th>
                <th className="px-3 py-3 w-24">Train / Veh No</th>
                <th className="px-3 py-3 w-24">Time Left</th>
                <th className="px-3 py-3 w-24">Time Arrive</th>
                <th className="px-4 py-3 min-w-[140px]">From Station</th>
                <th className="px-4 py-3 min-w-[140px]">To Station</th>
                <th className="px-4 py-3 min-w-[140px]">Object of Journey / remarks</th>
                <th className="px-3 py-3 w-24">DA Rate</th>
                <th className="px-4 py-3 w-32">Slab Calc</th>
                <th className="px-4 py-3 w-24 text-right">TA (Rs.)</th>
                <th className="px-4 py-3 w-24 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {journeys.length === 0 ? (
                <tr>
                  <td colSpan={12} className="p-8 text-center text-slate-400">
                    No journeys entered yet. Click the "Add Journey Row" button above to register a tour/duty movement.
                  </td>
                </tr>
              ) : (
                journeys.map((row, idx) => {
                  const activePercent = row.overrideSlab === 'Auto' ? row.autoSlab : Number(row.overrideSlab);
                  const isSecondaryRow = journeys.some((r, idx2) => r.date === row.date && r.date !== '' && idx2 < idx);
                  
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition">
                      {/* Date */}
                      <td className="px-3 py-2.5">
                        <input
                          type="date"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                          value={row.date}
                          onChange={(e) => handleRowChange(row.id, 'date', e.target.value)}
                        />
                      </td>

                      {/* Mode */}
                      <td className="px-2 py-2.5">
                        <select
                          className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none bg-white"
                          value={row.mode}
                          onChange={(e) => handleRowChange(row.id, 'mode', e.target.value as any)}
                        >
                          <option value="Train">BY TRAIN</option>
                          <option value="Road">BY ROAD</option>
                        </select>
                      </td>

                      {/* Train No */}
                      <td className="px-2 py-2.5">
                        <input
                          type="text"
                          placeholder={row.mode === 'Train' ? 'e.g. 12810' : 'Vehicle No'}
                          disabled={row.mode === 'Road'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none disabled:bg-slate-100 disabled:cursor-not-allowed font-medium font-mono"
                          value={row.mode === 'Train' ? row.trainNo || '' : ''}
                          onChange={(e) => handleRowChange(row.id, 'trainNo', e.target.value)}
                        />
                      </td>

                      {/* Time Left */}
                      <td className="px-2 py-2.5">
                        <input
                          type="time"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none font-mono"
                          value={row.timeLeft}
                          onChange={(e) => handleRowChange(row.id, 'timeLeft', e.target.value)}
                        />
                      </td>

                      {/* Time Arrived */}
                      <td className="px-2 py-2.5">
                        <input
                          type="time"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none font-mono"
                          value={row.timeArrived}
                          onChange={(e) => handleRowChange(row.id, 'timeArrived', e.target.value)}
                        />
                      </td>

                      {/* From Station */}
                      <td className="px-2 py-2.5">
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            placeholder="e.g. BUF"
                            className="w-full pl-2 pr-6 py-1.5 border border-slate-200 rounded focus:outline-none font-semibold uppercase"
                            value={row.fromStation}
                            onChange={(e) => handleRowChange(row.id, 'fromStation', e.target.value)}
                          />
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleAutoFillFromStation(idx)}
                              title="Set same as previous destination"
                              className="absolute right-1 text-slate-400 hover:text-indigo-600 transition"
                            >
                              <Undo className="w-3.5 h-3.5 rotate-180" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* To Station */}
                      <td className="px-2 py-2.5">
                        <input
                          type="text"
                          placeholder="e.g. CKP"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none font-semibold uppercase"
                          value={row.toStation}
                          onChange={(e) => handleRowChange(row.id, 'toStation', e.target.value)}
                        />
                      </td>

                      {/* remarks */}
                      <td className="px-2 py-2.5">
                        <input
                          type="text"
                          placeholder="e.g. Conduct search/Halt"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none"
                          value={row.objectOfJourney}
                          onChange={(e) => handleRowChange(row.id, 'objectOfJourney', e.target.value)}
                        />
                      </td>

                      {/* Rate */}
                      <td className="px-2 py-2.5">
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-1.5 flex items-center text-slate-400 text-[10px]">₹</span>
                          <input
                            type="number"
                            className="w-full pl-4 pr-1 py-1.5 border border-slate-200 rounded focus:outline-none font-mono"
                            value={row.dailyRate}
                            onChange={(e) => handleRowChange(row.id, 'dailyRate', Number(e.target.value) || 0)}
                          />
                        </div>
                      </td>

                      {/* Slab Calc option */}
                      <td className="px-2 py-2.5">
                        {isSecondaryRow ? (
                          <div className="text-[10px] text-amber-700 font-bold bg-amber-50 border border-amber-200 py-1.5 px-2 rounded text-center leading-tight flex items-center justify-center gap-1" title="This same-day journey's allowance is combined into the first entry of today.">
                            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>Same Day (Nil)</span>
                          </div>
                        ) : (
                          <select
                            className="w-full px-1.5 py-1.5 border border-slate-200 rounded focus:outline-none bg-white text-[11px]"
                            value={row.overrideSlab}
                            onChange={(e) => handleRowChange(row.id, 'overrideSlab', e.target.value)}
                          >
                            <option value="Auto">Auto ({row.autoSlab}%)</option>
                            <option value="100">100% Rate (₹{(row.dailyRate * 1.0).toFixed(2)})</option>
                            <option value="70">70% Rate (₹{(row.dailyRate * 0.7).toFixed(2)})</option>
                            <option value="30">30% Rate (₹{(row.dailyRate * 0.3).toFixed(2)})</option>
                            <option value="0">0% (Nil)</option>
                          </select>
                        )}
                      </td>

                      {/* TA Amount Read-Only */}
                      <td className="px-4 py-2.5 text-right font-bold text-slate-800 font-mono">
                        ₹{row.calculatedAmount.toFixed(2)}
                      </td>

                      {/* Actions */}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDuplicateRow(row)}
                            title="Duplicate row for return journey"
                            className="p-1.5 border border-slate-100 hover:border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-indigo-600 rounded transition"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            title="Delete journey"
                            className="p-1.5 border border-slate-100 hover:border-red-200 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info box with automated copy capability */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-slate-600 xs:text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1 bg-amber-100 rounded text-amber-800 text-[10px] font-bold">PRO-TIP</span>
            <span className="text-[11px] text-slate-500">
              Auto calculates hours. Under 6h absence is 30% allowance, 6-12h is 70%, over 12h is 100%. If multiple entries reside on the same date, they are automatically merged into a single-day claim, showing the calculated rate on the first entry (upar wali line) and nil on return/subsequent entries.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleAddRow()}
            className="self-end sm:self-center font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Row Below
          </button>
        </div>
      </div>

      {/* Verification alerts or warnings list */}
      {validationErrors.length > 0 && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-rose-800 font-semibold text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Please complete these requirements before saving / finalizing:
          </div>
          <ul className="list-disc pl-5 space-y-1 text-xs text-rose-700">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* TA Claim Slabs and Total summary block (Fitted for mobile too) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Slabs calculation detail */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h4 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
            <Info className="w-4 h-4 text-slate-400" />
            Claim Summary Breakdowns
          </h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-medium">
            <div className="p-3 border border-slate-100 rounded-lg bg-slate-50/50">
              <span className="text-slate-400 block mb-1">100% Slabs Claims</span>
              <span className="font-mono text-base font-bold text-slate-700">{totals.p100Days} Day(s)</span>
            </div>
            <div className="p-3 border border-slate-100 rounded-lg bg-slate-50/50">
              <span className="text-slate-400 block mb-1">70% Slabs Claims</span>
              <span className="font-mono text-base font-bold text-slate-700">{totals.p70Days} Day(s)</span>
            </div>
            <div className="p-3 border border-slate-100 rounded-lg bg-slate-50/50">
              <span className="text-slate-400 block mb-1">30% Slabs Claims</span>
              <span className="font-mono text-base font-bold text-slate-700">{totals.p30Days} Day(s)</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <span className="text-slate-400 block mb-1 text-xs">Total In Words (Indian Style)</span>
            <p className="font-semibold text-xs text-indigo-900 bg-indigo-50/60 p-2.5 rounded-lg border border-indigo-100/50">
              {numberToIndianWords(totals.totalAmount)}
            </p>
          </div>
        </div>

        {/* Big Total Panel */}
        <div className="bg-indigo-950 text-white rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-indigo-300 block">Net Payable Amount</span>
            <div className="flex items-baseline gap-1 mt-1 font-mono">
              <span className="text-3xl font-extrabold text-white">₹{Math.floor(totals.totalAmount).toLocaleString('en-IN')}</span>
              <span className="text-indigo-300 text-sm">.{Math.round((totals.totalAmount % 1) * 100).toString().padStart(2, '0')}</span>
            </div>
            <div className="text-xs text-indigo-300 font-mono mt-3">
              Calculated across <strong>{totals.totalDays}</strong> total duty days.
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-indigo-900/60 font-medium">
            <div className="flex gap-2">
              <button
                onClick={() => handleSave(true)}
                className="flex-1 bg-white/10 hover:bg-white/15 text-indigo-100 border border-indigo-750/50 py-2 rounded-lg text-xs font-semibold tracking-wide transition text-center"
                title="Save as draft layout to modify later"
              >
                Keep as Draft
              </button>
              <button
                onClick={() => handleSave(false)}
                className="flex-1 bg-white hover:bg-slate-100 text-indigo-950 py-2 rounded-lg text-xs font-bold tracking-wide transition text-center"
                title="Finalize data and head back to list"
              >
                Compile &amp; Lock
              </button>
            </div>
            <button
              onClick={handleSaveAndPrintAction}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-indigo-500 hover:bg-indigo-600 text-white py-2.5 rounded-lg text-xs font-extrabold tracking-wide shadow-sm transition text-center"
              title="Save, finalize with official format, and print"
              id="compile-and-print-button"
            >
              <Printer className="w-3.5 h-3.5" />
              Compile &amp; Print / प्रिंट करें
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
