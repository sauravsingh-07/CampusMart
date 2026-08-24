import { SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES, CONDITIONS } from '@/lib/constants';
import { cn } from '@/lib/utils';

export type FilterState = {
  category: string;
  condition: string;
  collegeScope: 'my-college' | 'all';
  minPrice: string;
  maxPrice: string;
};

export const defaultFilters: FilterState = {
  category: '',
  condition: '',
  collegeScope: 'my-college',
  minPrice: '',
  maxPrice: '',
};

type FilterPanelProps = {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  colleges: { id: string; college_name: string }[];
  userCollegeId?: string | null;
  className?: string;
  collapsible?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
};

export function FilterPanel({
  filters,
  onChange,
  colleges,
  userCollegeId,
  className,
  collapsible = false,
  isOpen = true,
  onToggle,
}: FilterPanelProps) {
  const hasActiveFilters =
    filters.category || filters.condition || filters.minPrice || filters.maxPrice;

  function update(partial: Partial<FilterState>) {
    onChange({ ...filters, ...partial });
  }

  function clearFilters() {
    onChange({ ...defaultFilters, collegeScope: filters.collegeScope });
  }

  const content = (
    <div className={cn('space-y-5', className)}>
      {/* College scope */}
      <div>
        <label className="label">Scope</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => update({ collegeScope: 'my-college' })}
            className={cn(
              'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
              filters.collegeScope === 'my-college'
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                : 'border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
            )}
          >
            My College
          </button>
          <button
            onClick={() => update({ collegeScope: 'all' })}
            className={cn(
              'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
              filters.collegeScope === 'all'
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                : 'border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
            )}
          >
            All Colleges
          </button>
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="label">Category</label>
        <select
          value={filters.category}
          onChange={(e) => update({ category: e.target.value })}
          className="input"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Condition */}
      <div>
        <label className="label">Condition</label>
        <select
          value={filters.condition}
          onChange={(e) => update({ condition: e.target.value })}
          className="input"
        >
          <option value="">Any Condition</option>
          {CONDITIONS.map((cond) => (
            <option key={cond} value={cond}>{cond}</option>
          ))}
        </select>
      </div>

      {/* Price range */}
      <div>
        <label className="label">Price Range (₹)</label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={filters.minPrice}
            onChange={(e) => update({ minPrice: e.target.value })}
            placeholder="Min"
            min="0"
            className="input"
          />
          <span className="text-gray-400">—</span>
          <input
            type="number"
            value={filters.maxPrice}
            onChange={(e) => update({ maxPrice: e.target.value })}
            placeholder="Max"
            min="0"
            className="input"
          />
        </div>
      </div>

      {hasActiveFilters && (
        <button
          onClick={clearFilters}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-300 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <X className="h-4 w-4" />
          Clear Filters
        </button>
      )}
    </div>
  );

  if (collapsible) {
    return (
      <div className="card p-4">
        <button
          onClick={onToggle}
          className="flex w-full items-center justify-between"
        >
          <span className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </span>
          {hasActiveFilters && (
            <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
              Active
            </span>
          )}
        </button>
        {isOpen && <div className="mt-4">{content}</div>}
      </div>
    );
  }

  return <div className="card p-5">{content}</div>;
}
