import { cn } from '@/lib/utils';
import { buttonVariants } from './button';

type SkeletonProps = {
  className?: string;
};

export function Skeleton(props: SkeletonProps) {
  return <span aria-hidden className={cn('block animate-pulse rounded-md bg-foreground/7', props.className)} />;
}

const LINE = {
  xs: ['h-4', 'h-2.5'],
  sm: ['h-5', 'h-3'],
  base: ['h-6', 'h-3.5'],
  title: ['h-7.5', 'h-5'],
  'numeral-xl': ['h-5', 'h-4'],
  'numeral-2xl': ['h-6', 'h-5'],
  'numeral-3xl': ['h-7', 'h-6'],
} as const;

type SkeletonLineProps = {
  size?: keyof typeof LINE;
  className?: string;
};

export function SkeletonLine(props: SkeletonLineProps) {
  const [box, bar] = LINE[props.size ?? 'sm'];

  return (
    <span aria-hidden className={cn('flex items-center', box)}>
      <Skeleton className={cn(bar, 'w-24 max-w-full rounded', props.className)} />
    </span>
  );
}

type SkeletonStatsProps = {
  items: { label: string; hint?: string }[];
  className?: string;
};

export function SkeletonStats(props: SkeletonStatsProps) {
  return (
    <div
      aria-hidden
      className={cn(
        'grid grid-cols-2 divide-x divide-y rounded-xl border bg-card shadow-[0_1px_2px_rgb(20_32_29/0.04)] sm:flex sm:divide-y-0',
        props.className,
      )}>
      {props.items.map((item) => (
        <div key={item.label} className="flex flex-col gap-0.5 px-4 py-2.5">
          <span className="text-xs text-muted-foreground">{item.label}</span>
          <span className="flex items-baseline gap-1.5">
            <SkeletonLine size="numeral-xl" className="w-8" />
            {item.hint ? (
              <span className="text-xs text-muted-foreground">{item.hint}</span>
            ) : (
              <SkeletonLine size="xs" className="w-12" />
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

type SkeletonCardProps = {
  rows?: number;
  className?: string;
};

export function SkeletonCard(props: SkeletonCardProps) {
  return (
    <div
      aria-busy
      className={cn(
        'flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-[0_1px_2px_rgb(20_32_29/0.04)]',
        props.className,
      )}>
      <Skeleton className="h-4 w-32" />
      {Array.from({ length: props.rows ?? 3 }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholder rows; the position is their identity.
        <Skeleton key={index} className="h-10" />
      ))}
    </div>
  );
}

export function placeholders(count: number) {
  return Array.from({ length: count }, (_, index) => `placeholder-${index}`);
}

type SkeletonPageProps = {
  label: string;
  route?: boolean;
  className?: string;
  children: React.ReactNode;
};

export function SkeletonPage(props: SkeletonPageProps) {
  return (
    <div
      role="status"
      aria-busy
      aria-label={props.label}
      data-route-loading={props.route || undefined}
      className={cn('flex flex-col gap-6', props.className)}>
      {props.children}
    </div>
  );
}

const BUTTON = {
  xs: 'h-7 pointer-coarse:h-9',
  sm: 'h-8 pointer-coarse:h-9',
  default: 'h-9 pointer-coarse:h-10',
  lg: 'h-11',
} as const;

type SkeletonButtonProps = {
  size?: keyof typeof BUTTON;
  className?: string;
};

export function SkeletonButton(props: SkeletonButtonProps) {
  return <Skeleton className={cn('shrink-0 rounded-lg', BUTTON[props.size ?? 'default'], props.className)} />;
}

type SkeletonActionProps = {
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm';
  icon?: React.ReactNode;
  children: React.ReactNode;
};

export function SkeletonAction(props: SkeletonActionProps) {
  return (
    <span
      aria-hidden
      className={cn(buttonVariants({ variant: props.variant, size: props.size }), 'pointer-events-none opacity-60')}>
      {props.icon}
      {props.children}
    </span>
  );
}
