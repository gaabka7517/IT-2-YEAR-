import React, { useState } from 'react';
import { AlertCircle, Lock } from 'lucide-react';
import { useRegistry } from '../context/RegistryContext';

export function AdminLoginPage() {
  const { loginAdmin, adminUser, navigate } = useRegistry();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (adminUser) {
    return (
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-lg p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Admin Session Active</h1>
        <p className="text-sm text-slate-600">
          Signed in as <span className="font-medium text-slate-900">{adminUser.email}</span>.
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const res = await loginAdmin(email, password);
    setIsSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Authentication failed.');
    }
  };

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

        <form onSubmit={handleSubmit} className="space-y-4">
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
