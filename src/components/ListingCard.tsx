import { Link } from 'react-router-dom';
import { MapPin, Tag } from 'lucide-react';
import type { Listing } from '@/lib/types';
import { formatPrice, formatRelativeTime, cn } from '@/lib/utils';
import { Avatar } from './Avatar';

const conditionStyles: Record<string, string> = {
  New: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
  'Like New': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  Good: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
  Used: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  'Heavily Used': 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

export function ListingCard({ listing }: { listing: Listing }) {
  const primaryImage = listing.images?.[0]?.image_url;
  const isSold = listing.status === 'sold';

  return (
    <Link
      to={`/listings/${listing.id}`}
      className="group card overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
    >
      <div className="relative aspect-square overflow-hidden bg-gray-100 dark:bg-gray-800">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-gray-300 dark:text-gray-600">
            <Tag className="h-10 w-10" />
          </div>
        )}
        {isSold && (
          <div className="absolute inset-0 grid place-items-center bg-black/50">
            <span className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-bold uppercase tracking-wide text-white">
              Sold
            </span>
          </div>
        )}
        <div className="absolute left-2 top-2">
          <span className={cn(
            'rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide backdrop-blur-sm',
            conditionStyles[listing.condition] || 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
          )}>
            {listing.condition}
          </span>
        </div>
      </div>

      <div className="p-3 sm:p-4">
        <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white sm:text-base">
          {listing.title}
        </h3>
        <p className="mt-1 text-lg font-bold text-brand-600 dark:text-brand-400">
          {formatPrice(listing.price)}
        </p>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
          <span className="truncate">{listing.category}</span>
          <span>·</span>
          <span className="truncate">{formatRelativeTime(listing.created_at)}</span>
        </div>
        {listing.seller && (
          <div className="mt-2.5 flex items-center gap-2 border-t border-gray-100 pt-2.5 dark:border-gray-800">
            <Avatar src={listing.seller.avatar_url} name={listing.seller.full_name} size="xs" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-gray-700 dark:text-gray-300">
                {listing.seller.full_name}
              </p>
              <p className="flex items-center gap-0.5 truncate text-[10px] text-gray-400 dark:text-gray-500">
                <MapPin className="h-2.5 w-2.5" />
                {listing.seller.college_name || listing.location || 'Unknown'}
              </p>
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

export function ListingGrid({ listings }: { listings: Listing[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}
