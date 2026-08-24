import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/contexts/ToastContext';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';

export function LoginPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string })?.from || '/browse';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      showToast('Please fill in all fields.', 'warning');
      return;
    }
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        showToast('Invalid email or password. Please try again.', 'error');
      } else {
        showToast(error.message, 'error');
      }
      setLoading(false);
      return;
    }

    if (data.user) {
      showToast('Welcome back to CampusMart!', 'success');
      navigate(from, { replace: true });
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left side - form */}
      <div className="flex flex-col bg-white dark:bg-gray-950">
        <div className="flex items-center justify-between p-6">
          <Link to="/">
            <Logo size="md" />
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-12">
          <div className="w-full max-w-md">
            <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>
            <h1 className="font-display text-3xl font-extrabold text-gray-900 dark:text-white">Welcome back</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Sign in to your CampusMart account
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label className="label" htmlFor="email">College Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@college.edu.in"
                    className="input pl-12"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="password">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input pl-12 pr-12"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
                  Forgot password?
                </Link>
              </div>

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-center dark:bg-brand-900/20">
              <GraduationCap className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              <p className="text-xs text-brand-700 dark:text-brand-300">
                Only verified college email addresses are allowed.
              </p>
            </div>

            <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Don't have an account?{' '}
              <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Right side - decorative */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 to-brand-800 lg:block">
        <div className="absolute inset-0 opacity-10">
          <GraduationCap className="absolute -right-20 -top-20 h-96 w-96" />
          <GraduationCap className="absolute -bottom-20 -left-20 h-72 w-72" />
        </div>
        <div className="relative flex h-full flex-col justify-center p-12 text-white">
          <h2 className="font-display text-4xl font-extrabold leading-tight text-balance">
            Your Campus. Your Marketplace.
          </h2>
          <p className="mt-4 max-w-md text-brand-50">
            Buy and sell with verified students. Search for books, electronics, furniture, cycles, and more — all on your campus.
          </p>
          <div className="mt-12 space-y-4">
            {[
              'Verified college students only',
              'Private in-app messaging',
              'Real-time chat updates',
              'Light & dark mode',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-white/20">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-brand-50">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
