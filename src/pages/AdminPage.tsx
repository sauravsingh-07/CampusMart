import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Building2, Users, Package, Power } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/contexts/ToastContext';
import { Layout } from '@/components/Navbar';
import { Avatar } from '@/components/Avatar';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { formatDate, formatPrice } from '@/lib/utils';
import type { College, Profile, Listing } from '@/lib/types';
import { cn } from '@/lib/utils';

type Tab = 'colleges' | 'users' | 'listings';

export function AdminPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('colleges');
  const [colleges, setColleges] = useState<College[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddCollege, setShowAddCollege] = useState(false);
  const [newCollegeName, setNewCollegeName] = useState('');
  const [newCollegeDomain, setNewCollegeDomain] = useState('');
  const [adding, setAdding] = useState(false);
  const [deleteCollegeId, setDeleteCollegeId] = useState<string | null>(null);
  const [deleteListingId, setDeleteListingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchColleges = useCallback(async () => {
    const { data, error } = await supabase
      .from('colleges')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      showToast('Failed to load colleges.', 'error');
      return;
    }
    setColleges(data || []);
  }, [showToast]);

  const fetchUsers = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, college_id, college_name, avatar_url, created_at, is_admin')
      .order('created_at', { ascending: false });
    if (error) {
      showToast('Failed to load users.', 'error');
      return;
    }
    setUsers((data || []) as Profile[]);
  }, [showToast]);

  const fetchListings = useCallback(async () => {
    const { data, error } = await supabase
      .from('listings')
      .select(
        `
        *,
        seller:seller_id ( id, full_name ),
        images:listing_images ( id, image_url )
      `
      )
      .order('created_at', { ascending: false });
    if (error) {
      showToast('Failed to load listings.', 'error');
      return;
    }
    setListings((data || []) as unknown as Listing[]);
  }, [showToast]);

  useEffect(() => {
    async function loadAll() {
      setLoading(true);
      await Promise.all([fetchColleges(), fetchUsers(), fetchListings()]);
      setLoading(false);
    }
    loadAll();
  }, [fetchColleges, fetchUsers, fetchListings]);

  async function handleAddCollege() {
    if (!newCollegeName.trim() || !newCollegeDomain.trim()) {
      showToast('Please fill in both fields.', 'warning');
      return;
    }

    const domain = newCollegeDomain.trim().toLowerCase().replace(/^@/, '');
    setAdding(true);

    const { error } = await supabase.from('colleges').insert({
      college_name: newCollegeName.trim(),
      email_domain: domain,
      is_active: true,
    });

    if (error) {
      if (error.message.includes('duplicate') || error.code === '23505') {
        showToast('This domain is already registered.', 'error');
      } else {
        showToast('Failed to add college. You need admin privileges.', 'error');
      }
      setAdding(false);
      return;
    }

    showToast('College added successfully!', 'success');
    setNewCollegeName('');
    setNewCollegeDomain('');
    setShowAddCollege(false);
    setAdding(false);
    fetchColleges();
  }

  async function toggleCollegeActive(college: College) {
    const { error } = await supabase
      .from('colleges')
      .update({ is_active: !college.is_active })
      .eq('id', college.id);

    if (error) {
      showToast('Failed to update college status.', 'error');
      return;
    }

    showToast(
      `${college.college_name} ${college.is_active ? 'disabled' : 'enabled'}.`,
      'success'
    );
    fetchColleges();
  }

  async function handleDeleteCollege() {
    if (!deleteCollegeId) return;
    setDeleting(true);

    const { error } = await supabase.from('colleges').delete().eq('id', deleteCollegeId);
    if (error) {
      showToast('Failed to delete college.', 'error');
      setDeleting(false);
      return;
    }

    showToast('College removed.', 'success');
    setDeleteCollegeId(null);
    setDeleting(false);
    fetchColleges();
  }

  async function handleDeleteListing() {
    if (!deleteListingId) return;
    setDeleting(true);

    const listing = listings.find((l) => l.id === deleteListingId);
    if (listing?.images) {
      for (const img of listing.images) {
        const path = img.image_url.split('/listing-images/')[1];
        if (path) {
          await supabase.storage.from('listing-images').remove([path]);
        }
      }
    }

    const { error } = await supabase.from('listings').delete().eq('id', deleteListingId);
    if (error) {
      showToast('Failed to remove listing.', 'error');
      setDeleting(false);
      return;
    }

    showToast('Listing removed.', 'success');
    setListings((prev) => prev.filter((l) => l.id !== deleteListingId));
    setDeleteListingId(null);
    setDeleting(false);
  }

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white">
          Admin Panel
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Manage verified colleges, users, and listings
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-800 dark:bg-gray-900">
        {[
          { key: 'colleges' as Tab, label: 'Colleges', icon: Building2 },
          { key: 'users' as Tab, label: 'Users', icon: Users },
          { key: 'listings' as Tab, label: 'Listings', icon: Package },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors',
              tab === t.key
                ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            )}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Colleges tab */}
          {tab === 'colleges' && (
            <div>
              <div className="mb-4 flex justify-end">
                <button onClick={() => setShowAddCollege(true)} className="btn-primary">
                  <Plus className="h-4 w-4" />
                  Add College
                </button>
              </div>

              {colleges.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="No colleges"
                  description="Add a verified college to allow students to sign up."
                />
              ) : (
                <div className="space-y-3">
                  {colleges.map((college) => (
                    <div
                      key={college.id}
                      className="card flex items-center justify-between p-4"
                    >
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {college.college_name}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          @{college.email_domain}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-1 text-xs font-medium',
                            college.is_active
                              ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                              : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                          )}
                        >
                          {college.is_active ? 'Active' : 'Disabled'}
                        </span>
                        <button
                          onClick={() => toggleCollegeActive(college)}
                          className="btn-ghost p-2"
                          title={college.is_active ? 'Disable' : 'Enable'}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteCollegeId(college.id)}
                          className="btn-ghost p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {showAddCollege && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <div className="absolute inset-0 bg-black/50" onClick={() => setShowAddCollege(false)} />
                  <div className="relative w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl animate-scale-in dark:border-gray-800 dark:bg-gray-900">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Verified College</h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Students with emails from this domain will be able to sign up.
                    </p>
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="label">College Name</label>
                        <input
                          type="text"
                          value={newCollegeName}
                          onChange={(e) => setNewCollegeName(e.target.value)}
                          placeholder="e.g. Vellore Institute of Technology"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">Email Domain</label>
                        <input
                          type="text"
                          value={newCollegeDomain}
                          onChange={(e) => setNewCollegeDomain(e.target.value)}
                          placeholder="e.g. vit.ac.in"
                          className="input"
                        />
                      </div>
                      <div className="flex justify-end gap-3">
                        <button onClick={() => setShowAddCollege(false)} className="btn-secondary">
                          Cancel
                        </button>
                        <button onClick={handleAddCollege} className="btn-primary" disabled={adding}>
                          {adding ? 'Adding...' : 'Add College'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Users tab */}
          {tab === 'users' && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">User</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Email</th>
                      <th className="hidden px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300 sm:table-cell">College</th>
                      <th className="hidden px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300 sm:table-cell">Joined</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar src={u.avatar_url} name={u.full_name} size="sm" />
                            <span className="font-medium text-gray-900 dark:text-white">{u.full_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{u.email}</td>
                        <td className="hidden px-4 py-3 text-gray-500 dark:text-gray-400 sm:table-cell">{u.college_name}</td>
                        <td className="hidden px-4 py-3 text-gray-400 sm:table-cell">{formatDate(u.created_at)}</td>
                        <td className="px-4 py-3">
                          {u.is_admin ? (
                            <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                              Admin
                            </span>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                              Student
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {users.length === 0 && (
                <div className="p-8">
                  <EmptyState icon={Users} title="No users yet" description="Users will appear here once they sign up." />
                </div>
              )}
            </div>
          )}

          {/* Listings tab */}
          {tab === 'listings' && (
            <div className="space-y-3">
              {listings.length === 0 ? (
                <EmptyState icon={Package} title="No listings" description="All marketplace listings will appear here." />
              ) : (
                listings.map((listing) => (
                  <div key={listing.id} className="card flex items-center gap-4 p-4">
                    {listing.images?.[0]?.image_url ? (
                      <img
                        src={listing.images[0].image_url}
                        alt={listing.title}
                        className="h-16 w-16 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-gray-100 dark:bg-gray-800">
                        <Package className="h-6 w-6 text-gray-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-gray-900 dark:text-white">{listing.title}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {formatPrice(listing.price)} · {listing.seller?.full_name} · {listing.status}
                      </p>
                    </div>
                    <button
                      onClick={() => setDeleteListingId(listing.id)}
                      className="btn-ghost shrink-0 p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!deleteCollegeId}
        onClose={() => setDeleteCollegeId(null)}
        onConfirm={handleDeleteCollege}
        title="Remove this college?"
        message="Students from this college will no longer be able to sign up. Existing users will remain."
        confirmLabel="Remove"
        loading={deleting}
      />
      <ConfirmDialog
        open={!!deleteListingId}
        onClose={() => setDeleteListingId(null)}
        onConfirm={handleDeleteListing}
        title="Remove this listing?"
        message="This will permanently delete the listing and its photos."
        confirmLabel="Remove"
        loading={deleting}
      />
    </Layout>
  );
}
