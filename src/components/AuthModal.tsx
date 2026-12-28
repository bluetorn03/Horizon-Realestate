import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { loadGoogleIdentityScript } from '../lib/googleGis';

interface AuthModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onSuccess }) => {
  const {
    googleClientId,
    signInWithGoogleCredential,
    signInWithEmail,
    signUpWithEmail,
    requestPasswordReset,
  } = useAuth();

  const [tab, setTab] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [googleReady, setGoogleReady] = useState(false);
  const googleBtnHostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    if (!googleClientId) {
      setGoogleReady(false);
      return;
    }

    loadGoogleIdentityScript().then((loaded) => {
      if (!active || !loaded || !window.google?.accounts?.id || !googleBtnHostRef.current) {
        return;
      }

      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response) => {
            if (!response?.credential) return;
            setError(null);
            setLoading(true);
            try {
              await signInWithGoogleCredential(response.credential);
              if (onSuccess) onSuccess();
              onClose();
            } catch (err: any) {
              setError(err?.message || 'Google sign-in failed. Please try again.');
            } finally {
              setLoading(false);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        googleBtnHostRef.current.innerHTML = '';
        const hostWidth = Math.min(380, Math.max(260, googleBtnHostRef.current.clientWidth || 360));
        window.google.accounts.id.renderButton(googleBtnHostRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: hostWidth,
          logo_alignment: 'center',
        });
        setGoogleReady(true);
      } catch (err) {
        console.error('GIS initialization failed:', err);
        setGoogleReady(false);
      }
    });

    return () => {
      active = false;
    };
  }, [googleClientId, onClose, onSuccess, signInWithGoogleCredential, tab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (tab === 'forgot') {
        const msg = await requestPasswordReset(email);
        setNotice(msg);
        return;
      }

      if (tab === 'signin') {
        await signInWithEmail(email, password);
      } else {
        if (!displayName.trim()) {
          throw new Error('Please enter your full name.');
        }
        await signUpWithEmail(email, password, displayName, phone);
      }
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleFallbackGoogleClick = () => {
    if (!googleClientId) {
      setError('Continue with Google is not configured yet. Add google_client_id inside your private horizon-private/config.php.');
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      setError('Google Sign-In script could not be loaded. Check your internet connection or use email login.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div
        id="auth-modal-container"
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden my-auto border border-stone-200 animate-in zoom-in-95 duration-200"
      >
        {/* Header Branding */}
        <div className="bg-[#0b1329] text-white p-6 relative">
          <button
            id="auth-modal-close-btn"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 mb-2">
            <div className="flex items-end gap-0.5 h-6 w-6 justify-center pb-0.5">
              <div className="w-1 h-3.5 bg-amber-600 rounded-t-[1px]"></div>
              <div className="w-1 h-6 bg-amber-500 rounded-t-[1px]"></div>
              <div className="w-1 h-4 bg-amber-700 rounded-t-[1px]"></div>
            </div>
            <span className="font-brand font-bold text-base tracking-wider text-white">
              HORIZON ESTATES
            </span>
          </div>

          <h3 className="text-xl font-bold font-serif-luxury text-white">
            {tab === 'signin'
              ? 'Welcome Back'
              : tab === 'signup'
              ? 'Create Exclusive Account'
              : 'Reset Your Password'}
          </h3>
          <p className="text-xs text-slate-300 mt-1">
            {tab === 'signin'
              ? 'Sign in to access property management, book viewings, and save favorites.'
              : tab === 'signup'
              ? 'Join Horizon Estates to submit luxury properties and schedule private viewings.'
              : 'Enter your registered email address to receive a secure password reset link.'}
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex border-b border-stone-200 bg-stone-50">
          <button
            id="auth-tab-signin"
            onClick={() => {
              setTab('signin');
              setError(null);
              setNotice(null);
            }}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center transition-all ${
              tab === 'signin'
                ? 'bg-white text-slate-900 border-b-2 border-amber-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            id="auth-tab-signup"
            onClick={() => {
              setTab('signup');
              setError(null);
              setNotice(null);
            }}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center transition-all ${
              tab === 'signup'
                ? 'bg-white text-slate-900 border-b-2 border-amber-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {tab !== 'forgot' && (
            <>
              {/* Google Sign-In Container */}
              <div>
                {googleClientId ? (
                  <div className="space-y-2">
                    <div
                      ref={googleBtnHostRef}
                      className={`w-full flex justify-center min-h-[42px] ${googleReady ? '' : 'hidden'}`}
                    />
                    {!googleReady && (
                      <button
                        id="google-signin-btn"
                        type="button"
                        onClick={handleFallbackGoogleClick}
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white border border-stone-300 hover:bg-stone-50 text-slate-700 font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                      >
                        <GoogleMark />
                        <span>Continue with Google</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    id="google-signin-btn"
                    type="button"
                    onClick={handleFallbackGoogleClick}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white border border-stone-300 hover:bg-stone-50 text-slate-700 font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <GoogleMark />
                    <span>Continue with Google</span>
                  </button>
                )}
              </div>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-stone-200 w-full"></div>
                <span className="bg-white px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap shrink-0">
                  Or with email
                </span>
                <div className="border-t border-stone-200 w-full"></div>
              </div>
            </>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'signup' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Aarav Mehta"
                      className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                    Phone Number (Optional)
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-700 mb-1">
                Email Address *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {tab !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold uppercase text-slate-700">
                    Password *
                  </label>
                  {tab === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTab('forgot');
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-[11px] font-semibold text-amber-700 hover:text-amber-800"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={tab === 'signup' ? 8 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'signup' ? 'Minimum 8 characters' : '••••••••'}
                    className="w-full pl-9 pr-10 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-[#0b1329] hover:bg-slate-900 text-white font-bold text-xs uppercase tracking-wider py-2.5 rounded-lg flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <span>
                {loading
                  ? 'Please wait...'
                  : tab === 'signin'
                  ? 'Sign In'
                  : tab === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
              </span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </button>

            {tab === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  setError(null);
                  setNotice(null);
                }}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 pt-1"
              >
                &larr; Back to Sign In
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

const GoogleMark: React.FC = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);
