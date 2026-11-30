import type { RemixiconComponentType } from '@remixicon/react';
import { Badge } from '../ui/badge';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';

export interface SectionCardItem {
  label: string;
  value: string | number;
  description?: string;
  trend?: string;
  trendVariant?: 'default' | 'secondary' | 'outline';
  icon?: RemixiconComponentType;
}

export function SectionCards({ items }: { items: SectionCardItem[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {items.map((item) => (
        <Card
          key={item.label}
          className="@container/card relative h-full overflow-hidden border-border/70 bg-gradient-to-br from-card via-card to-primary/[0.06] shadow-sm"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-0 size-28 rounded-full bg-primary/10 blur-2xl"
          />
          <CardHeader className="relative space-y-2">
            <div className="flex items-start justify-between gap-2">
              <CardDescription>{item.label}</CardDescription>
              {item.icon && (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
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
        </Card>
      ))}
    </div>
  );
}
