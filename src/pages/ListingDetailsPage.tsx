import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Tag,
  IndianRupee,
  Calendar,
  Pencil,
  Trash2,
  MessageSquare,
  ArrowLeft,
  PackageCheck,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Layout } from '@/components/Navbar';
import { ImageGallery } from '@/components/ImageGallery';
import { Avatar } from '@/components/Avatar';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { formatPrice, formatDate, formatRelativeTime, cn } from '@/lib/utils';
import type { Listing } from '@/lib/types';

const conditionStyles: Record<string, string> = {
  New: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
  'Like New': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  Good: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  Used: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  'Heavily Used': 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

export function ListingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [startingChat, setStartingChat] = useState(false);

  const fetchListing = useCallback(async () => {
    if (!id) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('listings')
      .select(
        `
        *,
        seller:seller_id ( id, full_name, avatar_url, college_name, created_at ),
        images:listing_images ( id, image_url, display_order )
      `
      )
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      setListing(null);
      setLoading(false);
      return;
    }

    const listingData = data as unknown as Listing;
    listingData.images = listingData.images?.sort(
      (a, b) => a.display_order - b.display_order
    ) || [];
    setListing(listingData);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchListing();
  }, [fetchListing]);

  async function handleDelete() {
    if (!listing) return;
    setDeleting(true);

    // Delete images from storage
    if (listing.images) {
      for (const img of listing.images) {
        const path = img.image_url.split('/listing-images/')[1];
        if (path) {
          await supabase.storage.from('listing-images').remove([path]);
        }
      }
    }

    // Delete listing (cascades to listing_images)
    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', listing.id);

    if (error) {
      showToast('Failed to delete listing. Please try again.', 'error');
      setDeleting(false);
      return;
    }

    showToast('Listing deleted successfully.', 'success');
    navigate('/my-listings', { replace: true });
  }

  async function handleMarkSold() {
    if (!listing) return;
    const { error } = await supabase
      .from('listings')
      .update({ status: 'sold' })
      .eq('id', listing.id);

    if (error) {
      showToast('Failed to update listing status.', 'error');
      return;
    }

    showToast('Listing marked as sold!', 'success');
    setListing({ ...listing, status: 'sold' });
  }

  async function handleChatWithSeller() {
    if (!listing || !user) return;
    setStartingChat(true);

    // Check if conversation already exists
    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('buyer_id', user.id)
      .eq('seller_id', listing.seller_id)
      .eq('listing_id', listing.id)
      .maybeSingle();

    if (existing) {
      navigate(`/messages?id=${existing.id}`);
      setStartingChat(false);
      return;
    }

    // Create new conversation
    const { data: newConvo, error } = await supabase
      .from('conversations')
      .insert({
        buyer_id: user.id,
        seller_id: listing.seller_id,
        listing_id: listing.id,
      })
      .select()
      .single();

    if (error) {
      showToast('Failed to start conversation. Please try again.', 'error');
      setStartingChat(false);
      return;
    }

    navigate(`/messages?id=${newConvo.id}`);
    setStartingChat(false);
  }

  const isOwner = listing?.seller_id === user?.id;

  if (loading) {
    return (
      <Layout>
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="aspect-square skeleton rounded-2xl" />
          <div className="space-y-4">
            <div className="skeleton h-8 w-3/4 rounded-lg" />
            <div className="skeleton h-6 w-1/2 rounded-lg" />
            <div className="skeleton h-32 w-full rounded-lg" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!listing) {
    return (
      <Layout>
        <EmptyState
          title="Listing not found"
          description="This listing may have been deleted or is no longer available."
          action={
            <Link to="/browse" className="btn-primary">
              Browse Listings
            </Link>
          }
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <Link
        to="/browse"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to browse
      </Link>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Images */}
        <div>
          <ImageGallery
            images={listing.images || []}
            alt={listing.title}
            className={cn(listing.status === 'sold' && 'opacity-90')}
          />
        </div>

        {/* Details */}
        <div>
          {listing.status === 'sold' && (
            <div className="mb-4 inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 dark:bg-red-900/20 dark:text-red-400">
              <PackageCheck className="h-4 w-4" />
              This item has been sold
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className={cn(
              'rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
              conditionStyles[listing.condition] || 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
            )}>
              {listing.condition}
            </span>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
              {listing.category}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold text-gray-900 dark:text-white text-balance">
            {listing.title}
          </h1>

          <p className="mt-3 text-4xl font-bold text-brand-600 dark:text-brand-400">
            {formatPrice(listing.price)}
          </p>

          {/* Seller */}
          {listing.seller && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/50">
              <Avatar
                src={listing.seller.avatar_url}
                name={listing.seller.full_name}
                size="lg"
              />
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {listing.seller.full_name}
                </p>
                <p className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {listing.seller.college_name || listing.location || 'Unknown'}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  Member since {formatDate(listing.seller.created_at || listing.created_at)}
                </p>
              </div>
            </div>
          )}

          {/* Meta info */}
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              Posted {formatRelativeTime(listing.created_at)}
            </div>
            {listing.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {listing.location}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="mt-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {listing.description}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-wrap gap-3">
            {isOwner ? (
              <>
                <Link to={`/edit-listing/${listing.id}`} className="btn-secondary">
                  <Pencil className="h-4 w-4" />
                  Edit Listing
                </Link>
                {listing.status === 'active' && (
                  <button onClick={handleMarkSold} className="btn-outline">
                    <PackageCheck className="h-4 w-4" />
                    Mark as Sold
                  </button>
                )}
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="btn-danger"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Listing
                </button>
              </>
            ) : (
              listing.status === 'active' && (
                <button
                  onClick={handleChatWithSeller}
                  disabled={startingChat}
                  className="btn-primary"
                >
                  <MessageSquare className="h-5 w-5" />
                  {startingChat ? 'Starting chat...' : 'Chat with Seller'}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete this listing?"
        message="This action cannot be undone. The listing and all its photos will be permanently removed."
        confirmLabel="Yes, delete it"
        loading={deleting}
      />
    </Layout>
  );
}
