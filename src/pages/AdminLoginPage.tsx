import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Lock } from 'lucide-react';
import { useRegistry } from '../context/RegistryContext';

export function AdminLoginPage() {
  const {
    loginAdmin,
    adminUser,
    navigate,
    isPasswordRecovery,
    requestPasswordReset,
    completePasswordReset,
    cancelPasswordRecovery,
  } = useRegistry();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Recovery mode (user clicked Supabase password reset link in email)
  if (isPasswordRecovery) {
    const handleCompleteReset = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);

      if (newPassword.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setIsSubmitting(true);
      const res = await completePasswordReset(newPassword);
      setIsSubmitting(false);

      if (!res.ok) {
        setError(res.error ?? 'Failed to update password.');
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
    };

    return (
      <div className="max-w-md mx-auto py-4 space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-slate-900">
              <KeyRound className="w-4 h-4 text-blue-700" />
              <h1 className="text-xl font-bold tracking-tight">Set New Password</h1>
            </div>
            <p className="text-sm text-slate-600">
              Enter a new password for your administrator account.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 bg-red-50 border border-red-200 rounded-md flex items-start gap-2.5 text-sm text-red-900"
            >
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleCompleteReset} className="space-y-4">
            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-md transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => void cancelPasswordRecovery()}
            className="w-full text-center text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Cancel and return to login
          </button>
        </div>
      </div>
    );
  }

  if (adminUser) {
    return (
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-lg p-6 sm:p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Admin Session Active</h1>
        <p className="text-sm text-slate-600">
          Signed in as <span className="font-medium text-slate-900 break-all">{adminUser.email}</span>.
        </p>
        <button
          type="button"
          onClick={() => navigate('admin-dashboard')}
          className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
        >
          Open Admin Dashboard
        </button>
      </div>
    );
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const res = await loginAdmin(email, password);
    setIsSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Authentication failed.');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSentTo(null);
    setIsSubmitting(true);
    const res = await requestPasswordReset(resetEmail);
    setIsSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not send reset email.');
      return;
    }
    setResetSentTo(resetEmail.trim().toLowerCase());
  };

  if (mode === 'forgot') {
    return (
      <div className="max-w-md mx-auto py-4 space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-slate-900">
              <KeyRound className="w-4 h-4 text-blue-700" />
              <h1 className="text-xl font-bold tracking-tight">Forgot Password</h1>
            </div>
            <p className="text-sm text-slate-600">
              Enter your admin email address and we will send you a password recovery link.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 bg-red-50 border border-red-200 rounded-md flex items-start gap-2.5 text-sm text-red-900"
            >
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {resetSentTo && (
            <div
              role="status"
              className="p-4 bg-emerald-50 border border-emerald-500 rounded-md flex items-start gap-2.5 text-sm text-emerald-950"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                Password reset email sent to{' '}
                <span className="font-semibold">{resetSentTo}</span>. Open the link in your inbox to set a new password.
              </div>
            </div>
          )}

          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="reset-email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@example.com"
                required
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-md transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setResetSentTo(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Admin Login</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto py-4 space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Lock className="w-4 h-4 text-blue-700" />
            <h1 className="text-xl font-bold tracking-tight">Admin Login</h1>
          </div>
          <p className="text-sm text-slate-600">
            Sign in with your Supabase administrator account to manage registrations, group transfers, capacity rules, and reports.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 bg-red-50 border border-red-200 rounded-md flex items-start gap-2.5 text-sm text-red-900"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
              autoComplete="email"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
              autoComplete="current-password"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setError(null);
                  setResetSentTo(null);
                  setMode('forgot');
                }}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-md transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In to Admin Workspace'}
          </button>
        </form>

        <p className="text-xs text-slate-500 border-t border-slate-100 pt-4">
          Authenticated via Supabase Auth and verified against <span className="font-mono">public.admin_profiles</span>.
        </p>
      </div>
    </div>
  );
}
