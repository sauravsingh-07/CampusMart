import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal, PackageOpen, PlusCircle, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Layout } from '@/components/Navbar';
import { ListingGrid } from '@/components/ListingCard';
import { SearchBar } from '@/components/SearchBar';
import { FilterPanel, defaultFilters, type FilterState } from '@/components/FilterPanel';
import { ListingGridSkeleton } from '@/components/Skeleton';
import { EmptyState } from '@/components/EmptyState';
import { SORT_OPTIONS } from '@/lib/constants';
import type { Listing, College } from '@/lib/types';
import { cn } from '@/lib/utils';

export function BrowsePage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>({
    ...defaultFilters,
    collegeScope: 'my-college',
  });
  const [sort, setSort] = useState<string>('newest');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    supabase
      .from('colleges')
      .select('*')
      .eq('is_active', true)
      .order('college_name')
      .then(({ data }) => {
        if (data) setColleges(data as College[]);
      });
  }, []);

  const fetchListings = useCallback(async () => {
    setLoading(true);

    let query = supabase
      .from('listings')
      .select(
        `
        *,
        seller:seller_id ( id, full_name, avatar_url, college_name ),
        images:listing_images ( id, image_url, display_order )
      `
      )
      .eq('status', 'active');

    // College scope filter
    if (filters.collegeScope === 'my-college' && profile?.college_id) {
      query = query.eq('seller_id', profile.id);
      // We need to filter by college — use a different approach
      // Since seller is a profile with college_id, we filter via the join
    }

    // Category filter
    if (filters.category) {
      query = query.eq('category', filters.category);
    }

    // Condition filter
    if (filters.condition) {
      query = query.eq('condition', filters.condition);
    }

    // Price filters
    if (filters.minPrice) {
      query = query.gte('price', parseFloat(filters.minPrice));
    }
    if (filters.maxPrice) {
      query = query.lte('price', parseFloat(filters.maxPrice));
    }

    // Sort
    if (sort === 'price_asc') {
      query = query.order('price', { ascending: true });
    } else if (sort === 'price_desc') {
      query = query.order('price', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;

    if (error) {
      showToast('Failed to load listings. Please try again.', 'error');
      setLoading(false);
      return;
    }

    let results = (data || []) as unknown as Listing[];

    // Filter by college scope (client-side since we can't easily filter by joined college_id in Supabase)
    if (filters.collegeScope === 'my-college' && profile?.college_name) {
      results = results.filter(
        (l) => l.seller?.college_name === profile.college_name
      );
    }

    // Search filter (client-side for text search across title, description, category)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      results = results.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q)
      );
    }

    // Sort images by display_order
    results = results.map((l) => ({
      ...l,
      images: l.images?.sort((a, b) => a.display_order - b.display_order) || [],
    }));

    setListings(results);
    setLoading(false);
  }, [filters, sort, search, profile, showToast]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const hasActiveFilters = useMemo(
    () =>
      Boolean(filters.category || filters.condition || filters.minPrice || filters.maxPrice || search),
    [filters, search]
  );

  return (
    <Layout>
      <div className="mb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white">
              Marketplace
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {filters.collegeScope === 'my-college'
                ? `Showing items from ${profile?.college_name || 'your college'}`
                : 'Showing items from all verified colleges'}
            </p>
          </div>
          <button onClick={() => navigate('/sell')} className="btn-primary shrink-0">
            <PlusCircle className="h-5 w-5" />
            Sell an Item
          </button>
        </div>
      </div>

      {/* Search + Sort */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search books, calculator, cycle, laptop, furniture..."
          className="flex-1"
        />
        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="input w-auto whitespace-nowrap"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowFilters((prev) => !prev)}
            className={cn(
              'btn-outline shrink-0 lg:hidden',
              showFilters && 'border-brand-500 text-brand-600'
            )}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters - desktop */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <FilterPanel
            filters={filters}
            onChange={setFilters}
            colleges={colleges}
            userCollegeId={profile?.college_id}
          />
        </aside>

        {/* Mobile filters */}
        {showFilters && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setShowFilters(false)} />
            <div className="absolute right-0 top-0 h-full w-80 max-w-full overflow-y-auto bg-white p-4 dark:bg-gray-950 animate-slide-in-right">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Filters</h2>
                <button onClick={() => setShowFilters(false)} className="text-gray-400">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <FilterPanel
                filters={filters}
                onChange={setFilters}
                colleges={colleges}
                userCollegeId={profile?.college_id}
              />
            </div>
          </div>
        )}

        {/* Listings grid */}
        <div className="flex-1">
          {loading ? (
            <ListingGridSkeleton />
          ) : listings.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title={hasActiveFilters ? 'No matching listings found' : 'No listings yet'}
              description={
                hasActiveFilters
                  ? 'Try adjusting your filters or search query.'
                  : 'Be the first to list an item on your campus marketplace!'
              }
              action={
                <button onClick={() => navigate('/sell')} className="btn-primary">
                  <PlusCircle className="h-5 w-5" />
                  Sell an Item
                </button>
              }
            />
          ) : (
            <>
              <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
                {listings.length} {listings.length === 1 ? 'listing' : 'listings'} found
              </p>
              <ListingGrid listings={listings} />
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
