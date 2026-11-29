import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function DetailGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn('grid gap-x-6 gap-y-4 sm:grid-cols-2', className)}>{children}</dl>;
}

export function DetailField({
  label,
  value,
  span = 'half',
  className,
  valueClassName,
  inline = false,
}: {
  label: string;
  value?: ReactNode;
  span?: 'half' | 'full';
  className?: string;
  valueClassName?: string;
  /** Etiqueta y valor en la misma línea, en lugar de apilados. */
  inline?: boolean;
}) {
  const isEmpty =
    value === null ||
    value === undefined ||
    value === '' ||
    (typeof value === 'string' && value.trim() === '');

  if (inline) {
    return (
      <div
        className={cn(
          'flex min-w-0 flex-wrap items-baseline gap-x-1 leading-tight',
          span === 'full' && 'sm:col-span-2',
          className,
        )}
      >
        <dt className="text-xs font-semibold text-muted-foreground">{label}:</dt>
        <dd
          className={cn('min-w-0 text-sm font-medium text-foreground break-words', valueClassName)}
        >
          {isEmpty ? '—' : value}
        </dd>
      </div>
    );
  }

  return (
    <div className={cn('min-w-0 space-y-1', span === 'full' && 'sm:col-span-2', className)}>
      <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className={cn('text-sm font-medium text-foreground break-words', valueClassName)}>
        {isEmpty ? '—' : value}
      </dd>
    </div>
  );
}
