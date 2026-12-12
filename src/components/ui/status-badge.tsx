import type { HTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  background?: ReactNode;
  leftIcon?: LucideIcon;
  iconClassName?: string;
  rightIcon?: LucideIcon;
  leftLabel: string;
  rightLabel?: string;
  status?: 'default' | 'success' | 'error';
}

export function StatusBadge({
  className,
  background,
  leftIcon: LeftIcon,
  iconClassName,
  rightIcon: RightIcon,
  leftLabel,
  rightLabel,
  status = 'default',
  ...props
}: StatusBadgeProps) {
  return (
    <span className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-2 py-1 text-[10px] sm:px-2.5 sm:text-[11px]', !!background && 'relative isolate overflow-hidden', className)} {...props}>
      {background && <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-25">{background}</span>}
      <span className="inline-flex items-center gap-1.5 font-medium text-white">
        {LeftIcon && <LeftIcon aria-hidden="true" className={cn('size-3 shrink-0', status === 'success' && 'text-emerald-200', status === 'error' && 'text-red-400', iconClassName)} />}
        {leftLabel}
      </span>
      {rightLabel && <>
      <span aria-hidden="true" className="h-3 w-px shrink-0 bg-white/20" />
      <span className="inline-flex items-center gap-1.5 text-zinc-300">
        {RightIcon && <RightIcon aria-hidden="true" className="size-3 shrink-0" />}
        {rightLabel}
      </span>
      </>}
    </span>
  );
}
