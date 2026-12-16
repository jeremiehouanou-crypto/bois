import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface EmptyStateProps {
  title: string;
  text: string;
  actionLabel?: string;
  actionTo?: string;
  icon?: ReactNode;
}

export function EmptyState({ title, text, actionLabel, actionTo, icon }: EmptyStateProps) {
  return (
    <div className="text-center py-16 px-6 bg-beige-100 rounded-lg border border-beige-200">
      <div className="flex justify-center text-beige-400 mb-4">{icon}</div>
      <h3 className="font-display text-2xl text-ink">{title}</h3>
      <p className="mt-2 text-inkSoft max-w-md mx-auto">{text}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-block mt-6 bg-forest-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-forest-600 transition-colors"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
