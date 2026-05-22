/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { JourneyRow, TAJournal, OfficerProfile, TARateRule } from './types';

/**
 * Calculates the percentage rate (30, 70, 100, 0) based on time left and time arrived.
 * Rule:
 * - Difference < 6 hours = 30%
 * - Difference >= 6 hours and < 12 hours = 70%
 * - Difference >= 12 hours = 100%
 * If times are invalid or empty, defaults to 100% or 0% depending on entries.
 */
export function calculateAbsenceSlab(timeLeft: string, timeArrived: string): 30 | 70 | 100 | 0 {
  if (!timeLeft || !timeArrived) return 100; // Default when not specified, e.g. full day halt
  
  try {
    const [h1, m1] = timeLeft.split(':').map(Number);
    const [h2, m2] = timeArrived.split(':').map(Number);
    
    if (isNaN(h1) || isNaN(m1) || isNaN(h2) || isNaN(m2)) {
      return 100;
    }

    const t1 = h1 * 60 + m1;
    const t2 = h2 * 60 + m2;
    
    let diffMins = 0;
    if (t2 >= t1) {
      diffMins = t2 - t1;
    } else {
      // Crosses midnight (24 hours wrap)
      diffMins = (1440 - t1) + t2;
    }

    const diffHours = diffMins / 60;
    
    if (diffHours === 0) {
      // E.g. 00:00 to 00:00 (Halt out of station is 24 hours absence)
      return 100;
    }
    
    if (diffHours < 6) {
      return 30;
    } else if (diffHours < 12) {
      return 70;
    } else {
      return 100;
    }
  } catch (e) {
    return 100;
  }
}

/**
 * Convert number to words in Indian Currency Style
 */
