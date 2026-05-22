/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { OfficerProfile, TAJournal, TARateRule } from './types';
import { 
  initializeLocalStorage, 
  recalculateJournalTotals
} from './utils';
import { auth, fetchUserProfile, testConnection } from './firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import Dashboard from './components/Dashboard';
import OfficerProfilesList from './components/OfficerProfilesList';
import TARateSettings from './components/TARateSettings';
import ClaimBuilder from './components/ClaimBuilder';
import JournalPrintView from './components/JournalPrintView';
import Auth from './components/Auth';
import MyProfile from './components/MyProfile';
import { 
  ShieldAlert, 
  Users, 
  Sliders, 
  LayoutDashboard, 
  Menu, 
  X,
  User,
  Plus,
  LogOut,
  UserCheck,
  CloudCheck
} from 'lucide-react';

export default function App() {
  // --- Authentication States ---
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [activeUserProfile, setActiveUserProfile] = useState<OfficerProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [syncingProfile, setSyncingProfile] = useState<boolean>(false);

  // --- Core Application States ---
  const [profiles, setProfiles] = useState<OfficerProfile[]>([]);
  const [journals, setJournals] = useState<TAJournal[]>([]);
  const [rateRules, setRateRules] = useState<TARateRule[]>([]);
  
  // --- View controller ---
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [selectedJournalId, setSelectedJournalId] = useState<string | undefined>(undefined);
  
  // --- Mobile responsive sidebar/menu ---
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // --- 1. Load LocalStorage and auth listener ---
  useEffect(() => {
    initializeLocalStorage();
    
    // Load local rates
    const storedRates = localStorage.getItem('rpf_rates');
    if (storedRates) {
      setRateRules(JSON.parse(storedRates));
    }

    // Load local journals/claims
    const storedJournals = localStorage.getItem('rpf_journals');
    if (storedJournals) {
      setJournals(JSON.parse(storedJournals));
    }

    // Connect probe test
    testConnection();

    // Setup Auth change listener
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        setSyncingProfile(true);
        // Load user profile from firestore
        try {
          const profile = await fetchUserProfile(user.uid);
          if (profile) {
            setActiveUserProfile(profile);
            
            // Sync with local profiles array so that it's selectable in other dropdown sheets
            const storedProfiles = localStorage.getItem('rpf_profiles');
            let localList: OfficerProfile[] = storedProfiles ? JSON.parse(storedProfiles) : [];
            const exists = localList.some(p => p.id === profile.id);
            if (!exists) {
              localList = [profile, ...localList];
              localStorage.setItem('rpf_profiles', JSON.stringify(localList));
            } else {
              // update local profile in case edited elsewhere
              localList = localList.map(p => p.id === profile.id ? profile : p);
              localStorage.setItem('rpf_profiles', JSON.stringify(localList));
            }
            setProfiles(localList);
          } else {
            // New user without a profile doc yet (handled in Auth.tsx or on first save)
            setActiveUserProfile(null);
            
            const storedProfiles = localStorage.getItem('rpf_profiles');
            if (storedProfiles) {
              setProfiles(JSON.parse(storedProfiles));
            }
          }
        } catch (error) {
          console.error("Failed to load Cloud profile info:", error);
          // Fallback to local
          const storedProfiles = localStorage.getItem('rpf_profiles');
          if (storedProfiles) {
            setProfiles(JSON.parse(storedProfiles));
          }
        } finally {
          setSyncingProfile(false);
        }
      } else {
        // Logged out
        setActiveUserProfile(null);
        setProfiles([]);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // --- Helper to update and persist states ---
  const persistProfiles = (updated: OfficerProfile[]) => {
    setProfiles(updated);
    localStorage.setItem('rpf_profiles', JSON.stringify(updated));
  };

  const persistJournals = (updated: TAJournal[]) => {
    setJournals(updated);
    localStorage.setItem('rpf_journals', JSON.stringify(updated));
  };

  const persistRatesSetting = (updated: TARateRule[]) => {
    setRateRules(updated);
    localStorage.setItem('rpf_rates', JSON.stringify(updated));
  };

  // -----------------------------------------------------
  // Profile Handlers
  // -----------------------------------------------------
  const handleSaveProfile = (profile: OfficerProfile) => {
    const exists = profiles.some(p => p.id === profile.id);
    let updated: OfficerProfile[] = [];
    if (exists) {
      updated = profiles.map(p => p.id === profile.id ? profile : p);
    } else {
      updated = [...profiles, profile];
    }
    persistProfiles(updated);

    // If they updated themselves in the profiles list, synchronize to activeUserProfile state
    if (activeUserProfile && profile.id === activeUserProfile.id) {
      setActiveUserProfile(profile);
    }
  };

  const handleDeleteProfile = (id: string) => {
    const updated = profiles.filter(p => p.id !== id);
    persistProfiles(updated);
    if (activeUserProfile && id === activeUserProfile.id) {
      setActiveUserProfile(null);
    }
  };

  // Callback from successful registration
  const handleAuthSuccess = (userId: string, profile: OfficerProfile) => {
    setActiveUserProfile(profile);
    // Add to local list
    const exists = profiles.some(p => p.id === profile.id);
    const updated = exists 
      ? profiles.map(p => p.id === profile.id ? profile : p)
      : [profile, ...profiles];
    persistProfiles(updated);
  };

  // Callback when active user profile is updated in MyProfile component
  const handleActiveProfileUpdated = (updatedProfile: OfficerProfile) => {
    setActiveUserProfile(updatedProfile);
    
    // update local list as well
    const exists = profiles.some(p => p.id === updatedProfile.id);
    const updated = exists 
      ? profiles.map(p => p.id === updatedProfile.id ? updatedProfile : p)
      : [updatedProfile, ...profiles];
    persistProfiles(updated);
  };

  // -----------------------------------------------------
  // Rate Rules Handlers
  // -----------------------------------------------------
  const handleSaveRateRules = (rules: TARateRule[]) => {
    persistRatesSetting(rules);
  };

  // -----------------------------------------------------
  // TA Journal Claims Handlers
  // -----------------------------------------------------
  const handleSaveJournal = (journal: TAJournal) => {
    const exists = journals.some(j => j.id === journal.id);
    let updated: TAJournal[] = [];
    if (exists) {
      updated = journals.map(j => j.id === journal.id ? journal : j);
    } else {
      updated = [journal, ...journals];
    }
    persistJournals(updated);
  };

  const handleSaveAndPrintJournal = (journal: TAJournal) => {
    handleSaveJournal(journal);
    handleViewChange('print', journal.id);
  };

  const handleDeleteJournal = (id: string) => {
    const updated = journals.filter(j => j.id !== id);
    persistJournals(updated);
  };

  /**
   * Duplicate claim to a different month (1-Click template duplicate!)
   * If journal contains entries for 2026-05, duplicate will set dates to 2026-06 automatically!
   */
  const handleCloneJournal = (id: string) => {
    const source = journals.find(j => j.id === id);
    if (!source) return;

    // Shift month claimed (+1 month)
    const [year, month] = source.monthClaimed.split('-').map(Number);
    let nextMonth = month + 1;
    let nextYear = year;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const nextMonthStr = `${nextYear}-${String(nextMonth).padStart(2, '0')}`;

    // Duplicate all journeys, shifting the day component
    const clonedJourneys = source.journeys.map(j => {
      const dayComponent = j.date.split('-')[2] || '01';
      return {
        ...j,
        id: 'row_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
        date: `${nextMonthStr}-${dayComponent}`
      };
    });

    const totalsObj = recalculateJournalTotals(clonedJourneys);

    const clonedJournal: TAJournal = {
      ...JSON.parse(JSON.stringify(source)),
      id: 'journal_clone_' + Date.now(),
      monthClaimed: nextMonthStr,
      journeys: clonedJourneys,
      isDraft: true, // cloned should start as a draft!
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      percentage30Days: totalsObj.p30Days,
      percentage70Days: totalsObj.p70Days,
      percentage100Days: totalsObj.p100Days,
      totalDays: totalsObj.totalDays,
      totalAmount: totalsObj.totalAmount
    };

    const updated = [clonedJournal, ...journals];
    persistJournals(updated);
    
    // Redirect claimant to edit this newly duplicated draft immediately
    setSelectedJournalId(clonedJournal.id);
    setCurrentView('edit-claim');
    alert(`Successfully duplicated claims template format to ${nextMonthStr}! Loading draft edit view...`);
  };

  // --- Log Out Handler ---
  const handleSignOut = async () => {
    if (window.confirm('Are you sure you want to sign out of your RPF TA-Companion session?')) {
      try {
        await signOut(auth);
        setCurrentView('dashboard');
        setSelectedJournalId(undefined);
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
  };

  // --- View Changer Router ---
  const handleViewChange = (view: string, targetId?: string) => {
    setCurrentView(view);
    setSelectedJournalId(targetId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsMobileMenuOpen(false); // Close mobile sidebar if open
  };

  // --- Auth & loading checks ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f8f7f4] flex flex-col items-center justify-center p-6">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#2d302a] border-t-transparent mb-4"></div>
        <p className="text-[#2d302a] text-sm font-semibold tracking-wider font-mono">Loading App Context / लोड हो रहा है...</p>
      </div>
    );
  }

  // If user is not logged in / unauthenticated, enforce Auth component
  if (!authUser) {
    return (
      <div className="min-h-screen bg-[#f8f7f4] flex flex-col justify-between">
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex items-center justify-center">
          <Auth onAuthSuccess={handleAuthSuccess} />
        </main>
        
        {/* Simple Footer under Auth */}
        <footer className="py-6 border-t border-slate-200/60 text-slate-400 text-xs text-center bg-white/50">
          <div className="max-w-7xl mx-auto px-4">
            <p className="font-semibold text-slate-500">RPF Travelling Allowance Journal Automated Compiler</p>
            <p className="text-slate-400 mt-1">Built with Zero-Trust Secure Identity.</p>
          </div>
        </footer>
      </div>
    );
  }

  // Fallback profile if user logged in but Firestore doc sync is still loading or doesn't exist
  const finalProfile: OfficerProfile = activeUserProfile || {
    id: authUser.uid,
    pfNumber: 'Pending setup',
    name: authUser.displayName || authUser.email?.split('@')[0] || 'RPF Member',
    designation: 'Constable',
    branch: 'Security Branch',
    division: 'CKP Division',
    headquarter: 'RPF/POST/BUF',
    basicPay: 21700,
    scaleOfPay: '5,200-20,200',
    dateOfAppointment: '',
    ruleGoverned: 'S. Rule',
    gradePay: 2000
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f7f4] text-[#2d302a]">
      
      {/* Top Main Navigation Header Banner styled with Natural Tones */}
      <header className="bg-[#2d302a] text-stone-100 border-b border-[#c8d4a5]/10 shadow-sm sticky top-0 z-50 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Branding Shield Logo */}
            <div 
              onClick={() => handleViewChange('dashboard')}
              className="flex items-center gap-3 cursor-pointer select-none"
            >
              <div className="p-2 bg-[#c8d4a5]/10 rounded-lg text-[#c8d4a5]">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div id="branding-title" className="font-bold text-sm tracking-tight font-sans text-stone-100">RPF TA-Companion</div>
                <div className="text-[9px] text-[#c8d4a5] font-semibold tracking-wider uppercase font-mono">Chakradharpur Division</div>
              </div>
            </div>

            {/* Desktop Nav Items */}
            <nav className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
              <button
                onClick={() => handleViewChange('dashboard')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
                  currentView === 'dashboard' 
                    ? 'bg-white/10 text-[#c8d4a5]' 
                    : 'text-stone-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-[#c8d4a5]" />
                Dashboard / मुख्य पृष्ठ
              </button>
              
              <button
                onClick={() => handleViewChange('profiles')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
                  currentView === 'profiles' 
                    ? 'bg-white/10 text-[#c8d4a5]' 
                    : 'text-stone-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-4 h-4 text-[#c8d4a5]" />
                Staff Profiles / कर्मचारी सूची
              </button>

              <button
                onClick={() => handleViewChange('rates')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
                  currentView === 'rates' 
                    ? 'bg-white/10 text-[#c8d4a5]' 
                    : 'text-stone-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Sliders className="w-4 h-4 text-[#c8d4a5]" />
                Rate Settings / दर नियम
              </button>

              <button
                onClick={() => handleViewChange('my-profile')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
                  currentView === 'my-profile' 
                    ? 'bg-white/10 text-[#c8d4a5]' 
                    : 'text-stone-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <User className="w-4 h-4 text-[#c8d4a5]" />
                My Profile / मेरी प्रोफाइल
              </button>

              <button
                onClick={() => handleViewChange('new-claim')}
                className="inline-flex items-center gap-1.5 bg-[#c8d4a5] hover:bg-[#b0bf88] text-[#2d302a] px-3.5 py-2 rounded-lg shadow-sm transition ml-2 font-bold"
              >
                <Plus className="w-4 h-4" />
                Prepare Journal / नया दावा
              </button>
            </nav>

            {/* Authenticated User Profile Summary Card */}
            <div className="hidden lg:flex items-center gap-2.5 border-l border-white/10 pl-6 text-xs text-left">
              <button 
                onClick={() => handleViewChange('my-profile')}
                className="flex items-center gap-2 text-left hover:opacity-85"
                title="Manage active account profile"
              >
                <div className="p-1.5 rounded-full bg-white/10 text-[#c8d4a5] hover:bg-white/15">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-stone-100 flex items-center gap-1">
                    {finalProfile.name}
                    <CloudCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" title="Cloud Profile Synchronized" />
                  </div>
                  <div className="text-[9px] text-[#c8d4a5] font-mono leading-none">{finalProfile.designation} (PF: {finalProfile.pfNumber || 'Pending Setup'})</div>
                </div>
              </button>

              <button
                onClick={handleSignOut}
                id="signout-button"
                className="ml-4 p-2 text-stone-300 hover:text-red-400 hover:bg-white/5 rounded-lg transition"
                title="Sign Out of Session"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile menu triggers */}
            <div className="flex md:hidden items-center gap-2">
              <button
                onClick={handleSignOut}
                className="p-1.5 text-stone-300 hover:text-red-400 rounded-lg"
                title="Sign Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-stone-300 hover:text-white focus:outline-none"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

          </div>
        </div>

        {/* Mobile dropdown sidebar */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-white/5 bg-[#2d302a] py-3 px-4 space-y-2 text-sm text-left font-bold tracking-wide">
            <button
              onClick={() => handleViewChange('dashboard')}
              className="w-full flex items-center gap-2 px-3 py-2 text-stone-300 hover:text-white hover:bg-white/5 rounded-lg transition"
            >
              <LayoutDashboard className="w-4 h-4 text-[#c8d4a5]" />
              Dashboard / मुख्य पृष्ठ
            </button>
            <button
              onClick={() => handleViewChange('profiles')}
              className="w-full flex items-center gap-2 px-3 py-2 text-stone-300 hover:text-white hover:bg-white/5 rounded-lg transition"
            >
              <Users className="w-4 h-4 text-[#c8d4a5]" />
              Staff Profiles / कर्मचारी सूची
            </button>
            <button
              onClick={() => handleViewChange('rates')}
              className="w-full flex items-center gap-2 px-3 py-2 text-stone-300 hover:text-white hover:bg-white/5 rounded-lg transition"
            >
              <Sliders className="w-4 h-4 text-[#c8d4a5]" />
              Rate Settings / दर नियम
            </button>
            <button
              onClick={() => handleViewChange('my-profile')}
              className="w-full flex items-center gap-2 px-3 py-2 text-stone-300 hover:text-white hover:bg-white/5 rounded-lg transition"
            >
              <User className="w-4 h-4 text-[#c8d4a5]" />
              My Profile / मेरी प्रोफाइल
            </button>
            <button
              onClick={() => handleViewChange('new-claim')}
              className="w-full flex items-center gap-2 px-3 py-2 bg-[#c8d4a5] hover:bg-[#b0bf88] text-[#2d302a] rounded-lg transition"
            >
              <Plus className="w-4 h-4" />
              Prepare Journal / नया दावा
            </button>
          </div>
        )}
      </header>

      {/* Main Container Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 no-print">
        {currentView === 'dashboard' && (
          <Dashboard
            profiles={profiles}
            journals={journals}
            onViewChange={handleViewChange}
            onDeleteJournal={handleDeleteJournal}
            onCloneJournal={handleCloneJournal}
          />
        )}

        {currentView === 'profiles' && (
          <OfficerProfilesList
            profiles={profiles}
            onSaveProfile={handleSaveProfile}
            onDeleteProfile={handleDeleteProfile}
            onBack={() => handleViewChange('dashboard')}
          />
        )}

        {currentView === 'rates' && (
          <TARateSettings
            rules={rateRules}
            onSaveRules={handleSaveRateRules}
            onBack={() => handleViewChange('dashboard')}
          />
        )}

        {currentView === 'my-profile' && (
          <MyProfile
            userId={authUser.uid}
            initialProfile={finalProfile}
            onProfileUpdated={handleActiveProfileUpdated}
            onBack={() => handleViewChange('dashboard')}
          />
        )}

        {currentView === 'new-claim' && (
          <ClaimBuilder
            profiles={profiles}
            rateRules={rateRules}
            journals={journals}
            onSaveJournal={handleSaveJournal}
            onSaveAndPrint={handleSaveAndPrintJournal}
            onBack={() => handleViewChange('dashboard')}
          />
        )}

        {currentView === 'edit-claim' && selectedJournalId && (
          <ClaimBuilder
            profiles={profiles}
            rateRules={rateRules}
            existingJournalId={selectedJournalId}
            journals={journals}
            onSaveJournal={handleSaveJournal}
            onSaveAndPrint={handleSaveAndPrintJournal}
            onBack={() => handleViewChange('dashboard')}
          />
        )}

        {currentView === 'print' && selectedJournalId && (
          <JournalPrintView
            journal={journals.find(j => j.id === selectedJournalId)!}
            profiles={profiles}
            onBack={() => handleViewChange('dashboard')}
          />
        )}
      </main>

      {/* Printable Area - Only Visible when printing */}
      <div className="hidden print-only text-black py-4 bg-white min-h-screen">
        {currentView === 'print' && selectedJournalId && (
          <JournalPrintView
            journal={journals.find(j => j.id === selectedJournalId)!}
            profiles={profiles}
            onBack={() => handleViewChange('dashboard')}
          />
        )}
      </div>

      {/* Footer Banner */}
      <footer className="py-6 border-t border-slate-200/60 text-slate-400 text-xs text-center mt-auto bg-white/50 no-print">
        <div className="max-w-7xl mx-auto px-4">
          <p className="font-semibold text-slate-500">RPF Travelling Allowance Journal Automated Compiler</p>
          <p className="text-slate-400 mt-1">
            Built for Chakradharpur Division, South Eastern Railway. Supports 7th CPC slab calculations rules.
          </p>
        </div>
      </footer>

    </div>
  );
}
