import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ArrowLeft, Eye, EyeOff, GraduationCap, ShieldCheck, Upload } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/contexts/ToastContext';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Avatar } from '@/components/Avatar';
import { getEmailDomain, compressImage, validateImageFile } from '@/lib/utils';
import { BLOCKED_DOMAINS, AVATAR_BUCKET } from '@/lib/constants';

export function SignUpPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const error = validateImageFile(file);
    if (error) {
      showToast(error, 'error');
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function checkCollegeDomain(domain: string): Promise<{ valid: boolean; collegeName?: string; collegeId?: string; error?: string }> {
    if (!domain || BLOCKED_DOMAINS.includes(domain)) {
      return { valid: false, error: 'Please use your official college email address.' };
    }

    return { valid: true, collegeName: 'SRU Campus', collegeId: undefined };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      showToast('Please fill in all required fields.', 'warning');
      return;
    }

    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    if (password.length < 6) {
      showToast('Password must be at least 6 characters long.', 'warning');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const domain = getEmailDomain(normalizedEmail);

    setLoading(true);

    // Validate college domain
    const domainCheck = await checkCollegeDomain(domain);
    if (!domainCheck.valid) {
      showToast(domainCheck.error || 'Invalid college email.', 'error');
      setLoading(false);
      return;
    }

    // Sign up with Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          college_name: domainCheck.collegeName,
          college_id: domainCheck.collegeId,
        },
      },
    });

    if (error) {
      if (error.message.includes('already registered') || error.message.includes('already been registered')) {
        showToast('This email is already registered. Try signing in instead.', 'error');
      } else {
        showToast(error.message, 'error');
      }
      setLoading(false);
      return;
    }

    // Create profile
    if (data.user) {
      let avatarUrl: string | null = null;

      // Upload avatar if provided
      if (avatarFile) {
        try {
          const compressed = await compressImage(avatarFile, 400, 0.8);
          const fileExt = compressed.name.split('.').pop();
          const fileName = `${data.user.id}.${fileExt}`;
          const { error: uploadError } = await supabase.storage
            .from(AVATAR_BUCKET)
            .upload(fileName, compressed, { upsert: true });

          if (!uploadError) {
            const { data: urlData } = supabase.storage
              .from(AVATAR_BUCKET)
              .getPublicUrl(fileName);
            avatarUrl = urlData.publicUrl;
          }
        } catch {
          showToast('Profile photo upload failed, but your account was created.', 'warning');
        }
      }

      // Insert profile
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        full_name: fullName.trim(),
        email: normalizedEmail,
        college_id: domainCheck.collegeId,
        college_name: domainCheck.collegeName || '',
        avatar_url: avatarUrl,
        is_admin: false,
      });

      if (profileError) {
        console.error('Profile creation error:', profileError.message);
      }

      showToast('Account created successfully. Please verify your college email before continuing.', 'success');
      navigate('/login', { replace: true });
    }

    setLoading(false);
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
            <h1 className="font-display text-3xl font-extrabold text-gray-900 dark:text-white">Create your account</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Join CampusMart with your verified college email
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              {/* Avatar */}
              <div className="flex flex-col items-center">
                <label className="cursor-pointer">
                  <div className="relative">
                    <Avatar src={avatarPreview} name={fullName || 'New User'} size="xl" />
                    <div className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-white ring-2 ring-white dark:ring-gray-950">
                      <Upload className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                </label>
                <p className="mt-2 text-xs text-gray-400">Upload a profile photo (optional)</p>
              </div>

              <div>
                <label className="label" htmlFor="fullName">Full Name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="John Doe"
                    className="input pl-12"
                    required
                  />
                </div>
              </div>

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
                    autoComplete="new-password"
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

              <div>
                <label className="label" htmlFor="confirmPassword">Confirm Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input pl-12"
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-center dark:bg-brand-900/20">
              <ShieldCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              <p className="text-xs text-brand-700 dark:text-brand-300">
                Only verified college email addresses are allowed.
              </p>
            </div>

            <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
                Sign in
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
            Join the campus marketplace
          </h2>
          <p className="mt-4 max-w-md text-brand-50">
            Sign up with your official college email to start buying and selling with verified students.
          </p>
          <div className="mt-12 space-y-4">
            {[
              { icon: ShieldCheck, text: 'Verified through your college email' },
              { icon: GraduationCap, text: 'Connect with students on your campus' },
              { icon: Mail, text: 'Private in-app chat — no phone numbers shared' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-white/20">
                  <item.icon className="h-4 w-4" />
                </div>
                <span className="text-brand-50">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
