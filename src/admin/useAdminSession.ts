import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export function useAdminSession() {
  const [session, setSession] = useState<import('@supabase/supabase-js').Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      // async work inside must not await directly (deadlock risk)
      (async () => {
        setSession(newSession);
      })();
    });
    return () => subscription.unsubscribe();
  }, []);

  return { session, loading, signOut: () => supabase.auth.signOut() };
}
