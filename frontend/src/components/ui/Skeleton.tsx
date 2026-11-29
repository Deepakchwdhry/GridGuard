import React from 'react';

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton ${className}`} />
);

export const DashboardSkeleton: React.FC<{ label?: string }> = ({ label = 'Loading your energy data...' }) => (
  <div className="p-6 space-y-6 max-w-7xl mx-auto" aria-busy="true" aria-label={label}>
    <div className="space-y-2">
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-4 w-48" />
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-32" />)}
    </div>
    <div className="grid lg:grid-cols-3 gap-6">
      <Skeleton className="lg:col-span-2 h-72" />
      <Skeleton className="h-72" />
    </div>
    <Skeleton className="h-40" />
  </div>
);
