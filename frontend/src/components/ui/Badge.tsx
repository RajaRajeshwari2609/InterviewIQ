import React from 'react';

type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'error';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-canvas text-ink-secondary border-border-subtle',
  accent: 'bg-accent-soft text-accent-primary border-accent-primary/20',
  success: 'bg-emerald-50 text-status-success border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800',
  warning: 'bg-amber-50 text-status-warning border-amber-200 dark:bg-amber-950/40 dark:border-amber-800',
  error: 'bg-red-50 text-status-error border-red-200 dark:bg-red-950/40 dark:border-red-800',
};

export const Badge: React.FC<BadgeProps> = ({ tone = 'neutral', children, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
