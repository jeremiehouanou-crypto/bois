import { Navigate, useLocation } from 'react-router-dom';

/** Preserves ?token=... when bouncing /bestellung/rabatt to /newsletter or /rabattcode flows. */
export function NewsletterConfirmRedirect() {
  const location = useLocation();
  return <Navigate to={`/newsletter${location.search}`} replace />;
}
