import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, Product } from '@/types';
import { useCatalog } from '@/features/shop/useCatalog';
import { formatPrice } from '@/lib/utils';
import { Plus, Pencil, Trash2, Loader2, X, Upload, Search } from 'lucide-react';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface VariantRow { label: string; price_cents: number; stock: number }
interface KeywordRow { keyword: string }
interface ImageRow { url: string; is_primary: boolean }

interface ProductForm {
  name: string;
  slug: string;
  slugTouched: boolean;
  category_id: string;
  price_cents: number;
  compare_price_cents: number | null;
  wood_type: string;
  description_short: string;
  description_long: string;
  log_length_cm: number | null;
  volume_label: string;
  moisture_rate: number | null;
  stock: number;
  delivery_days: number | null;
  is_active: boolean;
  is_featured: boolean;
  variants: VariantRow[];
  keywords: KeywordRow[];
  images: ImageRow[];
}

const EMPTY_FORM: ProductForm = {
  name: '', slug: '', slugTouched: false, category_id: '', price_cents: 0,
  compare_price_cents: null, wood_type: '', description_short: '', description_long: '',
  log_length_cm: null, volume_label: '', moisture_rate: null, stock: 0, delivery_days: null,
  is_active: true, is_featured: false, variants: [], keywords: [], images: [],
};

