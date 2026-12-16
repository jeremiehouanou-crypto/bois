import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useCatalog } from '@/features/shop/useCatalog';
import { formatPrice } from '@/lib/utils';
import { Plus, Trash2, Loader2, X, Pencil } from 'lucide-react';

interface ZoneForm {
  name: string;
  plz_prefixes: string;
  base_fee_cents: number;
  free_from_cents: number | null;
  delivery_days: number | null;
  is_active: boolean;
}

const EMPTY: ZoneForm = {
  name: '', plz_prefixes: '', base_fee_cents: 0,
  free_from_cents: null, delivery_days: null, is_active: false,
};

export function AdminShippingPage() {
  const { zones, reload } = useCatalog();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ZoneForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // zones come from the shared catalog hook
  }, [zones]);

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setError(null);
    setShowModal(true);
  }

  function openEdit(zoneId: string) {
    const z = zones.find((x) => x.id === zoneId);
    if (!z) return;
    setEditing(zoneId);
    setForm({
      name: z.name,
      plz_prefixes: z.plz_prefixes.join(', '),
      base_fee_cents: z.base_fee_cents,
      free_from_cents: z.free_from_cents,
      delivery_days: z.delivery_days,
      is_active: z.is_active,
    });
    setError(null);
    setShowModal(true);
  }

  async function save() {
    if (!form.name.trim() || !form.plz_prefixes.trim()) {
      setError('Veuillez saisir le nom et les codes postaux.');
      return;
    }
    setSaving(true);
    setError(null);
    const prefixes = form.plz_prefixes
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const payload = {
      name: form.name.trim(),
      plz_prefixes: prefixes,
      base_fee_cents: form.base_fee_cents,
      free_from_cents: form.free_from_cents || null,
      delivery_days: form.delivery_days || null,
      is_active: form.is_active,
    };
    const { error: dbError } = editing
      ? await supabase.from('shipping_zones').update(payload).eq('id', editing)
      : await supabase.from('shipping_zones').insert(payload);
    setSaving(false);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    setShowModal(false);
    await reload();
  }

  async function remove(zoneId: string) {
    if (!window.confirm('Supprimer vraiment cette zone de livraison ?')) return;
    await supabase.from('shipping_zones').delete().eq('id', zoneId);
    await reload();
  }

  async function toggleActive(zoneId: string, next: boolean) {
    await supabase.from('shipping_zones').update({ is_active: next }).eq('id', zoneId);
    await reload();
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-ink">Zones de livraison</h1>
          <p className="mt-1 text-sm text-inkSoft">
            Les clients dont le code postal est hors des zones actives ne peuvent pas commander.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-forest-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-forest-600 transition-colors"
        >
          <Plus className="w-4 h-4" /> Nouvelle zone
        </button>
      </div>

      <div className="mt-6 bg-white rounded-lg border border-beige-200 overflow-x-auto">
        {zones.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-inkSoft">Aucune zone de livraison pour le moment.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-beige-100 text-left text-inkSoft">
                <th className="px-4 py-3 font-medium">Zone</th>
                <th className="px-4 py-3 font-medium">Codes postaux</th>
                <th className="px-4 py-3 font-medium">Frais de livraison</th>
                <th className="px-4 py-3 font-medium">Livraison offerte dès</th>
                <th className="px-4 py-3 font-medium">Active</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id} className="border-t border-beige-200">
                  <td className="px-4 py-3 font-medium text-ink">{z.name}</td>
                  <td className="px-4 py-3 text-inkSoft">{z.plz_prefixes.join(', ')}</td>
                  <td className="px-4 py-3">{formatPrice(z.base_fee_cents)}</td>
                  <td className="px-4 py-3">{z.free_from_cents !== null ? formatPrice(z.free_from_cents) : '–'}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(z.id, !z.is_active)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${z.is_active ? 'bg-success' : 'bg-beige-300'}`}
                      aria-label={z.is_active ? 'Désactiver' : 'Activer'}
                    >
                      <span className={`inline-block h-4 w-4 rounded-full bg-white transform transition-transform ${z.is_active ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => openEdit(z.id)} className="p-2 text-inkSoft hover:text-forest-700" aria-label="Modifier">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => remove(z.id)} className="p-2 text-inkSoft hover:text-error" aria-label="Supprimer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-beige-200">
              <h2 className="font-display text-xl text-ink">{editing ? 'Modifier la zone' : 'Nouvelle zone de livraison'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 text-inkSoft hover:text-ink" aria-label="Fermer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <label className="block">
                <span className="text-sm text-inkSoft">Name *</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="ex. Paris & alentours"
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Préfixes de codes postaux (séparés par des virgules) *</span>
                <input
                  value={form.plz_prefixes}
                  onChange={(e) => setForm((f) => ({ ...f, plz_prefixes: e.target.value }))}
                  placeholder="ex. 75, 77, 78"
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
                <span className="mt-1 block text-xs text-inkSoft">
                  Un code postal correspond à la zone s'il commence par l'un des préfixes (le préfixe le plus long gagne).
                </span>
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Frais de livraison en centimes</span>
                <input
                  type="number" min={0}
                  value={form.base_fee_cents}
                  onChange={(e) => setForm((f) => ({ ...f, base_fee_cents: Number(e.target.value) }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Livraison offerte dès (centimes, vide = jamais)</span>
                <input
                  type="number" min={0}
                  value={form.free_from_cents ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, free_from_cents: e.target.value === '' ? null : Number(e.target.value) }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Délai de livraison (jours)</span>
                <input
                  type="number" min={0}
                  value={form.delivery_days ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, delivery_days: e.target.value === '' ? null : Number(e.target.value) }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="accent-forest-700 w-4 h-4"
                />
                Active (commandes depuis cette zone possibles)
              </label>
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

