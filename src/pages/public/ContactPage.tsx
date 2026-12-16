import { useEffect, useState, type FormEvent } from 'react';
import { useSettings } from '@/features/settings/SettingsContext';
import { setSeoMeta } from '@/lib/seo';
import { supabase } from '@/lib/supabase';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from 'lucide-react';

export function ContactPage() {
  const settings = useSettings();
  const contact = settings.contact ?? {};
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSeoMeta({ title: 'Contact – Bois de chauffage' });
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('contact', {
        body: {
          name: form.get('name'),
          email: form.get('email'),
          message: form.get('message'),
        },
      });
      if (fnError || (data && data.error)) throw new Error('send_failed');
      setSent(true);
    } catch {
      setError('Votre message n’a pas pu être envoyé. Veuillez réessayer plus tard.');
    } finally {
      setSending(false);
    }
  }

  const hasContactData = contact.email || contact.phone;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl text-ink">Contact</h1>
      <p className="mt-2 text-inkSoft">Nous sommes heureux de vous aider.</p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-6">
          {hasContactData ? (
            <>
              {contact.company && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-forest-700 shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-ink">{contact.company}</p>
                    <p className="text-inkSoft">
                      {contact.street} · {contact.plz} {contact.city}
                    </p>
                  </div>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-forest-700 shrink-0" />
                  <a href={`tel:${contact.phone}`} className="text-sm text-ink hover:text-forest-700">
                    {contact.phone}
                  </a>
                </div>
              )}
              {contact.email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-forest-700 shrink-0" />
                  <a href={`mailto:${contact.email}`} className="text-sm text-ink hover:text-forest-700">
                    {contact.email}
                  </a>
                </div>
              )}
              {contact.hours && (
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-forest-700 shrink-0 mt-0.5" />
                  <p className="text-sm text-inkSoft whitespace-pre-line">{contact.hours}</p>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-inkSoft bg-beige-100 rounded-lg p-4">
              Les coordonnées seront complétées prochainement.
            </p>
          )}
        </div>

        <div className="bg-white rounded-lg border border-beige-200 p-6">
          {sent ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
              <h2 className="font-display text-xl text-ink mt-4">Merci !</h2>
              <p className="mt-2 text-sm text-inkSoft">
                Votre message a été envoyé. Nous vous répondrons dès que possible.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <h2 className="font-display text-xl text-ink">Envoyer un message</h2>
              <label className="block">
                <span className="text-sm text-inkSoft">Nom</span>
                <input required name="name" className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500" />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">E-mail</span>
                <input required type="email" name="email" className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500" />
              </label>
              <label className="block">
                <span className="text-sm text-inkSoft">Votre message</span>
                <textarea required name="message" rows={5} className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500" />
              </label>
              {error && <p className="text-sm text-error">{error}</p>}
              <button
                type="submit"
                disabled={sending}
                className="w-full bg-forest-700 text-white py-3 rounded-lg font-semibold hover:bg-forest-600 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {sending ? 'Envoi en cours…' : 'Envoyer le message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
