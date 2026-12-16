import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAdminSession } from '@/admin/useAdminSession';
import { Flame, Loader2, ShieldCheck, AlertCircle, KeyRound } from 'lucide-react';

/**
 * Admin gate. While admin_users is empty, the first administrator can
 * self-register (sign-up + setup_first_admin). Afterwards only sign-in is offered.
 */
export function AdminLogin() {
  const { session, loading } = useAdminSession();
  const [mode, setMode] = useState<'checking' | 'signup' | 'signin'>('checking');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [recoverPw, setRecoverPw] = useState('');
  const [recoverPw2, setRecoverPw2] = useState('');

  async function bootstrapMode() {
    try {
      const { data, error: rpcError } = await supabase.rpc('is_admin_setup');
      if (rpcError) throw rpcError;
      setMode(data === false ? 'signup' : 'signin');
    } catch {
      setMode('signin');
    }
  }

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        (async () => {
          setMode('signin');
          setRecovering(true);
        })();
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  if (!loading && session && !recovering) return <Navigate to="/admin" replace />;

  if (loading || mode === 'checking') {
    if (loading === false && mode === 'checking') bootstrapMode();
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <Loader2 className="w-8 h-8 text-forest-700 animate-spin" />
      </div>
    );
  }

  const isSignup = mode === 'signup';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (isSignup) {
      if (password.length < 8) {
        setError('Le mot de passe doit comporter au moins 8 caractères.');
        return;
      }
      if (password !== password2) {
        setError('Les mots de passe ne correspondent pas.');
        return;
      }
    }

    setBusy(true);
    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) throw signUpError;
        if (!data.session) {
          // Email confirmation would be required; project has it disabled, but handle gracefully.
          const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
          if (signInError) throw signInError;
        }
        const { error: setupError } = await supabase.rpc('setup_first_admin');
        if (setupError) throw setupError;
        window.location.href = '/admin';
        return;
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      window.location.href = '/admin';
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const messages: Record<string, string> = {
        'Invalid login credentials': 'E-mail ou mot de passe incorrect.',
        'User already registered': 'Un compte existe déjà pour cette adresse e-mail. Veuillez vous connecter.',
        'Email not confirmed': 'Veuillez d’abord confirmer votre adresse e-mail.',
      };
      setError(messages[msg] ?? 'Échec de la connexion. Veuillez réessayer.');
      setBusy(false);
    }
  }

  async function setRecoverPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (recoverPw.length < 8) {
      setError('Le mot de passe doit comporter au moins 8 caractères.');
      return;
    }
    if (recoverPw !== recoverPw2) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: recoverPw });
      if (updateError) throw updateError;
      window.location.href = '/admin';
    } catch {
      setError('Le mot de passe n’a pas pu être modifié. Veuillez réessayer.');
      setBusy(false);
    }
  }

  async function sendResetLink(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/login`,
      });
      if (resetError) throw resetError;
      setForgotSent(true);
      setShowForgot(false);
    } catch {
      setError('Le lien n’a pas pu être envoyé. Veuillez réessayer.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream px-4">
      <div className="w-full max-w-md">
        <div className="text-center">
          <div className="w-14 h-14 rounded-full bg-forest-700 flex items-center justify-center mx-auto">
            <Flame className="w-7 h-7 text-beige-200" />
          </div>
          <h1 className="mt-4 font-display text-3xl text-ink">Bois de chauffage</h1>
          <p className="mt-1 text-sm text-inkSoft flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-forest-700" />
            {isSignup ? 'Créer le premier administrateur' : 'Espace de gestion'}
          </p>
        </div>

        {isSignup && (
          <div className="mt-6 bg-beige-100 border border-beige-300 rounded-lg p-4 text-sm text-ink leading-relaxed">
            Aucun compte administrateur n’existe encore. Créez votre propre compte – il sera
            automatiquement configuré comme premier propriétaire avec tous les droits. Cette
            inscription sera ensuite définitivement fermée.
          </div>
        )}

        {recovering && (
          <form onSubmit={setRecoverPassword} className="mt-6 bg-white rounded-lg border border-beige-200 p-6 space-y-4">
            <p className="text-sm text-inkSoft">Définissez votre nouveau mot de passe administrateur.</p>
            <label className="block">
              <span className="text-sm text-inkSoft">Nouveau mot de passe</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={recoverPw}
                onChange={(e) => setRecoverPw(e.target.value)}
                className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
              />
            </label>
            <label className="block">
              <span className="text-sm text-inkSoft">Répéter le nouveau mot de passe</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={recoverPw2}
                onChange={(e) => setRecoverPw2(e.target.value)}
                className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
              />
            </label>
            {error && (
              <p className="text-sm text-error bg-error/10 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              Enregistrer le mot de passe
            </button>
          </form>
        )}

        {!recovering && (
          <>
            <form onSubmit={submit} className="mt-6 bg-white rounded-lg border border-beige-200 p-6 space-y-4">
          <label className="block">
            <span className="text-sm text-inkSoft">E-Mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
            />
          </label>
          <label className="block">
            <span className="text-sm text-inkSoft">Mot de passe</span>
            <input
              type="password"
              required
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
            />
          </label>
          {isSignup && (
            <label className="block">
              <span className="text-sm text-inkSoft">Répéter le mot de passe</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
              />
            </label>
          )}
          {error && (
            <p className="text-sm text-error bg-error/10 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
            </p>
          )}
          {notice && <p className="text-sm text-success bg-success/10 rounded-lg p-3">{notice}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSignup ? 'Créer le compte administrateur' : 'Se connecter'}
          </button>
          </form>

          {!isSignup && (
            <div className="mt-4">
              {forgotSent ? (
                <p className="text-sm text-success bg-success/10 rounded-lg p-3 flex items-start gap-2">
                  <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
                  Si un compte existe pour cette adresse, un lien de réinitialisation a été envoyé à {email}. Pensez à vérifier vos indésirables.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowForgot((v) => !v)}
                  className="text-sm text-inkSoft hover:text-forest-700 transition-colors"
                >
                  {showForgot ? 'Annuler' : 'Mot de passe oublié ?'}
                </button>
              )}
              {showForgot && !forgotSent && (
                <form onSubmit={sendResetLink} className="mt-3 bg-white rounded-lg border border-beige-200 p-4 space-y-3">
                  <label className="block">
                    <span className="text-sm text-inkSoft">E-mail pour le lien de réinitialisation</span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full bg-forest-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                    Envoyer le lien
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}
