/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TARateRule } from '../types';
import { Sliders, ArrowLeft, Save, ShieldAlert, RotateCcw } from 'lucide-react';
import { DEFAULT_RATE_RULES } from '../utils';

interface TARateSettingsProps {
  rules: TARateRule[];
  onSaveRules: (rules: TARateRule[]) => void;
  onBack: () => void;
}

export default function TARateSettings({
  rules,
  onSaveRules,
  onBack
}: TARateSettingsProps) {
  // Copy state for local editing
  const [localRules, setLocalRules] = useState<TARateRule[]>(JSON.parse(JSON.stringify(rules)));

  const handleRateChange = (id: string, newRate: number) => {
    setLocalRules(prev => prev.map(r => r.id === id ? { ...r, ratePerDay: newRate } : r));
  };

  const handleRangeChange = (id: string, field: 'basicPayMin' | 'basicPayMax', val: number) => {
    setLocalRules(prev => prev.map(r => r.id === id ? { ...r, [field]: val } : r));
  };

  const resetToDefault = () => {
    if (window.confirm('Reset all rates and pay brackets to standard 7th Central Pay Commission defaults used by Indian Railways?')) {
      setLocalRules(JSON.parse(JSON.stringify(DEFAULT_RATE_RULES)));
    }
  };

  const saveAll = () => {
    onSaveRules(localRules);
    alert('Tariff rate limits updated successfully! New journal rows will utilize these updated values.');
    onBack();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header and Back navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-500" />
              Administrative TA Slab Settings
            </h1>
            <p className="text-slate-500 text-xs mt-0.5">Control daily rates mapped to 7th Central Pay Commission guidelines</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Core Settings Form Column */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 text-sm">Pay Slab Mapping</h3>
            <button
              onClick={resetToDefault}
              className="inline-flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-700 font-semibold transition"
            >
              <RotateCcw className="w-3 h-3" />
              Reset To System Defaults
            </button>
          </div>

          <div className="space-y-4">
            {localRules.map((rule) => (
              <div 
                key={rule.id} 
                className="p-4 border border-slate-200 hover:border-slate-300 rounded-xl bg-slate-50/50 space-y-3 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                  <span className="font-semibold text-xs text-slate-600 uppercase tracking-wider">{rule.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Daily Allowance Rate:</span>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400 text-xs font-semibold">₹</span>
                      <input
                        type="number"
                        className="w-24 pl-6 pr-2 py-1 border border-slate-200 rounded text-sm font-bold font-mono bg-white text-indigo-700"
                        value={rule.ratePerDay}
                        onChange={(e) => handleRateChange(rule.id, Number(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-slate-600 text-xs text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span>Minimum Basic Pay:</span>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-slate-400 text-[10px]">₹</span>
                      <input
                        type="number"
                        className="w-28 pl-5 pr-2 py-1 border border-slate-200 rounded text-xs font-mono bg-white"
                        value={rule.basicPayMin}
                        onChange={(e) => handleRangeChange(rule.id, 'basicPayMin', Number(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Maximum Basic Pay:</span>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-slate-400 text-[10px]">₹</span>
                      <input
                        type="number"
                        className="w-28 pl-5 pr-2 py-1 border border-slate-200 rounded text-xs font-mono bg-white"
                        value={rule.basicPayMax}
                        onChange={(e) => handleRangeChange(rule.id, 'basicPayMax', Number(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={onBack}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-lg text-sm font-semibold transition"
            >
              Cancel
            </button>
            <button
              onClick={saveAll}
              className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-sm font-semibold transition flex items-center gap-1.5 shadow-xs"
            >
              <Save className="w-4 h-4" />
              Save Rates Rules
            </button>
          </div>
        </div>

        {/* Regulatory Guideline Note Columns */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit space-y-4">
          <div className="flex gap-3 text-amber-700">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h4 className="font-semibold text-slate-900 text-sm">Regulatory Guidelines</h4>
          </div>
          
          <div className="space-y-4 text-xs text-slate-600 leading-relaxed text-left">
            <p>
              Under Indian Railways TA rulebook, TA/Daily Allowance (DA) is paid when RPF employees go on duty out of temporary station or headquarters. 
            </p>
            <p>
              The rate depends entirely on the pay slab levels. High-ranking Inspectors and Sub-Inspectors are entitled to higher rates than Constables.
            </p>
            <div className="p-3.5 bg-slate-50 rounded-lg text-[11px] font-mono text-slate-500 border border-slate-200/60 leading-normal">
              <strong>Quick Rule Reference (Hiked +25%!)</strong>:
              <ul className="list-disc pl-4 mt-1 space-y-1">
                <li>Level 1-5: ₹625 / day</li>
                <li>Level 6-8: ₹1000 / day</li>
                <li>Level 9-11: ₹1125 / day</li>
                <li>Level 12-13: ₹1250 / day</li>
                <li>Level 14+: ₹1500 / day</li>
              </ul>
            </div>
            <p>
              These rates govern the maximum potential payout, while the exact calculated amount per row is adjusted utilizing the 30% / 70% / 100% absence hours rule.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
