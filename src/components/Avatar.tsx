import { cn, getInitials } from '@/lib/utils';

type AvatarProps = {
  src?: string | null;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
};

const sizeClasses = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('rounded-full object-cover ring-2 ring-gray-200 dark:ring-gray-700', sizeClasses[size], className)}
      />
    );
  }
  return (
    <div
      className={cn(
        'grid place-items-center rounded-full bg-brand-100 font-semibold text-brand-700 ring-2 ring-brand-200 dark:bg-brand-900 dark:text-brand-200 dark:ring-brand-800',
        sizeClasses[size],
        className
      )}
    >
      {getInitials(name) || '?'}
    </div>
  );
}
