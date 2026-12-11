import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Bloque de un panel desplegable. El título es el único nivel con peso propio:
 * lleva la línea divisoria debajo para que cada grupo se lea como una sección y
 * no como una etiqueta más entre los campos.
 */
export function DetailSection({
  title,
  actions,
  children,
  className,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-2">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-foreground">
          <span aria-hidden className="h-3.5 w-1 rounded-full bg-primary" />
          {title}
        </h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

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
          {isEmpty ? <span className="text-muted-foreground/60">—</span> : value}
        </dd>
      </div>
    );
  }

  return (
    <div className={cn('min-w-0 space-y-1', span === 'full' && 'sm:col-span-2', className)}>
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className={cn('text-sm font-medium text-foreground break-words', valueClassName)}>
        {isEmpty ? <span className="text-muted-foreground/60">—</span> : value}
      </dd>
    </div>
  );
}
