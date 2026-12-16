import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { useSettings } from '@/features/settings/SettingsContext';
import { Loader2, Save, KeyRound } from 'lucide-react';

interface ContactSettings {
  email?: string;
  phone?: string;
  address?: string;
  hours?: string;
}
interface PaymentSettings {
  prepayment?: boolean;
  prepayment_details?: string;
  on_delivery?: boolean;
  invoice?: boolean;
  invoice_details?: string;
}
interface FinalizationSettings {
  note?: string;
}

export function AdminSettingsPage() {
  const settings = useSettings();
  const [contact, setContact] = useState<ContactSettings>({});
  const [payments, setPayments] = useState<PaymentSettings>({});
  const [finalization, setFinalization] = useState<FinalizationSettings>({});
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (pw.length < 8) {
      setPwMsg({ kind: 'err', text: 'Le mot de passe doit contenir au moins 8 caractères.' });
      return;
    }
    if (pw !== pw2) {
      setPwMsg({ kind: 'err', text: 'Les mots de passe ne correspondent pas.' });
      return;
    }
    setPwBusy(true);
    try {
      const { error: pwError } = await supabase.auth.updateUser({ password: pw });
      if (pwError) throw pwError;
      setPw('');
      setPw2('');
      setPwMsg({ kind: 'ok', text: 'Mot de passe modifié avec succès.' });
    } catch {
      setPwMsg({ kind: 'err', text: 'Le mot de passe n’a pas pu être modifié. Veuillez réessayer.' });
    } finally {
      setPwBusy(false);
    }
  }

  useEffect(() => {
    setContact((settings.contact ?? {}) as ContactSettings);
    setPayments((settings.payments ?? {}) as PaymentSettings);
    setFinalization((settings.order_finalization ?? {}) as FinalizationSettings);
  }, [settings]);

  async function save() {
    setSaving(true);
    const updates: Array<[string, unknown]> = [
      ['contact', contact],
      ['payments', payments],
      ['order_finalization', finalization],
    ];
    for (const [key, value] of updates) {
      await supabase.from('store_settings').update({ value }).eq('key', key);
    }
    setSaving(false);
    setFlash('Réglages enregistrés.');
    setTimeout(() => setFlash(null), 3000);
  }

  return (
    <div className="p-6 lg:p-8 max-w-3xl">
      <h1 className="font-display text-3xl text-ink">Réglages</h1>
      <p className="mt-1 text-sm text-inkSoft">Coordonnées, moyens de paiement et notes pour la finalisation de commande.</p>

      {flash && (
        <p className="mt-4 text-sm bg-forest-50 border border-forest-700/20 text-forest-700 rounded-lg px-4 py-2.5">{flash}</p>
      )}

      <section className="mt-6 bg-white rounded-lg border border-beige-200 p-6">
        <h2 className="font-display text-xl text-ink">Coordonnées</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="E-mail">
            <input value={contact.email ?? ''} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} className={inputCls} />
          </Field>
          <Field label="Téléphone">
            <input value={contact.phone ?? ''} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} className={inputCls} />
          </Field>
          <Field label="Adresse" full>
            <textarea rows={2} value={contact.address ?? ''} onChange={(e) => setContact((c) => ({ ...c, address: e.target.value }))} className={inputCls} />
          </Field>
          <Field label="Horaires d'ouverture" full>
            <input value={contact.hours ?? ''} onChange={(e) => setContact((c) => ({ ...c, hours: e.target.value }))} className={inputCls} />
          </Field>
        </div>
      </section>

      <section className="mt-6 bg-white rounded-lg border border-beige-200 p-6">
        <h2 className="font-display text-xl text-ink">Moyens de paiement</h2>
        <div className="mt-4 space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={payments.prepayment ?? false} onChange={(e) => setPayments((p) => ({ ...p, prepayment: e.target.checked }))} className="accent-forest-700 w-4 h-4" />
            Paiement d'acompte (virement)
          </label>
          {(payments.prepayment ?? false) && (
            <Field label="Note pour les clients (ex. coordonnées bancaires)">
              <textarea rows={2} value={payments.prepayment_details ?? ''} onChange={(e) => setPayments((p) => ({ ...p, prepayment_details: e.target.value }))} className={inputCls} />
            </Field>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={payments.on_delivery ?? false} onChange={(e) => setPayments((p) => ({ ...p, on_delivery: e.target.checked }))} className="accent-forest-700 w-4 h-4" />
            Paiement à la livraison
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={payments.invoice ?? false} onChange={(e) => setPayments((p) => ({ ...p, invoice: e.target.checked }))} className="accent-forest-700 w-4 h-4" />
            Facture
          </label>
          {(payments.invoice ?? false) && (
            <Field label="Note pour le paiement par facture">
              <textarea rows={2} value={payments.invoice_details ?? ''} onChange={(e) => setPayments((p) => ({ ...p, invoice_details: e.target.value }))} className={inputCls} />
            </Field>
          )}
        </div>
      </section>

      <section className="mt-6 bg-white rounded-lg border border-beige-200 p-6">
        <h2 className="font-display text-xl text-ink">Note de finalisation de commande</h2>
        <p className="mt-1 text-xs text-inkSoft">Affichée sur la caisse sous le bouton de commande.</p>
        <textarea
          rows={3}
          value={finalization.note ?? ''}
          onChange={(e) => setFinalization((f) => ({ ...f, note: e.target.value }))}
          className="mt-3 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
        />
      </section>

      <section className="mt-6 bg-white rounded-lg border border-beige-200 p-6">
        <h2 className="font-display text-xl text-ink">Changer le mot de passe admin</h2>
        <p className="mt-1 text-xs text-inkSoft">Pour le compte administrateur actuellement connecté.</p>
        <form onSubmit={changePassword} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nouveau mot de passe (min. 8 caractères)">
            <input type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Répéter le nouveau mot de passe">
            <input type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} className={inputCls} />
          </Field>
          {pwMsg && (
            <p className={`sm:col-span-2 text-sm rounded-lg p-3 ${pwMsg.kind === 'ok' ? 'text-success bg-success/10' : 'text-error bg-error/10'}`}>{pwMsg.text}</p>
          )}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={pwBusy}
              className="inline-flex items-center gap-2 border border-forest-700 text-forest-700 px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-700 hover:text-white transition-colors disabled:opacity-60"
            >
              {pwBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              Changer le mot de passe
            </button>
          </div>
        </form>
      </section>

      <button
        onClick={save}
        disabled={saving}
        className="mt-6 inline-flex items-center gap-2 bg-forest-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Enregistrer
      </button>
    </div>
  );
}

const inputCls =
  'w-full border border-beige-300 rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-forest-500';

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? 'sm:col-span-2' : ''}`}>
      <span className="text-sm text-inkSoft">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
