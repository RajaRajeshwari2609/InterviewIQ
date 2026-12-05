import React from 'react';
import { Card } from './Card';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => {
  return (
    <Card className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="h-12 w-12 rounded-xl bg-accent-soft text-accent-primary flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-ink-primary">{title}</h3>
      <p className="mt-1.5 text-sm text-ink-secondary max-w-md">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
};

export const SkeletonLine: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse rounded-md bg-border-subtle/70 ${className}`} />
);
