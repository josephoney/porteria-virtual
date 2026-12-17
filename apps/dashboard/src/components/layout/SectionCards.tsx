import type { RemixiconComponentType } from '@remixicon/react';
import { Link } from 'react-router-dom';
import { Badge } from '../ui/badge';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';

export interface SectionCardItem {
  label: string;
  value: string | number;
  description?: string;
  trend?: string;
  trendVariant?: 'default' | 'secondary' | 'outline';
  icon?: RemixiconComponentType;
  /** Ruta de navegación; si se indica, la tarjeta es un enlace visible. */
  href?: string;
}

const baseCardClass =
  '@container/card relative h-full overflow-hidden border-border/60 bg-gradient-to-br from-white via-card to-primary/20 shadow-sm';

const clickableCardClass =
  'block cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function CardBody({ item }: { item: SectionCardItem }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 right-0 size-28 rounded-full bg-primary/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="summary-card-contours pointer-events-none absolute inset-0"
      />
      <CardHeader className="relative space-y-2">
        <div className="flex items-start justify-between gap-2">
          <CardDescription className="text-base font-semibold tracking-tight text-foreground">
            {item.label}
          </CardDescription>
          {item.icon && (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <item.icon className="size-4" />
            </span>
          )}
        </div>
        <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
          {item.value}
        </CardTitle>
      </CardHeader>
      {(item.description || item.trend) && (
        <CardFooter className="relative flex-col items-start gap-1.5 text-xs">
          {item.trend && <Badge variant={item.trendVariant ?? 'outline'}>{item.trend}</Badge>}
          {item.description && <p className="text-muted-foreground">{item.description}</p>}
        </CardFooter>
      )}
    </>
  );
}

export function SectionCards({ items }: { items: SectionCardItem[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {items.map((item) =>
        item.href ? (
          <Link
            key={item.label}
            to={item.href}
            aria-label={`Ver ${item.label.toLowerCase()}`}
            className={clickableCardClass}
          >
            <Card className={baseCardClass}>
              <CardBody item={item} />
            </Card>
          </Link>
        ) : (
          <Card key={item.label} className={baseCardClass}>
            <CardBody item={item} />
          </Card>
        ),
      )}
    </div>
  );
}