export function AdminProductsPage() {
  const { products, categories, reload } = useCatalog();
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (products.length > 0 || loading === false) setLoading(false);
  }, [products, loading]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.slug.includes(q) || (p.wood_type ?? '').toLowerCase().includes(q)
    );
  }, [products, query]);

  function openNew() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category_id: categories[0]?.id ?? '' });
    setFormError(null);
    setShowModal(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setForm({
      name: p.name,
      slug: p.slug,
      slugTouched: true,
      category_id: p.category_id ?? '',
      price_cents: p.price_cents,
      compare_price_cents: p.compare_price_cents ?? null,
      wood_type: p.wood_type ?? '',
      description_short: p.description_short ?? '',
      description_long: p.description_long ?? '',
      log_length_cm: p.log_length_cm ?? null,
      volume_label: p.volume_label ?? '',
      moisture_rate: p.moisture_rate != null ? Number(p.moisture_rate) : null,
      stock: p.stock,
      delivery_days: p.delivery_days ?? null,
      is_active: p.is_active,
      is_featured: p.is_featured,
      variants: (p.product_variants ?? []).map((v) => ({ label: v.label, price_cents: v.price_cents, stock: v.stock })),
      keywords: (p.product_keywords ?? []).map((k) => ({ keyword: k.keyword })),
      images: (p.product_images ?? []).map((i) => ({ url: i.url, is_primary: i.is_primary })),
    });
    setFormError(null);
    setShowModal(true);
  }

  async function uploadImage(file: File) {
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setForm((f) => ({
        ...f,
        images: [...f.images, { url: data.publicUrl, is_primary: f.images.length === 0 }],
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Échec du téléversement de l’image.');
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!form.name.trim() || !form.category_id) {
      setFormError('Veuillez indiquer le nom et la catégorie.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const slug = form.slug.trim() || slugify(form.name);
      const payload = {
        name: form.name.trim(),
        slug,
        category_id: form.category_id,
        price_cents: form.price_cents,
        compare_price_cents: form.compare_price_cents || null,
        wood_type: form.wood_type.trim() || null,
        description_short: form.description_short.trim() || null,
        description_long: form.description_long.trim() || null,
        log_length_cm: form.log_length_cm || null,
        volume_label: form.volume_label.trim() || null,
        moisture_rate: form.moisture_rate != null ? form.moisture_rate : null,
        stock: form.stock,
        delivery_days: form.delivery_days || null,
        is_active: form.is_active,
        is_featured: form.is_featured,
      };

      let productId: string;
      if (editing) {
        const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
        if (error) throw error;
        productId = editing.id;
        await supabase.from('product_images').delete().eq('product_id', productId);
        await supabase.from('product_keywords').delete().eq('product_id', productId);
        await supabase.from('product_variants').delete().eq('product_id', productId);
      } else {
        const { data: inserted, error } = await supabase
          .from('products').insert(payload).select('id').single();
        if (error) throw error;
        productId = inserted.id;
      }

      if (form.images.length > 0) {
        const { error } = await supabase.from('product_images').insert(
          form.images.map((img, idx) => ({
            product_id: productId, url: img.url, is_primary: img.is_primary, sort_order: idx,
          }))
        );
        if (error) throw error;
      }
      if (form.keywords.length > 0) {
        const { error } = await supabase.from('product_keywords').insert(
          form.keywords
            .filter((k) => k.keyword.trim())
            .map((k) => ({ product_id: productId, keyword: k.keyword.trim() }))
        );
        if (error) throw error;
      }
      if (form.variants.length > 0) {
        const { error } = await supabase.from('product_variants').insert(
          form.variants
            .filter((v) => v.label.trim())
            .map((v) => ({ product_id: productId, label: v.label.trim(), price_cents: v.price_cents, stock: v.stock }))
        );
        if (error) throw error;
      }

      setShowModal(false);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Échec de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(p: Product) {
    if (!window.confirm(`Supprimer définitivement « ${p.name} » ?`)) return;
    await supabase.from('products').delete().eq('id', p.id);
    await reload();
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-ink">Produits</h1>
          <p className="mt-1 text-sm text-inkSoft">{products.length} article(s) au catalogue</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-forest-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-forest-600 transition-colors"
        >
          <Plus className="w-4 h-4" /> Ajouter un produit
        </button>
      </div>

      {products.length > 0 && (
        <div className="mt-6 relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-inkSoft" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit…"
            className="w-full border border-beige-300 rounded-lg pl-9 pr-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest-500"
          />
        </div>
      )}

      <div className="mt-6 bg-white rounded-lg border border-beige-200 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 text-forest-700 animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-ink font-medium">Aucun produit pour le moment</p>
            <p className="mt-1 text-sm text-inkSoft">
              Créez votre premier produit pour qu’il apparaisse dans la boutique.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-beige-100 text-left text-inkSoft">
                <th className="px-4 py-3 font-medium">Produit</th>
                <th className="px-4 py-3 font-medium">Catégorie</th>
                <th className="px-4 py-3 font-medium">Prix</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-t border-beige-200">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-beige-100 overflow-hidden shrink-0">
                        {p.product_images?.[0]?.url && (
                          <img src={p.product_images[0].url} alt="" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <span className="font-medium text-ink">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-inkSoft">{categories.find((c) => c.id === p.category_id)?.name ?? '–'}</td>
                  <td className="px-4 py-3">{formatPrice(p.price_cents)}</td>
                  <td className="px-4 py-3">{p.stock}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${p.is_active ? 'bg-success/10 text-success' : 'bg-beige-200 text-inkSoft'}`}>
                      {p.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => openEdit(p)} className="p-2 text-inkSoft hover:text-forest-700" aria-label="Modifier">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => remove(p)} className="p-2 text-inkSoft hover:text-error" aria-label="Supprimer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Editor modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-start justify-center overflow-y-auto p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-beige-200">
              <h2 className="font-display text-xl text-ink">
                {editing ? 'Modifier le produit' : 'Nouveau produit'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 text-inkSoft hover:text-ink" aria-label="Fermer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Labeled label="Nom *">
                  <input
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        name: e.target.value,
                        slug: f.slugTouched ? f.slug : slugify(e.target.value),
                      }))
                    }
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Slug (URL)">
                  <input
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value), slugTouched: true }))}
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Catégorie *">
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                    className={inputCls}
                  >
                    <option value="">Veuillez choisir…</option>
                    {categories.map((c: Category) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </Labeled>
                <Labeled label="Essence de bois">
                  <input
                    value={form.wood_type}
                    onChange={(e) => setForm((f) => ({ ...f, wood_type: e.target.value }))}
                    placeholder="ex. Hêtre"
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Prix en centimes *">
                  <input
                    type="number"
                    min={0}
                    value={form.price_cents}
                    onChange={(e) => setForm((f) => ({ ...f, price_cents: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Prix barré en centimes (facultatif)">
                  <input
                    type="number"
                    min={0}
                    value={form.compare_price_cents ?? ''}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        compare_price_cents: e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Stock *">
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm((f) => ({ ...f, stock: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Délai de livraison (jours)">
                  <input
                    type="number"
                    min={0}
                    value={form.delivery_days ?? ''}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, delivery_days: e.target.value === '' ? null : Number(e.target.value) }))
                    }
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Longueur de bûche (cm)">
                  <input
                    type="number"
                    min={0}
                    value={form.log_length_cm ?? ''}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, log_length_cm: e.target.value === '' ? null : Number(e.target.value) }))
                    }
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Mention de quantité">
                  <input
                    value={form.volume_label}
                    onChange={(e) => setForm((f) => ({ ...f, volume_label: e.target.value }))}
                    placeholder="ex. 1 stère"
                    className={inputCls}
                  />
                </Labeled>
                <Labeled label="Humidité résiduelle (%)">
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={form.moisture_rate ?? ''}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, moisture_rate: e.target.value === '' ? null : Number(e.target.value) }))
                    }
                    className={inputCls}
                  />
                </Labeled>
              </div>

              <Labeled label="Description courte">
                <textarea
                  rows={2}
                  value={form.description_short}
                  onChange={(e) => setForm((f) => ({ ...f, description_short: e.target.value }))}
                  className={inputCls}
                />
              </Labeled>
              <Labeled label="Description longue">
                <textarea
                  rows={4}
                  value={form.description_long}
                  onChange={(e) => setForm((f) => ({ ...f, description_long: e.target.value }))}
                  className={inputCls}
                />
              </Labeled>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                    className="accent-forest-700 w-4 h-4"
                  />
                  Actif (visible dans la boutique)
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))}
                    className="accent-forest-700 w-4 h-4"
                  />
                  Mis en avant
                </label>
              </div>

              {/* Images */}
              <div>
                <p className="text-sm text-inkSoft mb-2">Images</p>
                <div className="flex flex-wrap gap-3">
                  {form.images.map((img, idx) => (
                    <div key={img.url + idx} className="relative">
                      <img src={img.url} alt="" className="w-20 h-20 rounded-lg object-cover border border-beige-200" />
                      <button
                        onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))}
                        className="absolute -top-1.5 -right-1.5 bg-error text-white rounded-full p-0.5"
                        aria-label="Retirer l’image"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      {img.is_primary && (
                        <span className="absolute bottom-1 left-1 bg-forest-700 text-white text-[10px] px-1.5 rounded">Image principale</span>
                      )}
                    </div>
                  ))}
                  <label className="w-20 h-20 rounded-lg border-2 border-dashed border-beige-300 flex flex-col items-center justify-center cursor-pointer text-inkSoft hover:border-forest-700 hover:text-forest-700 transition-colors">
                    {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                    <span className="text-[10px] mt-1">Ajouter</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadImage(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Keywords */}
              <div>
                <p className="text-sm text-inkSoft mb-2">Mots-clés de recherche</p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.keywords.map((k, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 bg-beige-100 border border-beige-300 rounded-full pl-3 pr-1.5 py-1 text-xs">
                      {k.keyword}
                      <button
                        onClick={() => setForm((f) => ({ ...f, keywords: f.keywords.filter((_, i) => i !== idx) }))}
                        className="text-inkSoft hover:text-error"
                        aria-label={`Retirer le mot-clé ${k.keyword}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  placeholder="Mot-clé + Entrée"
                  className={inputCls}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const value = (e.target as HTMLInputElement).value.trim();
                      if (value) {
                        setForm((f) => ({ ...f, keywords: [...f.keywords, { keyword: value }] }));
                        (e.target as HTMLInputElement).value = '';
                      }
                    }
                  }}
                />
              </div>

              {/* Variants */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-inkSoft">Variantes (facultatif)</p>
                  <button
                    onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, { label: '', price_cents: f.price_cents, stock: f.stock }] }))}
                    className="text-xs text-forest-700 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Variante
                  </button>
                </div>
                {form.variants.map((v, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <input
                      placeholder="Désignation (ex. 1 stère)"
                      value={v.label}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          variants: f.variants.map((vv, i) => (i === idx ? { ...vv, label: e.target.value } : vv)),
                        }))
                      }
                      className={`${inputCls} flex-1`}
                    />
                    <input
                      type="number"
                      placeholder="Centimes"
                      value={v.price_cents}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          variants: f.variants.map((vv, i) => (i === idx ? { ...vv, price_cents: Number(e.target.value) } : vv)),
                        }))
                      }
                      className={`${inputCls} w-28`}
                    />
                    <input
                      type="number"
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          variants: f.variants.map((vv, i) => (i === idx ? { ...vv, stock: Number(e.target.value) } : vv)),
                        }))
                      }
                      className={`${inputCls} w-24`}
                    />
                    <button
                      onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }))}
                      className="p-2 text-inkSoft hover:text-error"
                      aria-label="Retirer la variante"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {formError && <p className="text-sm text-error bg-error/10 rounded-lg p-3">{formError}</p>}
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
                {editing ? 'Enregistrer les modifications' : 'Créer le produit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls =
  'w-full border border-beige-300 rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-forest-500';

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm text-inkSoft">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
