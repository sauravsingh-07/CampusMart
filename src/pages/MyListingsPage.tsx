import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, PackageCheck, PlusCircle, Pencil, Trash2, Eye } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Layout } from '@/components/Navbar';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ListingGridSkeleton } from '@/components/Skeleton';
import { formatPrice, formatRelativeTime, cn } from '@/lib/utils';
import type { Listing } from '@/lib/types';

type Tab = 'active' | 'sold';

export function MyListingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('active');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchListings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('listings')
      .select(
        `
        *,
        images:listing_images ( id, image_url, display_order )
      `
      )
      .eq('seller_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      showToast('Failed to load your listings.', 'error');
      setLoading(false);
      return;
    }

    const results = (data || []) as unknown as Listing[];
    results.forEach((l) => {
      l.images = l.images?.sort((a, b) => a.display_order - b.display_order) || [];
    });
    setListings(results);
    setLoading(false);
  }, [user, showToast]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);

    const listing = listings.find((l) => l.id === deleteId);
    if (listing?.images) {
      for (const img of listing.images) {
        const path = img.image_url.split('/listing-images/')[1];
        if (path) {
          await supabase.storage.from('listing-images').remove([path]);
        }
      }
    }

    const { error } = await supabase.from('listings').delete().eq('id', deleteId);
    if (error) {
      showToast('Failed to delete listing.', 'error');
      setDeleting(false);
      return;
    }

    showToast('Listing deleted successfully.', 'success');
    setListings((prev) => prev.filter((l) => l.id !== deleteId));
    setDeleteId(null);
    setDeleting(false);
  }

  async function handleMarkSold(id: string) {
    const { error } = await supabase.from('listings').update({ status: 'sold' }).eq('id', id);
    if (error) {
      showToast('Failed to update listing.', 'error');
      return;
    }
    showToast('Listing marked as sold!', 'success');
    setListings((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: 'sold' } : l))
    );
  }

  async function handleMarkActive(id: string) {
    const { error } = await supabase.from('listings').update({ status: 'active' }).eq('id', id);
    if (error) {
      showToast('Failed to update listing.', 'error');
      return;
    }
    showToast('Listing reactivated!', 'success');
    setListings((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: 'active' } : l))
    );
  }

  const filtered = listings.filter((l) =>
    tab === 'active' ? l.status === 'active' : l.status === 'sold'
  );

  return (
    <Layout>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white">
            My Listings
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your active and sold items
          </p>
        </div>
        <button onClick={() => navigate('/sell')} className="btn-primary shrink-0">
          <PlusCircle className="h-5 w-5" />
          Sell New Item
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-800 dark:bg-gray-900">
        <button
          onClick={() => setTab('active')}
          className={cn(
            'flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors',
            tab === 'active'
              ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          )}
        >
          <Package className="h-4 w-4" />
          Active ({listings.filter((l) => l.status === 'active').length})
        </button>
        <button
          onClick={() => setTab('sold')}
          className={cn(
            'flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors',
            tab === 'sold'
              ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          )}
        >
          <PackageCheck className="h-4 w-4" />
          Sold ({listings.filter((l) => l.status === 'sold').length})
        </button>
      </div>

      {loading ? (
        <ListingGridSkeleton count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={tab === 'active' ? 'No active listings' : 'No sold listings'}
          description={
            tab === 'active'
              ? 'You have no items currently for sale. Start selling to see them here!'
              : 'Items you mark as sold will appear here.'
          }
          action={
            tab === 'active' ? (
              <button onClick={() => navigate('/sell')} className="btn-primary">
                <PlusCircle className="h-5 w-5" />
                Sell an Item
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((listing) => (
            <div key={listing.id} className="card overflow-hidden">
              <div className="relative aspect-square bg-gray-100 dark:bg-gray-800">
                {listing.images?.[0]?.image_url ? (
                  <img
                    src={listing.images[0].image_url}
                    alt={listing.title}
                    className={cn(
                      'h-full w-full object-cover',
                      listing.status === 'sold' && 'opacity-60'
                    )}
                  />
                ) : (
                  <div className="grid h-full place-items-center text-gray-300">
                    <Package className="h-10 w-10" />
                  </div>
                )}
                {listing.status === 'sold' && (
                  <div className="absolute inset-0 grid place-items-center">
                    <span className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-bold uppercase tracking-wide text-white">
                      Sold
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4">
                <h3 className="truncate font-semibold text-gray-900 dark:text-white">{listing.title}</h3>
                <p className="mt-1 text-lg font-bold text-brand-600 dark:text-brand-400">
                  {formatPrice(listing.price)}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Posted {formatRelativeTime(listing.created_at)}
                </p>

                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => navigate(`/listings/${listing.id}`)}
                    className="btn-ghost flex-1 px-2 py-2 text-xs"
                  >
                    <Eye className="h-4 w-4" />
                    View
                  </button>
                  <button
                    onClick={() => navigate(`/edit-listing/${listing.id}`)}
                    className="btn-ghost px-2 py-2 text-xs"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {listing.status === 'active' ? (
                    <button
                      onClick={() => handleMarkSold(listing.id)}
                      className="btn-ghost px-2 py-2 text-xs"
                      title="Mark as sold"
                    >
                      <PackageCheck className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleMarkActive(listing.id)}
                      className="btn-ghost px-2 py-2 text-xs"
                      title="Reactivate"
                    >
                      <Package className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteId(listing.id)}
                    className="btn-ghost px-2 py-2 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete this listing?"
        message="This action cannot be undone. The listing and all its photos will be permanently removed."
        confirmLabel="Yes, delete it"
        loading={deleting}
      />
    </Layout>
  );
}
