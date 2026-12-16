import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/utils';
import { Plus, Pencil, Trash2, Loader2, X, Send } from 'lucide-react';

interface DiscountCode {
  id: string;
  code: string;
  percent: number;
  min_order_cents: number;
  max_uses: number | null;
  uses_count: number;
  expires_at: string | null;
  is_active: boolean;
  single_use_per_email: boolean;
}

interface Subscriber {
  id: string;
  email: string;
  double_opt_in_status: string;
  created_at: string;
}

interface CodeForm {
  code: string;
  percent: number;
  min_order_cents: number;
  max_uses: number | null;
  expires_at: string;
  is_active: boolean;
  single_use_per_email: boolean;
}

export function AdminDiscountsPage() {
  const [tab, setTab] = useState<'codes' | 'subscribers' | 'campaign'>('codes');
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DiscountCode | null>(null);
  const [form, setForm] = useState<CodeForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // campaign form
  const [campaign, setCampaign] = useState({ subject: '', body: '' });
  const [campaignBusy, setCampaignBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const [codesRes, subsRes] = await Promise.all([
      supabase.from('discount_codes').select('*').order('code'),
      supabase.from('newsletter_subscribers').select('id,email,double_opt_in_status,created_at').order('created_at', { ascending: false }),
    ]);
    setCodes((codesRes.data ?? []) as DiscountCode[]);
    setSubscribers((subsRes.data ?? []) as Subscriber[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setError(null);
    setShowModal(true);
  }

  function openEdit(c: DiscountCode) {
    setEditing(c);
    setForm({
      code: c.code,
      percent: c.percent,
      min_order_cents: c.min_order_cents,
      max_uses: c.max_uses,
      expires_at: c.expires_at ? c.expires_at.slice(0, 10) : '',
      is_active: c.is_active,
      single_use_per_email: c.single_use_per_email,
    });
    setError(null);
    setShowModal(true);
  }

  async function save() {
    if (!form.code.trim() || form.percent <= 0 || form.percent > 100) {
      setError('Veuillez saisir un code valide et une remise entre 1 et 100 %.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      code: form.code.trim().toUpperCase(),
      percent: form.percent,
      min_order_cents: form.min_order_cents,
      max_uses: form.max_uses || null,
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      is_active: form.is_active,
      single_use_per_email: form.single_use_per_email,
    };
    const { error: dbError } = editing
      ? await supabase.from('discount_codes').update(payload).eq('id', editing.id)
      : await supabase.from('discount_codes').insert(payload);
    setSaving(false);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    setShowModal(false);
    await load();
  }

  async function remove(c: DiscountCode) {
    if (!window.confirm(`Supprimer vraiment le code promo « ${c.code} » ?`)) return;
    await supabase.from('discount_codes').delete().eq('id', c.id);
    await load();
  }

  async function sendCampaign() {
    if (!campaign.subject.trim() || !campaign.body.trim()) return;
    setCampaignBusy(true);
    try {
      const { error: fnError } = await supabase.functions.invoke('newsletter', {
        body: { campaign: { subject: campaign.subject.trim(), body: campaign.body.trim() } },
      });
      setFlash(
        fnError
          ? 'La campagne n’a pas pu être lancée. Veuillez réessayer plus tard.'
          : 'Campagne mise en file d’attente. L’envoi suivra sous peu.'
      );
      setCampaign({ subject: '', body: '' });
    } catch {
      setFlash('La campagne n’a pas pu être lancée. Veuillez réessayer plus tard.');
    }
    setCampaignBusy(false);
    setTimeout(() => setFlash(null), 4000);
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-ink">Remises & Newsletter</h1>
          <p className="mt-1 text-sm text-inkSoft">{codes.length} codes · {subscribers.length} abonnés</p>
        </div>
        {tab === 'codes' && (
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 bg-forest-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-forest-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Nouveau code
          </button>
        )}
      </div>

      <div className="mt-6 flex gap-2 border-b border-beige-200">
        {([
          ['codes', 'Codes promo'],
          ['subscribers', 'Abonnés newsletter'],
          ['campaign', 'Envoyer une campagne'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === key ? 'border-forest-700 text-forest-700' : 'border-transparent text-inkSoft hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {flash && (
        <p className="mt-4 text-sm bg-forest-50 border border-forest-700/20 text-forest-700 rounded-lg px-4 py-2.5">{flash}</p>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 text-forest-700 animate-spin" /></div>
      ) : tab === 'codes' ? (
        <div className="mt-6 bg-white rounded-lg border border-beige-200 overflow-x-auto">
          {codes.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-inkSoft">Aucun code promo pour le moment.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-beige-100 text-left text-inkSoft">
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Remise</th>
                  <th className="px-4 py-3 font-medium">Commande minimum</th>
                  <th className="px-4 py-3 font-medium">Utilisations</th>
                  <th className="px-4 py-3 font-medium">Valable jusqu'au</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.id} className="border-t border-beige-200">
                    <td className="px-4 py-3 font-mono font-medium text-ink">{c.code}</td>
                    <td className="px-4 py-3">{c.percent} %</td>
                    <td className="px-4 py-3">{formatPrice(c.min_order_cents)}</td>
                    <td className="px-4 py-3">{c.uses_count}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
                    <td className="px-4 py-3 text-inkSoft">
                      {c.expires_at ? new Date(c.expires_at).toLocaleDateString('fr-FR') : 'illimité'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${c.is_active ? 'bg-success/10 text-success' : 'bg-beige-200 text-inkSoft'}`}>
                        {c.is_active ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(c)} className="p-2 text-inkSoft hover:text-forest-700" aria-label="Modifier">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => remove(c)} className="p-2 text-inkSoft hover:text-error" aria-label="Supprimer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : tab === 'subscribers' ? (
        <div className="mt-6 bg-white rounded-lg border border-beige-200 overflow-x-auto">
          {subscribers.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-inkSoft">Aucune inscription à la newsletter pour le moment.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-beige-100 text-left text-inkSoft">
                  <th className="px-4 py-3 font-medium">E-mail</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 font-medium">Inscrit le</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((s) => (
                  <tr key={s.id} className="border-t border-beige-200">
                    <td className="px-4 py-3 text-ink">{s.email}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${s.double_opt_in_status === 'confirmed' ? 'bg-success/10 text-success' : 'bg-warning/10 text-ink'}`}>
                        {s.double_opt_in_status === 'confirmed' ? 'Confirmé' : 'En attente'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-inkSoft">{new Date(s.created_at).toLocaleDateString('fr-FR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="mt-6 bg-white rounded-lg border border-beige-200 p-6 max-w-2xl">
          <h2 className="font-display text-xl text-ink">Campagne newsletter</h2>
          <p className="mt-1 text-sm text-inkSoft">
            Sera envoyée à tous les abonnés confirmés ({subscribers.filter((s) => s.double_opt_in_status === 'confirmed').length} destinataires).
          </p>
          <label className="block mt-4">
            <span className="text-sm text-inkSoft">Objet</span>
            <input
              value={campaign.subject}
              onChange={(e) => setCampaign((c) => ({ ...c, subject: e.target.value }))}
              className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
            />
          </label>
          <label className="block mt-4">
            <span className="text-sm text-inkSoft">Contenu</span>
            <textarea
              rows={6}
              value={campaign.body}
              onChange={(e) => setCampaign((c) => ({ ...c, body: e.target.value }))}
              className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
            />
          </label>
          <button
            onClick={sendCampaign}
            disabled={campaignBusy || !campaign.subject.trim() || !campaign.body.trim()}
            className="mt-4 inline-flex items-center gap-2 bg-forest-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-600 transition-colors disabled:opacity-50"
          >
            {campaignBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Envoyer la campagne
          </button>
        </div>
      )}

      {/* Code modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-beige-200">
              <h2 className="font-display text-xl text-ink">{editing ? 'Modifier le code' : 'Nouveau code promo'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 text-inkSoft hover:text-ink" aria-label="Fermer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <label className="block">
                <span className="text-sm text-inkSoft">Code *</span>
                <input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Remise en % *</span>
                <input
                  type="number" min={1} max={100}
                  value={form.percent}
                  onChange={(e) => setForm((f) => ({ ...f, percent: Number(e.target.value) }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Commande minimum en centimes</span>
                <input
                  type="number" min={0}
                  value={form.min_order_cents}
                  onChange={(e) => setForm((f) => ({ ...f, min_order_cents: Number(e.target.value) }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Utilisations maximales (vide = illimité)</span>
                <input
                  type="number" min={1}
                  value={form.max_uses ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, max_uses: e.target.value === '' ? null : Number(e.target.value) }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Valable jusqu'au (vide = illimité)</span>
                <input
                  type="date"
                  value={form.expires_at}
                  onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                    className="accent-forest-700 w-4 h-4"
                  />
                  Actif
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.single_use_per_email}
                    onChange={(e) => setForm((f) => ({ ...f, single_use_per_email: e.target.checked }))}
                    className="accent-forest-700 w-4 h-4"
                  />
                  Utilisable une seule fois par adresse e-mail
                </label>
              </div>
              {error && <p className="text-sm text-error bg-error/10 rounded-lg p-3">{error}</p>}
            </div>
            <div className="px-6 py-4 border-t border-beige-200 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 rounded-lg text-sm font-medium text-ink hover:bg-beige-100">
                Annuler
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="bg-forest-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY: CodeForm = {
  code: '', percent: 10, min_order_cents: 0, max_uses: null,
  expires_at: '', is_active: true, single_use_per_email: true,
};
void noop;

function noop() {}