export function numberToIndianWords(num: number): string {
  if (num === 0) return 'Rupees Zero Only';
  
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  function convertLessThanOneThousand(n: number): string {
    if (n === 0) return '';
    let temp = '';
    
    if (n >= 100) {
      temp += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    
    if (n >= 20) {
      temp += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    
    if (n > 0) {
      temp += ones[n] + ' ';
    }
    
    return temp.trim();
  }
  
  let remainder = Math.floor(num);
  let result = '';
  
  // Crores
  if (remainder >= 10000000) {
    result += convertLessThanOneThousand(Math.floor(remainder / 10000000)) + ' Crore ';
    remainder %= 10000000;
  }
  
  // Lakhs
  if (remainder >= 100000) {
    result += convertLessThanOneThousand(Math.floor(remainder / 100000)) + ' Lakh ';
    remainder %= 100000;
  }
  
  // Thousands
  if (remainder >= 1000) {
    result += convertLessThanOneThousand(Math.floor(remainder / 1000)) + ' Thousand ';
    remainder %= 1000;
  }
  
  // Hundreds & Decimals
  if (remainder > 0) {
    result += convertLessThanOneThousand(remainder) + ' ';
  }
  
  result = result.trim();
  
  // Handle paise if any
  const paise = Math.round((num - Math.floor(num)) * 100);
  if (paise > 0) {
    return `Rupees ${result} and ${convertLessThanOneThousand(paise)} Paise Only`;
  }
  
  return `Rupees ${result} Only`;
}

/**
 * Default Indian Railway standard rates for different Pay slabs
 * Constable Basic Pay is normally around 21,700 - 29,200 (Level 3), rate is normally Rs. 500 or 800 per day.
 * Let's provide standard default rules.
 */
export const DEFAULT_RATE_RULES: TARateRule[] = [
  { id: '1', name: 'Constable / Head Constable (Level 1 to 5)', basicPayMin: 0, basicPayMax: 35400, ratePerDay: 625 },
  { id: '2', name: 'Sub-Inspector / Inspector (Level 6 to 8)', basicPayMin: 35401, basicPayMax: 56100, ratePerDay: 1000 },
  { id: '3', name: 'Officers / Gazetted (Level 9 to 11)', basicPayMin: 56101, basicPayMax: 78800, ratePerDay: 1125 },
  { id: '4', name: 'Senior Officers (Level 12 & 13)', basicPayMin: 78801, basicPayMax: 144200, ratePerDay: 1250 },
  { id: '5', name: 'Commandant / DIG (Level 14 & above)', basicPayMin: 144201, basicPayMax: 9999999, ratePerDay: 1500 }
];

/**
 * Helper to suggest a base rate per day given basic pay
 */
export function getSuggestedRate(basicPay: number, rules: TARateRule[]): number {
  const matchingRule = rules.find(r => basicPay >= r.basicPayMin && basicPay <= r.basicPayMax);
  return matchingRule ? matchingRule.ratePerDay : 625;
}

/**
 * Sample Initial Officer Profiles
 */
export const DEFAULT_PROFILES: OfficerProfile[] = [
  {
    id: 'prof-nitesh',
    pfNumber: '18229804815',
    name: 'Nitesh Kumar',
    designation: 'Constable',
    branch: 'Security Branch',
    division: 'CKP Division',
    headquarter: 'RPF/POST/BUF',
    basicPay: 26000,
    scaleOfPay: '5,200-20,200',
    dateOfAppointment: '2025-08-10',
    ruleGoverned: 'S. Rule',
    gradePay: 2000
  },
  {
    id: 'prof-ramesh',
    pfNumber: '18229804999',
    name: 'Ramesh Singh',
    designation: 'Sub-Inspector',
    branch: 'Security Branch',
    division: 'CKP Division',
    headquarter: 'RPF/POST/BUF',
    basicPay: 44900,
    scaleOfPay: '9,300-34,800',
    dateOfAppointment: '2019-04-12',
    ruleGoverned: 'S. Rule',
    gradePay: 4600
  }
];

/**
 * Generate a list of sample journeys for initial testing
 */
export function getSampleJourneys(dailyRate: number): JourneyRow[] {
  return [
    {
      id: 'j-1',
      date: '2026-05-10',
      mode: 'Train',
      trainNo: '12810',
      timeLeft: '06:00',
      timeArrived: '14:00',
      fromStation: 'BUF',
      toStation: 'CKP',
      kms: 80,
      dayNight: 'Day',
      objectOfJourney: 'Patrolling Duty in Train',
      dailyRate: dailyRate,
      overrideSlab: 'Auto',
      autoSlab: 70, // 8 hours absence is 70%
      calculatedAmount: dailyRate * 0.70
    },
    {
      id: 'j-2',
      date: '2026-05-11',
      mode: 'Train',
      trainNo: '12809',
      timeLeft: '18:00',
      timeArrived: '21:00',
      fromStation: 'CKP',
      toStation: 'BUF',
      kms: 80,
      dayNight: 'Night',
      objectOfJourney: 'Return to Headquarters',
      dailyRate: dailyRate,
      overrideSlab: 'Auto',
      autoSlab: 30, // 3 hours is 30%
      calculatedAmount: dailyRate * 0.30
    },
    {
      id: 'j-3',
      date: '2026-05-15',
      mode: 'Road',
      timeLeft: '08:00',
      timeArrived: '21:30',
      fromStation: 'BUF',
      toStation: 'Outpost Patrol',
      kms: 45,
      dayNight: 'Both',
      objectOfJourney: 'Search and Raid duty with SI Ramesh',
      dailyRate: dailyRate,
      overrideSlab: 'Auto',
      autoSlab: 100, // 13.5 hours is 100%
      calculatedAmount: dailyRate
    }
  ];
}

/**
 * Master mock data setup
 */
export function initializeLocalStorage(): void {
  if (!localStorage.getItem('rpf_profiles')) {
    localStorage.setItem('rpf_profiles', JSON.stringify(DEFAULT_PROFILES));
  }
  
  const existingRates = localStorage.getItem('rpf_rates');
  if (!existingRates) {
    localStorage.setItem('rpf_rates', JSON.stringify(DEFAULT_RATE_RULES));
  } else {
    // Check if browser has old RPF rates (e.g. ratePerDay: 500 or 800) and perform silent upgrade
    try {
      const parsed: TARateRule[] = JSON.parse(existingRates);
      let upgraded = false;
      const upgradedRates = parsed.map(r => {
        if (r.id === '1' && r.ratePerDay === 500) { r.ratePerDay = 625; upgraded = true; }
        if (r.id === '2' && r.ratePerDay === 800) { r.ratePerDay = 1000; upgraded = true; }
        if (r.id === '3' && r.ratePerDay === 900) { r.ratePerDay = 1125; upgraded = true; }
        if (r.id === '4' && r.ratePerDay === 1000) { r.ratePerDay = 1250; upgraded = true; }
        if (r.id === '5' && r.ratePerDay === 1200) { r.ratePerDay = 1500; upgraded = true; }
        return r;
      });
      if (upgraded) {
        localStorage.setItem('rpf_rates', JSON.stringify(upgradedRates));
      }
    } catch (e) {
      localStorage.setItem('rpf_rates', JSON.stringify(DEFAULT_RATE_RULES));
    }
  }

  if (!localStorage.getItem('rpf_journals')) {
    const defaultProfile = DEFAULT_PROFILES[0];
    const initialJourneys = getSampleJourneys(625); // upgraded 625 daily rate
    const sampleJournal: TAJournal = {
      id: 'journal-may-26',
      profileId: defaultProfile.id,
      monthClaimed: '2026-05',
      journeys: initialJourneys,
      isDraft: true,
      createdAt: '2026-05-21T10:00:00Z',
      updatedAt: '2026-05-21T10:00:00Z',
      allowanceType: 'TA',
      freePassAllowed: 'Allowed',
      percentage30Days: 1,
      percentage70Days: 1,
      percentage100Days: 1,
      totalDays: 3,
      totalAmount: 1250 // 30% = 188, 70% = 438, 100% = 625. Total = 1250
    };
    localStorage.setItem('rpf_journals', JSON.stringify([sampleJournal]));
  }
}

/**
 * Calculate totals for a full journal
 */
export function recalculateJournalTotals(journeys: JourneyRow[]): {
  p30Days: number;
  p70Days: number;
  p100Days: number;
  totalDays: number;
  totalAmount: number;
} {
  let p30Days = 0;
  let p70Days = 0;
  let p100Days = 0;
  let totalAmount = 0;

  journeys.forEach(j => {
    let slabPercent = 100;
    if (j.overrideSlab === 'Auto') {
      slabPercent = j.autoSlab;
    } else {
      slabPercent = Number(j.overrideSlab) as 0 | 30 | 70 | 100;
    }

    if (slabPercent === 30) {
      p30Days += 1;
    } else if (slabPercent === 70) {
      p70Days += 1;
    } else if (slabPercent === 100) {
      p100Days += 1;
    }
    
    totalAmount += j.calculatedAmount;
  });

  return {
    p30Days,
    p70Days,
    p100Days,
    totalDays: p30Days + p70Days + p100Days,
    totalAmount: Number(totalAmount.toFixed(2))
  };
}

/**
 * Compares two time strings in "HH:MM" format.
 */
export function compareTimeStrings(t1: string, t2: string): number {
  if (!t1) return 1;
  if (!t2) return -1;
  const [h1, m1] = t1.split(':').map(Number);
  const [h2, m2] = t2.split(':').map(Number);
  return (h1 * 60 + m1) - (h2 * 60 + m2);
}

/**
 * Sweeps the entire list of journey rows to enforce unique same-day calculation logic.
 * If multiple journeys occur on the same date:
 * - Finds the earliest departure and latest arrival among all rows on that date.
 * - Computes the total-day daily absence slab based on this range.
 * - Restricts the daily allowance to the first row of that date (main row).
 * - Forces subsequent rows on that date to 0 slab and 0 amount (descriptive/same-day linked rows).
 */
export function recalculateJourneysWithSameDayLogic(journeys: JourneyRow[]): JourneyRow[] {
  // Group rows by Date
  const dateGroups: { [date: string]: JourneyRow[] } = {};
  
  journeys.forEach(j => {
    if (!j.date) return;
    if (!dateGroups[j.date]) {
      dateGroups[j.date] = [];
    }
    dateGroups[j.date].push(j);
  });

  // Calculate and map correct outputs
  const updatedValueMap = new Map<string, { autoSlab: 30 | 70 | 100 | 0; calculatedAmount: number }>();

  Object.entries(dateGroups).forEach(([date, rows]) => {
    if (rows.length === 1) {
      // Only 1 row for this date: Standard autoSlab
      const singleRow = rows[0];
      const slab = calculateAbsenceSlab(singleRow.timeLeft, singleRow.timeArrived);
      const activePercent = singleRow.overrideSlab === 'Auto' ? slab : Number(singleRow.overrideSlab);
      const amount = Number((singleRow.dailyRate * (activePercent / 100)).toFixed(2));
      updatedValueMap.set(singleRow.id, { autoSlab: slab, calculatedAmount: amount });
    } else {
      // Multiple rows for this date: Merge times
      let earliestDeparture = '23:59';
      let latestArrival = '00:00';
      
      rows.forEach(r => {
        if (r.timeLeft && compareTimeStrings(r.timeLeft, earliestDeparture) < 0) {
          earliestDeparture = r.timeLeft;
        }
        if (r.timeArrived && compareTimeStrings(r.timeArrived, latestArrival) > 0) {
          latestArrival = r.timeArrived;
        }
      });

      // Daily composite slab based on earliest to latest
      const dailySlab = calculateAbsenceSlab(earliestDeparture, latestArrival);

      rows.forEach((row, index) => {
        if (index === 0) {
          // First row of the day gets the full claim
          const activePercent = row.overrideSlab === 'Auto' ? dailySlab : Number(row.overrideSlab);
          const amount = Number((row.dailyRate * (activePercent / 100)).toFixed(2));
          updatedValueMap.set(row.id, { autoSlab: dailySlab, calculatedAmount: amount });
        } else {
          // Other rows of the day get 0% allocation (linked legs)
          updatedValueMap.set(row.id, { autoSlab: 0, calculatedAmount: 0 });
        }
      });
    }
  });

  // Re-map the journeys state
  return journeys.map(j => {
    const updated = updatedValueMap.get(j.id);
    if (updated) {
      const isSecondary = dateGroups[j.date] && dateGroups[j.date].length > 1 && dateGroups[j.date][0].id !== j.id;
      return {
        ...j,
        autoSlab: updated.autoSlab,
        calculatedAmount: updated.calculatedAmount,
        overrideSlab: isSecondary ? 'Auto' : j.overrideSlab
      };
    }
    return j;
  });
}
