import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Package, Calendar, Upload, Save, Mail, GraduationCap } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Layout } from '@/components/Navbar';
import { Avatar } from '@/components/Avatar';
import { compressImage, validateImageFile, formatDate, maskEmail } from '@/lib/utils';
import { AVATAR_BUCKET } from '@/lib/constants';
import type { Listing } from '@/lib/types';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [listingCount, setListingCount] = useState(0);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setAvatarPreview(profile.avatar_url);
    }
  }, [profile]);

  const fetchListingCount = useCallback(async () => {
    if (!user) return;
    const { count } = await supabase
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('seller_id', user.id)
      .eq('status', 'active');
    setListingCount(count || 0);
  }, [user]);

  useEffect(() => {
    fetchListingCount();
  }, [fetchListingCount]);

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

  async function handleSave() {
    if (!user || !profile) return;
    if (!fullName.trim()) {
      showToast('Name cannot be empty.', 'warning');
      return;
    }

    setSaving(true);
    let avatarUrl = profile.avatar_url;

    if (avatarFile) {
      try {
        const compressed = await compressImage(avatarFile, 400, 0.8);
        const fileExt = compressed.name.split('.').pop();
        const fileName = `${user.id}.${fileExt}`;
        await supabase.storage.from(AVATAR_BUCKET).upload(fileName, compressed, { upsert: true });
        const { data: urlData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(fileName);
        avatarUrl = urlData.publicUrl;
      } catch {
        showToast('Failed to upload photo. Profile name was still updated.', 'warning');
      }
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        avatar_url: avatarUrl,
      })
      .eq('id', user.id);

    if (error) {
      showToast('Failed to update profile.', 'error');
      setSaving(false);
      return;
    }

    await refreshProfile();
    showToast('Profile updated successfully!', 'success');
    setAvatarFile(null);
    setSaving(false);
  }

  if (!profile) {
    return (
      <Layout>
        <div className="skeleton h-64 w-full rounded-2xl" />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 font-display text-2xl font-extrabold text-gray-900 dark:text-white">
          Profile
        </h1>

        {/* Profile card */}
        <div className="card mb-6 p-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <Avatar src={avatarPreview} name={profile.full_name} size="xl" />
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {profile.full_name}
              </h2>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400 sm:justify-start">
                  <Mail className="h-4 w-4" />
                  {maskEmail(profile.email)}
                </div>
                <div className="flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400 sm:justify-start">
                  <GraduationCap className="h-4 w-4" />
                  {profile.college_name}
                </div>
                <div className="flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400 sm:justify-start">
                  <Calendar className="h-4 w-4" />
                  Joined {formatDate(profile.created_at)}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3 border-t border-gray-100 pt-6 dark:border-gray-800">
            <Link to="/my-listings" className="flex flex-col items-center gap-1">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-400">
                <Package className="h-5 w-5" />
              </div>
              <span className="text-sm font-semibold text-gray-900 dark:text-white">{listingCount}</span>
              <span className="text-xs text-gray-400">Active Listings</span>
            </Link>
          </div>
        </div>

        {/* Edit section */}
        <div className="card p-6">
          <h2 className="mb-1 text-lg font-bold text-gray-900 dark:text-white">Edit Profile</h2>
          <p className="mb-5 text-sm text-gray-500 dark:text-gray-400">
            Update your name and profile photo. Your college email cannot be changed.
          </p>

          <div className="space-y-5">
            <div className="flex flex-col items-center">
              <label className="cursor-pointer">
                <div className="relative">
                  <Avatar src={avatarPreview} name={fullName} size="xl" />
                  <div className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-white ring-2 ring-white dark:ring-gray-900">
                    <Upload className="h-3.5 w-3.5" />
                  </div>
                </div>
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            </div>

            <div>
              <label className="label" htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input"
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="label">College Email</label>
              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <Mail className="h-4 w-4" />
                {maskEmail(profile.email)}
              </div>
              <p className="mt-1 text-xs text-gray-400">
                Your verified college email cannot be changed without re-verification.
              </p>
            </div>

            <div>
              <label className="label">College</label>
              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <GraduationCap className="h-4 w-4" />
                {profile.college_name}
              </div>
            </div>

            <button onClick={handleSave} className="btn-primary w-full" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
