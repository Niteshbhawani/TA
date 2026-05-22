/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TAJournal, OfficerProfile } from '../types';
import { numberToIndianWords } from '../utils';
import { 
  ArrowLeft, 
  Printer, 
  FileSpreadsheet, 
  Globe, 
  FileCheck2, 
  Info, 
  Eye, 
  EyeOff, 
  Sliders, 
  Settings, 
  Layers, 
  Maximize, 
  Minimize, 
  MoveHorizontal, 
  Type, 
  RotateCcw,
  Copy,
  ExternalLink
} from 'lucide-react';

interface JournalPrintViewProps {
  journal: TAJournal;
  profiles: OfficerProfile[];
  onBack: () => void;
}

export default function JournalPrintView({
  journal,
  profiles,
  onBack
}: JournalPrintViewProps) {
  const [bilingual, setBilingual] = useState(true);
  const [prefill, setPrefill] = useState(true);

  // Print Page Layout configuration
  const [marginTop, setMarginTop] = useState(6);       // top margin in mm (landscape needs tight vertical margins)
  const [marginBottom, setMarginBottom] = useState(6);    // bottom margin in mm
  const [marginLeft, setMarginLeft] = useState(10);      // left margin in mm
  const [marginRight, setMarginRight] = useState(10);     // right margin in mm
  const [rowHeight, setRowHeight] = useState(24);        // CSS table row height in px for landscape grid fit
  const [fontSize, setFontSize] = useState(9);         // CSS table font size in px
  const [printScale, setPrintScale] = useState(100);      // overall print scaling % (landscape works well at 100%)
  const [showConfig, setShowConfig] = useState(true);    // show layout configurations toolbar

  const applyPreset = (preset: 'standard' | 'compact' | 'super-narrow' | 'wide') => {
    switch (preset) {
      case 'standard':
        setMarginTop(8);
        setMarginBottom(8);
        setMarginLeft(10);
        setMarginRight(10);
        setRowHeight(25);
        setFontSize(9.5);
        setPrintScale(100);
        break;
      case 'compact':
        setMarginTop(6);
        setMarginBottom(6);
        setMarginLeft(8);
        setMarginRight(8);
        setRowHeight(23);
        setFontSize(9);
        setPrintScale(98);
        break;
      case 'super-narrow':
        setMarginTop(4);
        setMarginBottom(4);
        setMarginLeft(6);
        setMarginRight(6);
        setRowHeight(22);
        setFontSize(8.5);
        setPrintScale(96);
        break;
      case 'wide':
        setMarginTop(12);
        setMarginBottom(12);
        setMarginLeft(14);
        setMarginRight(14);
        setRowHeight(28);
        setFontSize(10.5);
        setPrintScale(98);
        break;
    }
  };

  // Find linked profile
  const profile = profiles.find(p => p.id === journal.profileId);
  
  if (!profile) {
    return (
      <div className="p-6 text-center">
        <p className="text-rose-500 font-semibold">Error: Profile information not found for this claim.</p>
        <button onClick={onBack} className="mt-4 px-4 py-2 bg-slate-900 text-white rounded">Back</button>
      </div>
    );
  }

  const [printError, setPrintError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Format month to standard display: e.g. "May-2026"
  const formatMonthClaimed = (monthClaimed: string) => {
    if (!monthClaimed) return '';
    const [year, month] = monthClaimed.split('-');
    const date = new Date(Number(year), Number(month) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).replace(' ', '-');
  };

  const handlePrint = () => {
    try {
      setPrintError(null);
      window.print();
    } catch (err: any) {
      console.warn("Print blocked by iframe sandbox:", err);
      setPrintError(
        "Browser blocked printing inside the preview panel. Please click 'Open App' or copy & open the app URL in a new browser tab to print or save your PDF successfully!"
      );
    }
  };

  const handleCopyUrl = () => {
    const origin = window.location.origin;
    const pathname = window.location.pathname;
    const fullUrl = `${origin}${pathname}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Export to simple CSV format for Excel
  const handleExportCSV = () => {
    const csvRows = [
      ['Date', 'By Train/Road', 'Train No', 'Time Left', 'Time Arrived', 'From Station', 'To Station', 'Kms', 'Purpose', 'Rate per Day', 'Slab', 'Amount (Rs.)']
    ];

    journal.journeys.forEach(j => {
      let slabPct = j.overrideSlab === 'Auto' ? j.autoSlab : Number(j.overrideSlab);
      csvRows.push([
        j.date,
        j.mode,
        j.trainNo || 'N/A',
        j.timeLeft,
        j.timeArrived,
        j.fromStation,
        j.toStation,
        String(j.kms),
        j.objectOfJourney.replace(/,/g, ';'),
        String(j.dailyRate),
        `${slabPct}%`,
        String(j.calculatedAmount)
      ]);
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + csvRows.map(e => e.join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TA_Journal_${profile.name}_${journal.monthClaimed}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compute calculated values for table (Standard Indian System)
  const baseRate = journal.journeys[0]?.dailyRate || 625;
  const totals30Raw = journal.percentage30Days * (baseRate * 0.3);
  const totals30Amount = Math.floor(totals30Raw);
  const totals30PaiseStr = Math.round((totals30Raw - totals30Amount) * 100).toString().padStart(2, '0');

  const totals70Raw = journal.percentage70Days * (baseRate * 0.7);
  const totals70Amount = Math.floor(totals70Raw);
  const totals70PaiseStr = Math.round((totals70Raw - totals70Amount) * 100).toString().padStart(2, '0');

  const totals100Raw = journal.percentage100Days * (baseRate * 1.0);
  const totals100Amount = Math.floor(totals100Raw);
  const totals100PaiseStr = Math.round((totals100Raw - totals100Amount) * 100).toString().padStart(2, '0');

  // Exact total amount split
  const totalsSumAmount = Math.floor(journal.totalAmount);
  const totalsSumPaiseStr = Math.round((journal.totalAmount - totalsSumAmount) * 100).toString().padStart(2, '0');

  // Calculate page 1 subtotal
  const page1Subtotal = journal.journeys.slice(0, 20).reduce((sum: number, j: any) => sum + (j?.calculatedAmount || 0), 0);
  const page1SubtotalAmount = Math.floor(page1Subtotal);
  const page1SubtotalPaiseStr = Math.round((page1Subtotal - page1SubtotalAmount) * 100).toString().padStart(2, '0');

  // Partition journeys into page 1 (20 rows) and page 2 (15 rows)
  const page1Journeys = Array.from({ length: 20 }).map((_, i) => journal.journeys[i] || null);
  const page2Journeys = Array.from({ length: 15 }).map((_, i) => journal.journeys[i + 20] || null);

  // High-fidelity background watermarks for authentic document presentation
  const renderWatermark = (pageId: string) => {
    // Faint scattered "VANI" security text patterns matching the low-opacity theme
    const vaniPositions = [
      { top: '8%', left: '6%', rotate: '-28deg', size: 'text-lg md:text-xl' },
      { top: '14%', left: '38%', rotate: '-35deg', size: 'text-xl md:text-2xl' },
      { top: '9%', left: '72%', rotate: '-22deg', size: 'text-lg md:text-xl' },
      { top: '40%', left: '12%', rotate: '-32deg', size: 'text-xl md:text-2xl' },
      { top: '33%', left: '48%', rotate: '-40deg', size: 'text-lg md:text-xl' },
      { top: '38%', left: '82%', rotate: '-18deg', size: 'text-xl md:text-2xl' },
      { top: '68%', left: '8%', rotate: '-38deg', size: 'text-lg md:text-xl' },
      { top: '65%', left: '42%', rotate: '-26deg', size: 'text-xl md:text-2xl' },
      { top: '62%', left: '78%', rotate: '-30deg', size: 'text-lg md:text-xl' },
      { top: '88%', left: '25%', rotate: '-24deg', size: 'text-xl md:text-2xl' },
      { top: '86%', left: '55%', rotate: '-36deg', size: 'text-lg md:text-xl' },
      { top: '90%', left: '85%', rotate: '-45deg', size: 'text-xl md:text-2xl' },
    ];

    return (
      <div className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden">
        {/* Faint watermark threads of "VANI" */}
        {vaniPositions.map((pos, idx) => (
          <div
            key={`vani-${pageId}-${idx}`}
            className={`absolute font-sans font-extrabold tracking-widest text-black select-none pointer-events-none ${pos.size}`}
            style={{
              top: pos.top,
              left: pos.left,
              transform: `rotate(${pos.rotate})`,
              opacity: 0.03,
              mixBlendMode: 'multiply',
            }}
          >
            VANI
          </div>
        ))}

        <div className="absolute inset-x-0 bottom-12 top-24 flex items-center justify-center gap-16 pointer-events-none select-none z-0 opacity-100">
          {/* Indian Railways Logo */}
          <svg viewBox="0 0 200 200" className="w-[300px] h-[300px] text-black opacity-[0.035] select-none pointer-events-none" style={{ mixBlendMode: 'multiply' }}>
            {/* Outer Circle of Stars */}
            <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" />
            <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="1.5" />
            
            {/* Inner Text Ring border */}
            <circle cx="100" cy="100" r="68" fill="none" stroke="currentColor" strokeWidth="1.5" />
            
            {/* Text path definition */}
            <path id={`ir-top-path-${pageId}`} d="M 22 100 A 78 78 0 0 1 178 100" fill="none" />
            <path id={`ir-bottom-path-${pageId}`} d="M 178 100 A 78 78 0 0 1 22 100" fill="none" />
            
            <text className="font-sans font-bold text-[10.5px] uppercase fill-current tracking-wider">
              <textPath href={`#ir-top-path-${pageId}`} startOffset="50%" textAnchor="middle">
                INDIAN RAILWAYS
              </textPath>
            </text>
            
            <text className="font-sans font-bold text-[11px] fill-current tracking-widest">
              <textPath href={`#ir-bottom-path-${pageId}`} startOffset="50%" textAnchor="middle">
                भारतीय रेल
              </textPath>
            </text>
            
            {/* Steam Engine / Locomotive Silhouette in Center */}
            <g transform="translate(0, 5)">
              {/* Tracks */}
              <line x1="45" y1="125" x2="155" y2="125" stroke="currentColor" strokeWidth="2.5" />
              <line x1="40" y1="131" x2="160" y2="131" stroke="currentColor" strokeWidth="1.5" />
              {/* Sleepers */}
              <line x1="55" y1="125" x2="52" y2="131" stroke="currentColor" strokeWidth="1" />
              <line x1="70" y1="125" x2="68" y2="131" stroke="currentColor" strokeWidth="1" />
              <line x1="85" y1="125" x2="84" y2="131" stroke="currentColor" strokeWidth="1" />
              <line x1="100" y1="125" x2="100" y2="131" stroke="currentColor" strokeWidth="1" />
              <line x1="115" y1="125" x2="116" y2="131" stroke="currentColor" strokeWidth="1" />
              <line x1="130" y1="125" x2="132" y2="131" stroke="currentColor" strokeWidth="1" />
              <line x1="145" y1="125" x2="148" y2="131" stroke="currentColor" strokeWidth="1" />

              {/* Cowcatcher */}
              <path d="M 65 110 L 135 110 L 122 125 L 78 125 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <line x1="75" y1="110" x2="82" y2="125" stroke="currentColor" strokeWidth="1" />
              <line x1="87" y1="110" x2="91" y2="125" stroke="currentColor" strokeWidth="1" />
              <line x1="100" y1="110" x2="100" y2="125" stroke="currentColor" strokeWidth="1" />
              <line x1="113" y1="110" x2="109" y2="125" stroke="currentColor" strokeWidth="1" />
              <line x1="125" y1="110" x2="118" y2="125" stroke="currentColor" strokeWidth="1" />

              {/* Boiler Shell Front (Circle) */}
              <circle cx="100" cy="85" r="24" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="100" cy="85" r="16" fill="none" stroke="currentColor" strokeWidth="1" />
              {/* Headlight */}
              <circle cx="100" cy="76" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="100" cy="76" r="2" fill="currentColor" />
              {/* Central ornament */}
              <circle cx="100" cy="88" r="4" fill="currentColor" />

              {/* Cabin Roof */}
              <path d="M 68 62 L 132 62 L 126 50 L 74 50 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
              {/* Cabin Support Columns */}
              <line x1="76" y1="62" x2="76" y2="110" stroke="currentColor" strokeWidth="1.5" />
              <line x1="124" y1="62" x2="124" y2="110" stroke="currentColor" strokeWidth="1.5" />
              {/* Boiler Side Tanks */}
              <rect x="62" y="90" width="12" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <rect x="126" y="90" width="12" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" />

              {/* Funnel/Chimney */}
              <path d="M 94 50 L 106 50 L 104 35 L 96 35 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <line x1="92" y1="35" x2="108" y2="35" stroke="currentColor" strokeWidth="1.5" />

              {/* Steam Domes */}
              <path d="M 80 58 A 4 4 0 0 1 88 58" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M 112 58 A 4 4 0 0 1 120 58" fill="none" stroke="currentColor" strokeWidth="1.5" />
              
              {/* Wheel cylinders / Pistons */}
              <rect x="52" y="105" width="10" height="12" fill="none" stroke="currentColor" strokeWidth="1" />
              <rect x="138" y="105" width="10" height="12" fill="none" stroke="currentColor" strokeWidth="1" />
            </g>
          </svg>

          {/* Railway Protection Force Logo */}
          <svg viewBox="0 0 200 200" className="w-[300px] h-[300px] text-black opacity-[0.035] select-none pointer-events-none" style={{ mixBlendMode: 'multiply' }}>
            {/* Outer Circle with solid/double border */}
            <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="1" />
            
            {/* Inner Circle defining standard badge belt boundary */}
            <circle cx="100" cy="100" r="66" fill="none" stroke="currentColor" strokeWidth="1.5" />
            
            {/* Curved Text Paths */}
            <path id={`rpf-top-path-${pageId}`} d="M 24 100 A 76 76 0 0 1 176 100" fill="none" />
            <path id={`rpf-bottom-path-${pageId}`} d="M 176 100 A 76 76 0 0 1 24 100" fill="none" />
            
            <text className="font-sans font-extrabold text-[10px] uppercase fill-current tracking-wider">
              <textPath href={`#rpf-top-path-${pageId}`} startOffset="50%" textAnchor="middle">
                RAILWAY PROTECTION FORCE
              </textPath>
            </text>
            
            <text className="font-sans font-extrabold text-[11px] fill-current tracking-widest">
              <textPath href={`#rpf-bottom-path-${pageId}`} startOffset="50%" textAnchor="middle">
                रेलवे सुरक्षा बल
              </textPath>
            </text>
            
            {/* Badge Center Design with Ashoka Emblem, Laurel wreath and Crossed Swords */}
            <g transform="translate(0, -2)">
              {/* Ashoka Stambh / Lion capital simplified silhouette */}
              {/* Base/Pedestal */}
              <path d="M 90 60 L 110 60 L 106 65 L 94 65 Z" fill="currentColor" />
              <rect x="94" y="55" width="12" height="5" rx="0.5" fill="currentColor" />
              {/* Lions silhouette */}
              <path d="M 88 55 C 88 44, 94 40, 100 40 C 106 40, 112 44, 112 55 Z" fill="currentColor" stroke="currentColor" strokeWidth="1" />
              {/* Ashoka Chakra in miniature pedestal */}
              <circle cx="100" cy="57.5" r="2" fill="none" stroke="white" strokeWidth="0.5" />
              
              {/* Symmetrical Laurel Wreath wrapping the sides of the circle */}
              {/* Left Branch */}
              <path d="M 60 135 C 48 115, 48 85, 70 68" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              {/* Left Leaves */}
              <circle cx="49" cy="120" r="3" fill="currentColor" />
              <circle cx="47" cy="105" r="3" fill="currentColor" />
              <circle cx="49" cy="90" r="3" fill="currentColor" />
              <circle cx="55" cy="78" r="3" fill="currentColor" />
              <circle cx="64" cy="70" r="3" fill="currentColor" />

              {/* Right Branch */}
              <path d="M 140 135 C 152 115, 152 85, 130 68" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              {/* Right Leaves */}
              <circle cx="151" cy="120" r="3" fill="currentColor" />
              <circle cx="153" cy="105" r="3" fill="currentColor" />
              <circle cx="151" cy="90" r="3" fill="currentColor" />
              <circle cx="145" cy="78" r="3" fill="currentColor" />
              <circle cx="136" cy="70" r="3" fill="currentColor" />

              {/* Crossed Swords/Sabres in center */}
              {/* Blade Left-Up */}
              <path d="M 75 145 C 80 120, 100 90, 132 78" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M 74 146 L 70 150 L 66 146 L 70 142 Z" fill="currentColor" />
              {/* Blade Right-Up */}
              <path d="M 125 145 C 120 120, 100 90, 68 78" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M 126 146 L 130 150 L 134 146 L 130 142 Z" fill="currentColor" />
              {/* Ribbons / scroll under crossed swords handles */}
              <path d="M 70 145 Q 100 158 130 145" fill="none" stroke="currentColor" strokeWidth="1.5" />

              {/* Bold Monogram text "RPF" in Center */}
              <text x="100" cy="115" fontFamily="'Times New Roman', Times, serif, sans-serif" fontSize="28" fontWeight="950" letterSpacing="1" textAnchor="middle" fill="currentColor" className="tracking-wide">
                RPF
              </text>
            </g>
          </svg>
        </div>
      </div>
    );
  };

  // Shared Row Renderer
  const renderJourneyRow = (j: any, index: number) => {
    const watermarkLabel = index < 8 ? ["O", "V", "E", "R", "-", "08", "-", "Kms."][index] : "";

    if (!j) {
      // Empty row filler
      return (
        <tr key={`empty-${index}`} className="h-[31px]">
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black border-r-0">&nbsp;</td>
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black text-center font-mono text-[11px] font-bold text-slate-700 select-none">
            {watermarkLabel}
          </td>
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black">&nbsp;</td>
          <td className="border-r border-black border-r-0">&nbsp;</td>
          <td className="border-black">&nbsp;</td>
        </tr>
      );
    }

    const displayDate = j.date ? new Date(j.date).toLocaleDateString('en-GB').replace(/\//g, '.') : '';
    const displayMode = j.mode === 'Train' ? 'BY TRAIN' : j.mode === 'Road' ? 'BY ROAD' : '';
    const timeLeft = j.timeLeft || 'Halt';
    const timeArrived = j.timeArrived || 'Halt';
    const fromStation = j.fromStation || '';
    const toStation = j.toStation || '';
    const kms = j.kms || '';
    
    const slabPct = j.overrideSlab === 'Auto' ? j.autoSlab : Number(j.overrideSlab);
    const daysNightVal = slabPct === 100 ? '01 Day * 100%' : slabPct === 70 ? '01 Day * 70%' : slabPct === 30 ? '01 Day * 30%' : '';
    
    const objectOfJourney = j.objectOfJourney || '';
    const rate = j.dailyRate || baseRate;
    const calculatedAmount = j.calculatedAmount || 0;

    return (
      <tr key={j.id} className="text-[12px] font-mono h-[31px]">
        <td className="border-r border-black text-center font-bold">{prefill ? displayDate : ''}</td>
        <td className="border-r border-black text-center text-[12px] uppercase font-sans font-semibold">{prefill ? displayMode : ''}</td>
        <td className="border-r border-black text-center font-semibold">{prefill ? timeLeft : ''}</td>
        <td className="border-r border-black text-center font-semibold">{prefill ? timeArrived : ''}</td>
        <td className="border-r border-black text-left px-1.5 uppercase font-sans font-bold leading-tight truncate max-w-[54px] text-[12px]" title={fromStation}>
          {prefill ? fromStation : ''}
        </td>
        <td className="border-r border-black text-left px-1.5 uppercase font-sans font-bold leading-tight truncate max-w-[54px] text-[12px]" title={toStation}>
          {prefill ? toStation : ''}
        </td>
        <td className="border-r border-black text-center font-bold relative min-w-[32px] text-[12px]">
          {watermarkLabel && (
            <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold text-black/15 select-none pointer-events-none z-0">
              {watermarkLabel}
            </span>
          )}
          {prefill && kms ? (
            <span className="relative z-10">{kms}</span>
          ) : (
            !kms && watermarkLabel ? (
              <span className="font-mono text-[11px] font-bold text-slate-700 select-none relative z-10">
                {watermarkLabel}
              </span>
            ) : null
          )}
        </td>
        <td className="border-r border-black text-center font-bold text-[12px] tracking-tight text-slate-800">{prefill ? daysNightVal : ''}</td>
        <td className="border-r border-black text-left px-2 font-sans leading-tight text-[12px] max-w-[340px] truncate" title={objectOfJourney}>
          {prefill ? objectOfJourney : ''}
        </td>
        <td className="border-r border-black text-center font-bold font-sans text-[12px]">{prefill ? rate : ''}</td>
        <td className="border-r border-black text-right pr-2 font-bold font-sans text-[12px] text-indigo-950">{prefill && calculatedAmount > 0 ? Math.floor(calculatedAmount) : ''}</td>
        <td className="text-center text-[12px] text-slate-700 font-sans">{prefill && calculatedAmount > 0 ? Math.round((calculatedAmount - Math.floor(calculatedAmount)) * 100).toString().padStart(2, '0') : ''}</td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* 2-Page Styling and Print Injection Block */}
      <style>{`
        @media print {
          /* Force page headers and default borders off */
          header, footer, nav, .no-print, button, .control-bar, .no-print-custom {
            display: none !important;
          }
          
          body, html {
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          /* Strict Page Setup for 2 Sheets of A4 in Landscape */
          @page {
            size: A4 landscape;
            margin: 0;
          }
          
          .print-page {
            display: block !important;
            width: 297mm !important;
            height: 210mm !important;
            padding-top: ${marginTop}mm !important;
            padding-bottom: ${marginBottom}mm !important;
            padding-left: ${marginLeft}mm !important;
            padding-right: ${marginRight}mm !important;
            margin: 0 !important;
            page-break-after: always !important;
            break-after: page !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            transform: scale(${printScale / 100});
            transform-origin: top center;
          }
          
          tr, td, th {
            border-color: #000000 !important;
          }
        }

        /* Responsive Screen Emulator mimicking real A4 sheet sizes in Landscape orientation */
        .a4-screen-page {
          width: 297mm;
          height: 210mm;
          padding-top: ${marginTop}mm;
          padding-bottom: ${marginBottom}mm;
          padding-left: ${marginLeft}mm;
          padding-right: ${marginRight}mm;
          box-sizing: border-box;
          background: #ffffff;
          border: 1.5px solid #1e293b;
          margin: 1.5rem auto;
          box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          text-align: left;
        }

        /* Thin Vintage Table Styling */
        .vintage-table th, .vintage-table td {
          border: 1px solid #000000;
          font-size: ${fontSize}px !important;
        }

        .vintage-table tr {
          height: ${rowHeight}px !important;
        }
      `}</style>
      
      {/* Printable Control bar (hidden during print) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print text-left">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Official A4 2-Page Landscape Print Layout</h3>
            <p className="text-slate-500 text-xs mt-0.5">Form matches the real Travelling Allowance logs format exactly in Landscape.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Custom Print Config Slider toggle */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 border rounded-lg text-xs font-semibold tracking-wide transition ${
              showConfig 
                ? 'bg-amber-600 border-amber-600 text-white' 
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="Configure print margins, scale, and table row sizing to fit the page perfectly"
          >
            <Sliders className="w-3.5 h-3.5" />
            Adjust Margins & scale ({printScale}%)
          </button>

          {/* Prefill details toggle */}
          <button
            onClick={() => setPrefill(!prefill)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 border rounded-lg text-xs font-semibold tracking-wide transition ${
              prefill 
                ? 'bg-emerald-600 border-emerald-600 text-white' 
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="Toggle between real data summary and an empty official document layout paper to fill by hand!"
          >
            {prefill ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {prefill ? 'Pre-filled Active' : 'Blank Document Mode'}
          </button>

          {/* Bilingual Toggle */}
          <button
            onClick={() => setBilingual(!bilingual)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 border rounded-lg text-xs font-semibold tracking-wide transition ${
              bilingual 
                ? 'bg-slate-900 border-slate-900 text-white' 
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            {bilingual ? 'Bilingual labels active' : 'English Only'}
          </button>

          {/* Export to CSV */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold tracking-wide transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Download Excel
          </button>

          {/* Trigger browser print */}
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5a5a40] hover:bg-[#4a4a35] text-white rounded-lg text-xs font-bold shadow-xs transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Print 2 Pages PDF / save
          </button>
        </div>
      </div>

      {/* Sandbox Iframe Helper Instruction Alert banner if in iframe or if standard window.print errored */}
      {(window.self !== window.top || printError) && (
        <div id="iframe-print-warning" className="bg-amber-50 border border-amber-200 p-4 rounded-xl shadow-xs text-left no-print space-y-2">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-1.5 flex-1">
              <h4 className="font-extrabold text-amber-900 text-[11px] uppercase tracking-wider">
                Preview Sandbox Mode Active / प्रिंट निर्देश (PDF / Print Setup)
              </h4>
              <p className="text-xs text-amber-800 leading-relaxed">
                Standard web print/PDF dialog is restricted by the secure browser preview iframe sandbox. 
                For the absolute best A4 double-page layout generation, please use the <strong>Open App in new tab</strong> option:
              </p>
              
              <div className="flex flex-wrap items-center gap-2 mt-2 pt-1 border-t border-amber-200/50">
                <a
                  href={window.location.origin + window.location.pathname}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#5a5a40] hover:bg-[#4a4a35] text-white rounded-lg text-xs font-bold transition shadow-xs animate-bounce"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in New Tab (नये टैब में खोलें)
                </a>
                <button
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-250 hover:bg-amber-100/50 text-amber-900 rounded-lg text-xs font-semibold transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? "Link Copied!" : "Copy Direct Link"}
                </button>
              </div>
            </div>
          </div>
          {printError && (
            <div className="bg-amber-100/60 p-2.5 rounded-lg border border-amber-300 text-xs text-amber-950 font-medium font-sans">
              ⚠️ {printError}
            </div>
          )}
        </div>
      )}

      {/* Expanded Interactive Layout Customization Panel (only visible when toggled on) */}
      {showConfig && (
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4 no-print text-left animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3 gap-2">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-amber-600" />
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Print Margins & Table Fit Configuration</h4>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] text-slate-500 mr-2">Presets:</span>
              <button
                type="button"
                onClick={() => applyPreset('standard')}
                className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded transition"
              >
                Standard (10mm)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('compact')}
                className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded transition"
              >
                Compact (6mm)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('super-narrow')}
                className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded transition"
              >
                Super Narrow (4mm)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('wide')}
                className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 rounded transition"
              >
                Wide (14mm)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Margins */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <MoveHorizontal className="w-3 h-3 text-slate-400 rotate-90" /> Top Margin ({marginTop}mm)
              </label>
              <input
                type="range"
                min="0"
                max="25"
                value={marginTop}
                onChange={(e) => setMarginTop(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 hover:bg-slate-300 rounded appearance-none cursor-pointer accent-amber-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <MoveHorizontal className="w-3 h-3 text-slate-400 rotate-90" /> Bottom Margin ({marginBottom}mm)
              </label>
              <input
                type="range"
                min="0"
                max="25"
                value={marginBottom}
                onChange={(e) => setMarginBottom(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 hover:bg-slate-300 rounded appearance-none cursor-pointer accent-amber-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <MoveHorizontal className="w-3 h-3 text-slate-400" /> Left Margin ({marginLeft}mm)
              </label>
              <input
                type="range"
                min="0"
                max="25"
                value={marginLeft}
                onChange={(e) => setMarginLeft(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 hover:bg-slate-300 rounded appearance-none cursor-pointer accent-amber-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <MoveHorizontal className="w-3 h-3 text-slate-400" /> Right Margin ({marginRight}mm)
              </label>
              <input
                type="range"
                min="0"
                max="25"
                value={marginRight}
                onChange={(e) => setMarginRight(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 hover:bg-slate-300 rounded appearance-none cursor-pointer accent-amber-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            {/* row Height & scaling */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-slate-400" /> Table Row spacing ({rowHeight}px)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="24"
                  max="40"
                  value={rowHeight}
                  onChange={(e) => setRowHeight(Number(e.target.value))}
                  className="flex-1 h-1 bg-slate-200 hover:bg-slate-300 rounded appearance-none cursor-pointer accent-amber-600"
                />
                <span className="text-[11px] font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">{rowHeight}px</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Type className="w-3 h-3 text-slate-400" /> Table text Font size ({fontSize}px)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="8"
                  max="14"
                  step="0.5"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="flex-1 h-1 bg-slate-200 hover:bg-slate-300 rounded appearance-none cursor-pointer accent-amber-600"
                />
                <span className="text-[11px] font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">{fontSize}px</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <RotateCcw className="w-3 h-3 text-slate-400" /> Fine-tune Scaling ({printScale}%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="80"
                  max="110"
                  value={printScale}
                  onChange={(e) => setPrintScale(Number(e.target.value))}
                  className="flex-1 h-1 bg-slate-200 hover:bg-slate-300 rounded appearance-none cursor-pointer accent-amber-600"
                />
                <span className="text-[11px] font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">{printScale}%</span>
              </div>
            </div>
          </div>
          
          <div className="text-[11px] text-amber-700/90 bg-amber-500/5 p-2.5 rounded-lg flex items-start gap-2 border border-amber-500/15 leading-relaxed">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <div>
              <strong>Pro-tip for page fitting:</strong> If your print preview states 3 pages instead of 2 pages, slightly decrease the <strong>Scaling factor</strong> (e.g. to 95%) or decrease the <strong>Row spacing</strong> to shrink the overall height instantly.
            </div>
          </div>
        </div>
      )}

      {/* Recommended Print Settings Note (hidden in printed sheets) */}
      <div className="p-4 bg-[#c8d4a5]/20 border border-[#c8d4a5]/40 rounded-xl text-left flex gap-3 text-xs text-stone-900 leading-normal no-print">
        <Info className="w-4 h-4 text-[#5a5a40] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">A4 Page Allocation Protocol:</p>
          <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-600">
            <li><strong>Page 1</strong> details the official metadata details + standard journeys 1 to 20.</li>
            <li><strong>Page 2</strong> contains journeys 21 to 35 + complete official declaration text + TA summary + signatures + authentic circular footnotes.</li>
            <li>In the print preview settings, choose <strong>A4</strong>, <strong>Landscape (लैंडस्केप)</strong>, of course turn <strong>off headers & footers</strong>, and set margins to <strong>None or Minimum</strong> to fit the layout.</li>
          </ul>
        </div>
      </div>

      {/* Pages Container for Screen representation */}
      <div className="space-y-4 text-black">
        
        {/* ==================== PAGE 1 ==================== */}
        <div className="a4-screen-page print-page">
          <div className="border-[1.5px] border-black p-3.5 flex-1 flex flex-col justify-between relative overflow-hidden">
            {renderWatermark('p1')}
            
            {/* Top Title Bar of Box */}
            <div className="border-b border-black pb-3 text-center relative">
              <h1 className="text-base font-extrabold tracking-wide uppercase border-b border-black pb-0.5 inline-block">
                {bilingual ? 'TRAVELLING ALLOWANCE JOURNAL / यात्रा भत्ता रोजनामचा' : 'TRAVELLING ALLOWANCE JOURNAL'}
              </h1>
              
              {/* PF Number right-aligned inside box */}
              <div className="absolute right-0 top-0.5 text-right text-[11px]">
                <span className="font-bold">PF. No- </span>
                <span className="underline font-bold font-mono tracking-wider">{prefill ? profile.pfNumber : '_________________'}</span>
              </div>
            </div>

            {/* Official Bio Info Wrapper paragraph */}
            <div className="border-b border-black py-2.5 text-[13px] leading-relaxed text-left text-black font-sans">
              <p>
                Security Branch, <span className="underline font-bold">{prefill ? (profile.division || 'CKP') : '______________'}</span> Division, Headquater at <span className="underline font-bold">{prefill ? profile.headquarter : '_____________________'}</span>, Journal of duties perfoumed by- <span className="underline font-bold text-slate-900">{prefill ? profile.name : '____________________________________'}</span>, which allowance- <span className="underline font-bold">{prefill ? formatMonthClaimed(journal.monthClaimed) : '________________'}</span> is claimed <span className="font-bold">TA</span>, Degination- <span className="underline font-bold">{prefill ? profile.designation : '__________________'}</span>, Basic Pay- <span className="underline font-bold font-mono">{prefill ? `${profile.basicPay.toLocaleString('en-IN')}/-` : '___________/-'}</span> Scale of pay- <span className="underline font-bold font-mono">{prefill ? profile.scaleOfPay : '__________________'}</span>/- Date of appointment- <span className="underline font-bold font-mono">{prefill ? (profile.dateOfAppointment ? new Date(profile.dateOfAppointment).toLocaleDateString('en-GB').replace(/\//g, '.') : 'N/A') : '___________'}</span>, Rule by which groverned- <span className="underline font-bold">{prefill ? profile.ruleGoverned : '___________'}</span>, G. Pay- <span className="underline font-bold font-mono">{prefill ? `${profile.gradePay}/-` : '___________/-'}</span>
              </p>
            </div>

            {/* Part 1 Table */}
            <div className="flex-1 mt-3">
              <table className="w-full text-center border-collapse vintage-table text-[11px]">
                <thead>
                  {/* First Header Row */}
                  <tr className="border-b border-black bg-slate-50/50 uppercase font-bold text-black h-[40px] text-[13px]">
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '6%' }} rowSpan={2}>Date</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '6%' }} rowSpan={2}>By Train<br/>/By Road</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '5%' }} rowSpan={2}>Time<br/>Left</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '5%' }} rowSpan={2}>Time<br/>Arrived</th>
                    <th className="p-0 font-bold border-b border-black" style={{ width: '14%' }} colSpan={2}>
                      <div className="h-[22px] flex items-center justify-center font-bold text-[13px] tracking-wide">
                        Station
                      </div>
                    </th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '3.5%' }} rowSpan={2}>Kms.</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '8.5%' }} rowSpan={2}>Days/<br/>Night</th>
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '37.5%' }} rowSpan={2}>Object of journey</th>
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '4.5%' }} rowSpan={2}>Rate</th>
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '10%' }} colSpan={2}>Amount</th>
                  </tr>
                  {/* Second Header Row */}
                  <tr className="border-b border-black bg-slate-50/50 text-[13px] uppercase font-bold text-black">
                    <th className="p-0.5 text-center font-extrabold w-[7%] border-r border-black text-[13px]">From</th>
                    <th className="p-0.5 text-center font-extrabold w-[7%] text-[13px]">To</th>
                    <th className="p-0.5 text-center font-bold w-[7%] border-r border-black text-[13px]">Rs.</th>
                    <th className="p-0.5 text-center font-bold w-[3%] text-[13px]">P.</th>
                  </tr>
                </thead>
                <tbody>
                  {page1Journeys.map((j, idx) => renderJourneyRow(j, idx))}
                  {/* Page 1 Total / Subtotal Row */}
                  <tr className="border-t border-black bg-slate-100/50 font-bold h-[28px]">
                    <td colSpan={10} className="border-r border-black text-right pr-4 uppercase tracking-wider font-extrabold text-[12.5px] text-black">
                      Total / योग:
                    </td>
                    <td className="border-r border-black text-right pr-2 font-mono text-[14px] font-bold text-black">
                      {prefill && page1Subtotal > 0 ? page1SubtotalAmount : ''}
                    </td>
                    <td className="text-center font-mono text-[11px] font-bold text-black">
                      {prefill && page1Subtotal > 0 ? page1SubtotalPaiseStr : ''}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bottom PTO element of Page 1 */}
            <div className="flex items-end justify-between text-[10.5px] pt-2 select-none border-t border-dashed border-black/30 mt-2">
              <span className="italic text-slate-400 font-sans text-[9.5px]">RPF TA Companion compiler / Page 1 of 2</span>
              <span className="font-extrabold text-xs tracking-widest font-mono text-black uppercase">P.T.O. / पृष्ठ उलटें</span>
            </div>

          </div>
        </div>


        {/* ==================== PAGE 2 ==================== */}
        <div className="a4-screen-page print-page">
          <div className="border-[1.5px] border-black p-3.5 flex-1 flex flex-col justify-between relative overflow-hidden">
            {renderWatermark('p2')}
            
            {/* Part 2 Table starts directly at top */}
            <div>
              <table className="w-full text-center border-collapse vintage-table text-[11px]">
                <thead>
                  {/* First Header Row with Sub columns for From/To Station */}
                  <tr className="border-b border-black bg-slate-50/50 uppercase font-bold text-black h-[40px] text-[13px]">
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '6%' }} rowSpan={2}>Date</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '6%' }} rowSpan={2}>By Train<br/>/By Road</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '5%' }} rowSpan={2}>Time<br/>Left</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '5%' }} rowSpan={2}>Time<br/>Arrived</th>
                    <th className="p-0 font-bold border-b border-black text-center" style={{ width: '14%' }} colSpan={2}>
                      <div className="h-[22px] flex items-center justify-center font-bold text-[13px] tracking-wide">
                        Station
                      </div>
                    </th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '3.5%' }} rowSpan={2}>Kms.</th>
                    <th className="p-1 text-center font-bold text-[13px] leading-tight" style={{ width: '8.5%' }} rowSpan={2}>Days/<br/>Night</th>
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '37.5%' }} rowSpan={2}>Object of journey</th>
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '4.5%' }} rowSpan={2}>Rate</th>
                    <th className="p-1 text-center font-bold text-[13px]" style={{ width: '10%' }} colSpan={2}>Amount</th>
                  </tr>
                  
                  {/* Second Header Row detailing From and To under Station */}
                  <tr className="border-b border-black bg-slate-50/50 text-[13px] uppercase font-bold text-black h-[18px]">
                    <th className="p-0.5 text-center font-extrabold w-[7%] border-r border-black text-[13px]">From</th>
                    <th className="p-0.5 text-center font-extrabold w-[7%] text-[13px]">To</th>
                    <th className="p-0.5 text-center font-bold w-[7%] border-r border-black text-[13px]">Rs.</th>
                    <th className="p-0.5 text-center font-bold w-[3%] text-[13px]">P.</th>
                  </tr>
                </thead>
                <tbody>
                  {page2Journeys.map((j, idx) => renderJourneyRow(j, idx))}
                </tbody>
              </table>
            </div>

            {/* High fidelity Absence Certificate Text */}
            <div className="py-2 text-left border-t border-black mt-2 font-sans text-stone-900 leading-normal">
              <p className="text-[10px] text-justify italic">
                {bilingual ? (
                  <span>
                    मैं एतद्द्वारा प्रमाणित करता हूँ कि उपरोक्त वर्णित कांस्टेबल/कर्मचारी <strong>{prefill ? profile.name : '_______________________'}</strong> कर्तव्य संपादन हेतु अपने मुख्यालय स्टेशन से उस अवधि के दौरान अनुपस्थित थे, जिसके लिए इस बिल में यात्रा भत्ता का दावा किया गया है तथा संबंधित कर्मचारी ने सुचारू रूप से रेल व्यवसाय संपादन हेतु रेल/सड़क द्वारा यात्रा संपन्न की तथा सरकारी व्यय पर निशुल्क पास अथवा वाहन की अनुमति {prefill && journal.freePassAllowed === 'Allowed' ? 'थी / was allowed' : 'नहीं थी / was not allowed'}.
                  </span>
                ) : (
                  <span>
                    I hereby certify that the above mention CT- <strong>{prefill ? profile.name : '_______________________'}</strong> was absent of duty from his headquarters station during the period charged for in the bill on Railway Business and that the Officer performed the journey by Train/Road and was allowed/not allowed free pass or locomotion at the expenses of Govt. Local fund or Indian State.
                  </span>
                )}
              </p>
            </div>

            {/* Grand Summary Row with left-side TA summary table and words on right */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-black pt-2 pb-2 mt-1">
              
              {/* Left Column: Traditional TA Summary Box matching Page 2 */}
              <div>
                <table className="border border-black w-full text-left text-[11px] font-sans">
                  <thead>
                    <tr className="border-b border-black font-extrabold bg-slate-50 text-[11px]">
                      <th className="p-1 uppercase">TA summary</th>
                      <th className="p-1 text-center w-12 border-l border-black">Rs.</th>
                      <th className="p-1 text-center w-8 border-l border-black">P.</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-black text-[11px]">
                      <td className="p-1 font-mono">TA claimed @ 100% (Rs. {baseRate.toFixed(2)}) for <b>{prefill ? journal.percentage100Days : '--'}</b> days =</td>
                      <td className="p-1 text-right font-mono font-bold border-l border-black">{prefill ? totals100Amount : ''}</td>
                      <td className="p-1 text-center text-slate-700 font-mono border-l border-black">{prefill ? totals100PaiseStr : ''}</td>
                    </tr>
                    <tr className="border-b border-black text-[11px]">
                      <td className="p-1 font-mono">TA claimed @ 70% (Rs. {(baseRate * 0.7).toFixed(2)}) for <b>{prefill ? journal.percentage70Days : '--'}</b> days =</td>
                      <td className="p-1 text-right font-mono font-bold border-l border-black">{prefill ? totals70Amount : ''}</td>
                      <td className="p-1 text-center text-slate-700 font-mono border-l border-black">{prefill ? totals70PaiseStr : ''}</td>
                    </tr>
                    <tr className="border-b border-black text-[11px]">
                      <td className="p-1 font-mono">TA claimed @ 30% (Rs. {(baseRate * 0.3).toFixed(2)}) for <b>{prefill ? journal.percentage30Days : '--'}</b> days =</td>
                      <td className="p-1 text-right font-mono font-bold border-l border-black">{prefill ? totals30Amount : ''}</td>
                      <td className="p-1 text-center text-slate-700 font-mono border-l border-black">{prefill ? totals30PaiseStr : ''}</td>
                    </tr>
                    <tr className="font-bold bg-slate-50 text-[11px]">
                      <td className="p-1 font-mono uppercase tracking-tight">Total days <b>{prefill ? journal.totalDays : '--'}</b>, Total Rs.=</td>
                      <td className="p-1 text-right font-mono font-bold border-l border-black">{prefill ? totalsSumAmount : '0'}</td>
                      <td className="p-1 text-center border-l border-black font-mono">{prefill ? totalsSumPaiseStr : '00'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Right Column: Words text representation */}
              <div className="border border-black p-2 bg-slate-50/30 flex flex-col justify-between text-left h-full">
                <div>
                  <span className="font-bold text-[9px] uppercase tracking-wide text-slate-700 block">
                    Net TA Payable in words / शब्दों में कुल राशि :
                  </span>
                  <p className="bg-white p-2 border border-black/80 font-bold text-[10.5px] text-zinc-900 mt-1 uppercase leading-tight min-h-[44px]">
                    {prefill ? numberToIndianWords(journal.totalAmount) : 'Rupees _____________________________________________________'}
                  </p>
                </div>
                <div className="text-[8.5px] text-slate-500 font-medium leading-tight">
                  * Dynamic billing compilation adhering to standard Pay Level Slab limits.
                </div>
              </div>

            </div>

            {/* Signatures Row */}
            <div className="pt-18 pb-1.5 flex justify-between text-center font-bold text-[9.5px] text-black">
              <div className="w-[21%]">
                <div className="border-t border-black pt-1 uppercase tracking-tight">Countersigned</div>
              </div>
              <div className="w-[21%]">
                <div className="border-t border-black pt-1 uppercase tracking-tight">Controlling Officer</div>
              </div>
              <div className="w-[21%]">
                <div className="border-t border-black pt-1 uppercase tracking-tight">Head of Office</div>
              </div>
              <div className="w-[29%] text-indigo-950 font-extrabold">
                <div className="border-t border-black pt-1 uppercase tracking-tight">Signature of Officer/Staff claiming T.A.</div>
                <div className="text-[8px] font-mono mt-0.5 normal-case font-semibold">({prefill ? profile.name : '____________________'})</div>
              </div>
            </div>

            {/* Document Footnote separator line & notes */}
            <div className="border-t border-black pt-2 select-none text-[8.5px] text-left text-zinc-650 leading-relaxed font-sans font-medium space-y-0.5">
              <div>
                <strong>Note:-</strong> 1. On TA bills on transfer from one Railway to another a certificate whether or not a free pass/locomotion at Government expenses was allowed should be recorded.
              </div>
              <div>
                2. Entries made by the claimant in Hindi/Regional language should be transliterated in English by the office concerned.
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
