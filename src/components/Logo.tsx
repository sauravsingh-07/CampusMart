import { ShoppingBag, GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({ className, showText = true, size = 'md' }: { className?: string; showText?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className={cn('relative grid place-items-center rounded-xl bg-brand-600 text-white', iconSize)}>
        <ShoppingBag className="h-1/2 w-1/2" strokeWidth={2.5} />
        <GraduationCap className="absolute -bottom-0.5 -right-0.5 h-1/2 w-1/2 rounded-full bg-accent-500 p-0.5 ring-2 ring-white dark:ring-gray-950" strokeWidth={2.5} />
      </div>
      {showText && (
        <span className={cn('font-display font-extrabold tracking-tight text-gray-900 dark:text-white', textSize)}>
          Campus<span className="text-brand-600 dark:text-brand-400">Mart</span>
        </span>
      )}
    </div>
  );
}
