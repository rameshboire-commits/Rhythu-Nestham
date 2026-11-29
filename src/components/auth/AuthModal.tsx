import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import {
  Lock,
  Phone,
  UserCheck,
  ShieldCheck,
  Mail,
  User,
  Sprout,
  ShoppingBag,
  Wrench,
  Eye,
  EyeOff,
  KeyRound,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { authAPI, AuthUser } from '../../lib/api';
import { UserRole } from '../../lib/types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  initialRole?: UserRole;
  onAuthSuccess?: (user: AuthUser) => void;
}

type AuthMethod = 'phone' | 'email' | 'magic';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  initialRole = 'consumer',
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [authMethod, setAuthMethod] = useState<AuthMethod>('phone');
  const [role, setRole] = useState<UserRole>(initialRole);

  // Email & Password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Phone OTP state
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);

  // Magic Link state
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  // Profile fields
  const [fullName, setFullName] = useState('');
  const [farmOrBusinessName, setFarmOrBusinessName] = useState('');
  const [district] = useState('Medak, Telangana');

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [authenticatedUser, setAuthenticatedUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState('');

  React.useEffect(() => {
    setMode(initialMode);
    setRole(initialRole);
    setIsSuccess(false);
    setError('');
    setOtpSent(false);
    setOtpCode('');
    setDemoOtpHint(null);
    setMagicLinkSent(false);
  }, [initialMode, initialRole, isOpen]);

  const handleGoogleSignIn = async () => {
    setError('');
    setIsGoogleLoading(true);
    try {
      const user = await authAPI.loginWithGoogle(role);
      if (user) {
        setAuthenticatedUser(user);
        setIsSuccess(true);
        onAuthSuccess?.(user);
      }
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    if (mode === 'register' && !fullName.trim()) {
      setError('Please enter your full name');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authAPI.sendPhoneOtp(phone);
      setOtpSent(true);
      if (res.demoCode) {
        setDemoOtpHint(res.demoCode);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (otpCode.trim().length < 4) {
      setError('Please enter the 6-digit OTP code');
      return;
    }

    setIsLoading(true);
    try {
      const user = await authAPI.verifyPhoneOtp(phone, otpCode, role, fullName);
      setAuthenticatedUser(user);
      setIsSuccess(true);
      onAuthSuccess?.(user);
    } catch (err: any) {
      setError(err?.message || 'Invalid OTP code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password');
      return;
    }
    if (mode === 'register' && !fullName.trim()) {
      setError('Please enter your full name');
      return;
    }

    setIsLoading(true);
    try {
      let user: AuthUser;
      if (mode === 'login') {
        user = await authAPI.login(email, password, role);
      } else {
        user = await authAPI.register({
          name: fullName.trim(),
          phone: phone.trim() || '+91 98765 43210',
          email: email.trim(),
          password,
          role,
          farmOrBusinessName: farmOrBusinessName.trim() || undefined,
          district,
        });
      }

      setAuthenticatedUser(user);
      setIsSuccess(true);
      onAuthSuccess?.(user);
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    setIsLoading(true);
    try {
      await authAPI.sendMagicLink(email);
      setMagicLinkSent(true);
    } catch (err: any) {
      setError(err?.message || 'Could not send magic link.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDone = () => {
    onClose();
    setIsSuccess(false);
    setError('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleDone}
      title={mode === 'login' ? 'Sign In to Rythu Nestham' : 'Create Rythu Nestham Account'}
      maxWidth="sm"
    >
      {isSuccess && authenticatedUser ? (
        <div className="text-center py-6 space-y-3">
          <div className="w-14 h-14 rounded-full bg-[#2E7D32]/15 text-[#2E7D32] flex items-center justify-center mx-auto animate-bounce">
            <UserCheck className="w-8 h-8" />
          </div>
          <h4 className="font-heading font-extrabold text-lg text-[#12372A]">
            Welcome, {authenticatedUser.name}!
          </h4>
          <p className="text-xs text-[#66736A]">
            Signed in as{' '}
            <span className="font-bold text-[#2E7D32] capitalize">
              {authenticatedUser.role}
            </span>
            . Explore verified produce and direct grower relationships.
          </p>
          <Button variant="primary" fullWidth onClick={handleDone} className="mt-4">
            Continue to Marketplace
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Login / Create Account Tabs */}
          <div className="flex border-b border-[#12372A]/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'border-[#12372A] text-[#12372A]'
                  : 'border-transparent text-[#66736A] hover:text-[#12372A]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'border-[#2E7D32] text-[#2E7D32]'
                  : 'border-transparent text-[#66736A] hover:text-[#12372A]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Role Pill Selector */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-[#12372A] uppercase tracking-wider">
              Account Role
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8F5EC] rounded-xl border border-[#12372A]/10">
              <button
                type="button"
                onClick={() => setRole('farmer')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  role === 'farmer' ? 'bg-[#12372A] text-[#F8F5EC] shadow-xs' : 'text-[#66736A] hover:text-[#12372A]'
                }`}
              >
                <Sprout className="w-3.5 h-3.5" />
                <span>Farmer</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('consumer')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  role === 'consumer' ? 'bg-[#2E7D32] text-white shadow-xs' : 'text-[#66736A] hover:text-[#12372A]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Buyer</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('supplier')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  role === 'supplier' ? 'bg-[#E5A83B] text-[#172019] shadow-xs' : 'text-[#66736A] hover:text-[#12372A]'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Supplier</span>
              </button>
            </div>
          </div>

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-white border border-[#12372A]/15 hover:border-[#12372A]/35 hover:bg-[#F8F5EC]/60 text-[#172019] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{isGoogleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>

          {/* Divider */}
          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-[#12372A]/10" />
            <span className="shrink mx-3 text-[10px] font-semibold uppercase tracking-wider text-[#66736A]">
              Or continue with
            </span>
            <div className="flex-grow border-t border-[#12372A]/10" />
          </div>

          {/* Auth Method Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F8F5EC] rounded-xl border border-[#12372A]/10">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('phone');
                setError('');
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                authMethod === 'phone'
                  ? 'bg-white text-[#12372A] shadow-xs border border-[#12372A]/10'
                  : 'text-[#66736A] hover:text-[#12372A]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Phone OTP</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('email');
                setError('');
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                authMethod === 'email'
                  ? 'bg-white text-[#12372A] shadow-xs border border-[#12372A]/10'
                  : 'text-[#66736A] hover:text-[#12372A]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('magic');
                setError('');
                setMagicLinkSent(false);
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                authMethod === 'magic'
                  ? 'bg-white text-[#12372A] shadow-xs border border-[#12372A]/10'
                  : 'text-[#66736A] hover:text-[#12372A]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Magic Link</span>
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Method 1: Phone OTP */}
          {authMethod === 'phone' && (
            <form onSubmit={otpSent ? handleVerifyPhoneOtp : handleSendPhoneOtp} className="space-y-3">
              {mode === 'register' && !otpSent && (
                <Input
                  label="Full Name"
                  placeholder="e.g. Ramesh Kumar"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  leftIcon={<User className="w-4 h-4" />}
                  required
                />
              )}

              <Input
                label="Mobile Number (+91)"
                placeholder="98765 43210"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leftIcon={<Phone className="w-4 h-4" />}
                disabled={otpSent}
                required
              />

              {otpSent && (
                <>
                  <Input
                    label="6-Digit Verification OTP"
                    placeholder="Enter OTP (e.g. 123456)"
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    leftIcon={<KeyRound className="w-4 h-4" />}
                    required
                  />
                  {demoOtpHint && (
                    <div className="p-2.5 bg-[#2E7D32]/10 border border-[#2E7D32]/20 rounded-xl text-[11px] text-[#12372A] flex items-center justify-between">
                      <span>Demo Mode OTP:</span>
                      <span className="font-mono font-bold text-[#2E7D32]">{demoOtpHint}</span>
                    </div>
                  )}
                </>
              )}

              <div className="flex gap-2">
                {otpSent && (
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                      setError('');
                    }}
                  >
                    Change
                  </Button>
                )}
                <Button type="submit" variant="primary" fullWidth size="md" isLoading={isLoading}>
                  {otpSent ? 'Verify OTP & Sign In' : 'Send OTP via SMS'}
                </Button>
              </div>
            </form>
          )}

          {/* Method 2: Email & Password */}
          {authMethod === 'email' && (
            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {mode === 'register' && (
                <>
                  <Input
                    label="Full Name"
                    placeholder="e.g. Ramesh Kumar"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    leftIcon={<User className="w-4 h-4" />}
                    required
                  />
                  {role === 'farmer' && (
                    <Input
                      label="Farm Name / Village"
                      placeholder="e.g. Deccan Organic Farm, Medak"
                      value={farmOrBusinessName}
                      onChange={(e) => setFarmOrBusinessName(e.target.value)}
                      leftIcon={<Sprout className="w-4 h-4" />}
                    />
                  )}
                  {role === 'supplier' && (
                    <Input
                      label="Business / Dealership Name"
                      placeholder="e.g. Kisan Drip Solutions"
                      value={farmOrBusinessName}
                      onChange={(e) => setFarmOrBusinessName(e.target.value)}
                      leftIcon={<Wrench className="w-4 h-4" />}
                    />
                  )}
                </>
              )}

              <Input
                label="Email Address"
                placeholder="you@example.com"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
                required
              />

              <Input
                label="Password"
                placeholder="••••••••"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="cursor-pointer hover:text-[#12372A]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                required
              />

              <Button type="submit" variant="primary" fullWidth size="md" isLoading={isLoading}>
                {mode === 'login' ? 'Sign In with Email' : 'Create Account'}
              </Button>
            </form>
          )}

          {/* Method 3: Passwordless Magic Link */}
          {authMethod === 'magic' && (
            magicLinkSent ? (
              <div className="p-4 rounded-2xl bg-[#2E7D32]/10 border border-[#2E7D32]/20 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-[#2E7D32] mx-auto" />
                <p className="text-xs font-bold text-[#12372A]">Magic Link Sent!</p>
                <p className="text-[11px] text-[#66736A]">
                  Check <span className="font-semibold text-[#12372A]">{email}</span> and click the login link to sign in instantly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleMagicLinkSubmit} className="space-y-3">
                <Input
                  label="Email Address"
                  placeholder="you@example.com"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                />
                <Button type="submit" variant="primary" fullWidth size="md" isLoading={isLoading}>
                  Send Instant Login Link
                </Button>
              </form>
            )
          )}

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#66736A] pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
            <span>Secured with Google OAuth, SMS OTP & Supabase Auth</span>
          </div>
        </div>
      )}
    </Modal>
  );
};
