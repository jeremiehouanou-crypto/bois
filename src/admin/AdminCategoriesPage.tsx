import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import type { Category } from '@/types';
import { useCatalog } from '@/features/shop/useCatalog';
import { Plus, Pencil, Trash2, Loader2, X } from 'lucide-react';

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  sort_order: number;
}

export function AdminCategoriesPage() {
  const { categories, products, reload } = useCatalog();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>({ name: '', slug: '', description: '', sort_order: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // categories come from the shared catalog hook
  }, [categories]);

  function openNew() {
    setEditing(null);
    setForm({ name: '', slug: '', description: '', sort_order: categories.length });
    setError(null);
    setShowModal(true);
  }

  function openEdit(c: Category) {
    setEditing(c);
    setForm({
      name: c.name,
      slug: c.slug,
      description: (c as Category & { description?: string }).description ?? '',
      sort_order: (c as Category & { sort_order?: number }).sort_order ?? 0,
    });
    setError(null);
    setShowModal(true);
  }

  async function save() {
    if (!form.name.trim() || !form.slug.trim()) {
      setError('Veuillez saisir le nom et le slug.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim() || null,
      sort_order: form.sort_order,
    };
    const { error: dbError } = editing
      ? await supabase.from('categories').update(payload).eq('id', editing.id)
      : await supabase.from('categories').insert(payload);
    setSaving(false);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    setShowModal(false);
    await reload();
  }

  async function remove(c: Category) {
    const linked = products.filter((p) => p.category_id === c.id);
    if (linked.length > 0) {
      window.alert(
        `« ${c.name} » ne peut pas être supprimée : ${linked.length} produit(s) y sont encore rattachés. Déplacez ou supprimez-les d'abord.`
      );
      return;
    }
    if (!window.confirm(`Supprimer vraiment la catégorie « ${c.name} » ?`)) return;
    await supabase.from('categories').delete().eq('id', c.id);
    await reload();
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-ink">Catégories</h1>
          <p className="mt-1 text-sm text-inkSoft">{categories.length} catégories</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-forest-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-forest-600 transition-colors"
        >
          <Plus className="w-4 h-4" /> Nouvelle catégorie
        </button>
      </div>

      <div className="mt-6 bg-white rounded-lg border border-beige-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-beige-100 text-left text-inkSoft">
              <th className="px-4 py-3 font-medium">Nom</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Produits</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-t border-beige-200">
                <td className="px-4 py-3 font-medium text-ink">{c.name}</td>
                <td className="px-4 py-3 text-inkSoft">{c.slug}</td>
                <td className="px-4 py-3">
                  <Link to="/admin/produkte" className="text-forest-700 hover:underline">
                    {products.filter((p) => p.category_id === c.id).length}
                  </Link>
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
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-beige-200">
              <h2 className="font-display text-xl text-ink">{editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</h2>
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
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Slug *</span>
                <input
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Description</span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Ordre d'affichage</span>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm((f) => ({ ...f, sort_order: Number(e.target.value) }))}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500"
                />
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
