import React, { useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth, saveUserProfile } from '../firebase';
import { OfficerProfile } from '../types';
import { Shield, Lock, Mail, User, Badge, Landmark, Calendar, FileText, ChevronRight, AlertCircle, Eye, EyeOff, CheckCircle } from 'lucide-react';

interface AuthProps {
  onAuthSuccess: (userId: string, profile: OfficerProfile) => void;
}

export default function Auth({ onAuthSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOperationNotAllowed, setIsOperationNotAllowed] = useState(false);
  const [loading, setLoading] = useState(false);

  // Profile Fields for Sign-Up
  const [pfNumber, setPfNumber] = useState('');
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Constable');
  const [branch, setBranch] = useState('Security Branch');
  const [division, setDivision] = useState('CKP Division');
  const [headquarter, setHeadquarter] = useState('RPF/POST/BUF');
  const [basicPay, setBasicPay] = useState('21700');
  const [scaleOfPay, setScaleOfPay] = useState('5,200-20,200');
  const [dateOfAppointment, setDateOfAppointment] = useState('');
  const [ruleGoverned, setRuleGoverned] = useState('S. Rule');

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsOperationNotAllowed(false);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      
      // Profiles will sync correctly in App.tsx
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      if (err.code === 'auth/operation-not-allowed') {
        setIsOperationNotAllowed(true);
        setError('Google Sign-In is not enabled on this Firebase Project.');
      } else {
        setError(err.message || 'An error occurred during Google Sign-In.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsOperationNotAllowed(false);
    setLoading(true);

    try {
      if (isLogin) {
        // Sign In
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Profiles will be fetched and synced inside the parent App component
      } else {
        // Registration / Sign Up
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }

        if (!name.trim()) {
          throw new Error('Please enter your full name.');
        }

        if (!pfNumber.trim()) {
          throw new Error('Please enter your PF/Employee Number.');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Update display name
        await updateProfile(user, { displayName: name });

        // Save profile to Firestore
        const newProfile: OfficerProfile = {
          id: user.uid,
          pfNumber,
          name,
          designation,
          branch,
          division,
          headquarter,
          basicPay: Number(basicPay) || 21700,
          scaleOfPay,
          dateOfAppointment,
          ruleGoverned,
          gradePay: 2000 // default fallback
        };

        await saveUserProfile(user.uid, newProfile);
        onAuthSuccess(user.uid, newProfile);
      }
    } catch (err: any) {
      console.error('Authentication Error:', err);
      let friendlyMessage = err.message || 'An error occurred during authentication.';
      
      if (err.code === 'auth/operation-not-allowed' || (err.message && err.message.includes('operation-not-allowed'))) {
        setIsOperationNotAllowed(true);
        friendlyMessage = 'Firebase Authentication provider "Email/Password" is not enabled in your console.';
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        friendlyMessage = 'Invalid email or password.';
      } else if (err.code === 'auth/email-already-in-use') {
        friendlyMessage = 'An account with this email already exists.';
      } else if (err.code === 'auth/weak-password') {
        friendlyMessage = 'Password should be at least 6 characters.';
      } else if (err.message?.includes('the client is offline')) {
        friendlyMessage = 'Network error. Please check your internet connection.';
      }
      setError(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div 
        id="auth-container" 
        className="w-full max-w-4xl bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 flex flex-col md:flex-row min-h-[500px]"
      >
        {/* Left Informative Banner/Pane */}
        <div className="w-full md:w-5/12 bg-[#2d302a] text-stone-100 p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-[#c8d4a5]/20 rounded-lg text-[#c8d4a5]">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#c8d4a5] font-sans">RPF TA-Companion</h2>
                <p className="text-[9px] uppercase tracking-widest opacity-60 mt-1">Railway Protection Force</p>
              </div>
            </div>
            
            <div className="pt-8 space-y-3">
              <h3 className="text-xl font-bold font-sans text-stone-100">Secure Access Portal</h3>
              <p className="text-stone-300 text-xs leading-relaxed">
                Log in to compile monthly journals, manage multi-officer profiles, configure CPC slab rates, and generate print-ready official forms.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-stone-700/60 mt-12 md:mt-0">
            <p className="text-[10px] text-[#c8d4a5] font-mono uppercase tracking-wider">
              Powered by Firestore Secure Auth
            </p>
            <p className="text-[10px] text-stone-400 mt-1 leading-snug">
              Ensuring Zero-Trust security and attribute-based profile isolation.
            </p>
          </div>
        </div>

        {/* Right Form Pane */}
        <div className="w-full md:w-7/12 p-8 space-y-6 flex flex-col justify-center">
          <div className="text-left">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight font-sans">
              {isLogin ? 'Sign In / लॉगिन' : 'Create Account / पंजीकरण'}
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              {isLogin ? 'Enter your emails credentials to continue' : 'Set up your cloud authentication profile'}
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs leading-relaxed space-y-2">
              <div className="flex items-start gap-2 font-bold text-red-800">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              
              {isOperationNotAllowed && (
                <div className="mt-2 pt-2 border-t border-red-100 text-slate-700 text-[11px] space-y-2 text-left">
                  <p className="font-bold text-slate-800">⚠️ How to enable "Email & Password" Login / इसे कैसे चालू करें:</p>
                  <ol className="list-decimal list-inside space-y-1.5 font-sans pl-1">
                    <li>Go to your <strong className="text-[#5a5a40]">Firebase Console</strong> at <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="underline font-bold text-blue-600">console.firebase.google.com</a></li>
                    <li>Open your project: <strong className="font-mono text-slate-900 bg-slate-100 px-1 py-0.5 rounded">northern-lock-9sjh2</strong></li>
                    <li>Click <strong className="text-slate-900">Authentication</strong> in the left sidebar menu.</li>
                    <li>Click the <strong className="text-slate-900">Sign-in method</strong> tab (near top).</li>
                    <li>Click <strong className="text-slate-900">Add new provider</strong> and choose <strong className="text-slate-900">Email/Password</strong>.</li>
                    <li>Toggle the <strong className="text-slate-900">Enable</strong> switch to active and click <strong className="text-stone-100 bg-stone-700 px-1 py-px rounded">Save</strong>.</li>
                  </ol>
                  <p className="text-[10px] italic text-slate-500 pt-1">Once enabled, you can instantly register or log in using this form.</p>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4 text-left">
            
            {/* Split row for Email and Password */}
            <div className={`grid grid-cols-1 ${!isLogin ? 'sm:grid-cols-2' : ''} gap-4`}>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="e.g. nitesh@rpf.gov.in"
                    className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    className="block w-full pl-9 pr-10 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {!isLogin && (
              <>
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                    Official RPF Profile Information / आधिकारिक कर्मचारी जानकारी
                  </span>

                  {/* Complete mandatory fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Name */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Full Name * (नाम)
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <User className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          required
                          placeholder="Rajesh Kumar"
                          className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* PF Number */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        PF / Employee ID * (पीएफ नंबर)
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <Badge className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          required
                          placeholder="e.g., 1200384"
                          className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white font-mono"
                          value={pfNumber}
                          onChange={(e) => setPfNumber(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Designation */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Designation (पद)
                      </label>
                      <select
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white"
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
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
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Basic Pay (Rs.) *
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <span className="text-xs font-mono">₹</span>
                        </span>
                        <input
                          type="number"
                          required
                          placeholder="56900"
                          className="block w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white font-mono"
                          value={basicPay}
                          onChange={(e) => setBasicPay(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Scale of pay */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Scale Of Pay
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., 9300-34800"
                        className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white"
                        value={scaleOfPay}
                        onChange={(e) => setScaleOfPay(e.target.value)}
                      />
                    </div>

                    {/* Date Of Appointment */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Date of Appointment
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                          <Calendar className="w-4 h-4" />
                        </span>
                        <input
                          type="date"
                          className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white font-mono"
                          value={dateOfAppointment}
                          onChange={(e) => setDateOfAppointment(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Security Branch / Division / Headquarter / Post */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Security Branch / division
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Security Branch"
                          className="block w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50"
                          value={branch}
                          onChange={(e) => setBranch(e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder="CKP Division"
                          className="block w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50"
                          value={division}
                          onChange={(e) => setDivision(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* HQ / Post and Rule Governed */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        HQ Post / Rule Governed By
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="NDLS (Post)"
                          className="block w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50"
                          value={headquarter}
                          onChange={(e) => setHeadquarter(e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder="S. Rule"
                          className="block w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50"
                          value={ruleGoverned}
                          onChange={(e) => setRuleGoverned(e.target.value)}
                        />
                      </div>
                    </div>

                  </div>
                </div>

                <div className="space-y-4 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        className="block w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5a5a40]"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2.5 mt-2 bg-[#5a5a40] hover:bg-[#4a4a35] text-stone-100 font-bold text-xs rounded-lg uppercase tracking-widest shadow-sm transition-all flex items-center justify-center gap-1.5 ${
                loading ? 'opacity-80 cursor-not-allowed' : ''
              }`}
            >
              {loading ? 'Please wait / प्रतीक्षा करें...' : isLogin ? 'Access Cloud Dashboard' : 'Confirm Registration'}
              {!loading && <ChevronRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Alternative Google Sign-In options */}
          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-4 text-slate-400 text-[10px] uppercase font-bold tracking-wider">or sign in with</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-bold text-xs shadow-xs"
          >
            <svg className="w-4 h-4 text-current" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Google Identity Provider (Active by Default)
          </button>

          <div className="pt-4 border-t border-slate-100 text-center">
            <button
              onClick={() => {
                setError(null);
                setIsOperationNotAllowed(false);
                setIsLogin(!isLogin);
              }}
              className="text-xs text-[#5a5a40] hover:text-[#2d302a] font-semibold underline underline-offset-4"
            >
              {isLogin ? "New personnel? Create a cloud-synced account" : "Already have an account? Sign In"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
