# HOLZKRAFT DIREKT – Ihr Holz. Ihre Wärme. Direkt nach Hause.

Komplettlösung für den Verkauf von Brennholz, Kaminholz, Briketts, Pellets und Anzündholz –
inklusive Gast-Bestellabwicklung per E-Mail-Bestätigung (ohne Kundenkonten) und
umfassender Verwaltung.

## Erste Schritte (Inhaber)

1. **Ersten Administrator anlegen:** `/admin` im Browser öffnen. Da noch kein
   Administratorkonto existiert, erscheint das Formular „Ersten Administrator einrichten".
   E-Mail und Passwort (min. 8 Zeichen) eingeben – das Konto wird automatisch mit
   vollen Rechten angelegt. Danach ist die Registrierung dauerhaft geschlossen.
2. **Katalog pflegen:** Unter „Produkte" und „Kategorien" Artikel anlegen. Preise in Cent,
   Beschreibungen, Bilder (Upload in den Shop), Lagerbestand.
3. **Liefergebiete aktivieren:** Unter „Liefergebiete" PLZ-Präfixe (z. B. `10, 12`) hinterlegen
   und das Gebiet aktivieren. Ohne aktives Gebiet ist die Kasse für Kunden blockiert.
4. **Einstellungen:** Kontakt, Zahlungsarten und Hinweistext für die Kasse.
5. **Rechtstexte:** Impressum, Datenschutz, AGB, Widerruf, Versand- und Zahlungsbedingungen
   sind als Vorlage angelegt und müssen durch den Inhaber vervollständigt werden.

## Bestellabwicklung (Gäste)

1. Kunde legt Artikel in den Warenkorb, gibt PLZ ein → Versandkosten werden berechnet.
2. Kasse: Adresse + AGB-Zustimmung, Absenden → Bestellung wird angelegt (Status `offen`),
   Kunde erhält E-Mail mit persönlichem Link (48 h gültig, einmalig nutzbar).
3. Kunde bestätigt über den Link → Status `bestätigt`, Lagerbestand wird abgezogen,
   Bestätigung an Kunde und Inhaber.
4. Im Admin: Status pflegen, CSV-Export, Finalisierungs-E-Mail erneut senden.

## Newsletter

Double-Opt-in: Anmeldung auf der Website → Bestätigungs-E-Mail → nach Bestätigung erhält der
Kunde einen persönlichen 10 %-Rabattcode. Kampagnen können im Admin an alle bestätigten
Abonnenten versendet werden.

## Technik

- React 18 + TypeScript + Vite + Tailwind CSS + React Router + Zustand + React Hook Form + Zod
- Supabase: Datenbank mit Zeilensicherung (RLS) auf allen Tabellen, Auth nur für die Verwaltung
- Edge Functions: `order-emails`, `newsletter`, `contact` (E-Mail-Versand via Resend, wenn
  konfiguriert; sonst Warteschlange)
- Preise: EUR, deutsches Format; inkl. 19 % MwSt. (im Preis enthalten)
