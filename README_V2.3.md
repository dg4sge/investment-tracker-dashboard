# Investment Tracker Chile – Version 2.3

Erweiterung der bestehenden Version 2.2. Spanisch ist weiterhin die Standardsprache; Deutsch kann gewählt werden. Der iPhone-Kurzbefehl und der manuelle APV-Import bleiben unverändert.

## 1. Supabase

1. Melde dich bei Supabase an und öffne dein bestehendes Investment-Tracker-Projekt.
2. Öffne **SQL Editor → New query**.
3. Öffne die Datei `install_v2.3.sql` in einem Texteditor, kopiere den gesamten Inhalt in den SQL Editor und klicke auf **Run**.
4. Die Abfrage sollte erfolgreich abgeschlossen werden. Die Migration setzt die bereits eingerichtete Datenbank von V2.0 oder neuer voraus. Sie legt nur die neue Tabelle `tracker_cashflows`, einen Index und drei RPC-Funktionen an. Bestehende APV-Salden und UF-Kurse werden nicht verändert.
5. Die vorhandene Liste `tracker_manual_writers` berechtigt deinen bisherigen Dashboard-Benutzer. Buchungen sind privat pro angemeldetem Benutzer; andere Benutzer erhalten keine Leserechte auf deine Buchungen. Es werden keine zusätzlichen API-Schlüssel benötigt.

Falls die Berechtigung fehlt, überprüfe im Supabase Table Editor, ob die UID deines vorhandenen Benutzers in `tracker_manual_writers` eingetragen ist. Verwende keine öffentliche Freigabe der Tabelle.

## 2. GitHub

1. Öffne das Repository `investment-tracker-chile`.
2. Öffne den Ordner, in dem bereits deine Version 2.2 liegt (dort, wo sich `index.html` befindet).
3. Ersetze die folgenden drei Dateien durch die neu heruntergeladenen Dateien. Achte darauf, dass die Namen exakt gleich bleiben:
   - `index.html`
   - `app.js`
   - `style.css`
4. Bestätige die Änderungen mit **Commit changes** und warte auf die Veröffentlichung von GitHub Pages.
5. Öffne die bisherige Dashboard-URL. Falls nötig, aktualisiere die Seite vollständig.

Nicht ersetzen: `config.js`, `manifest.json`, `icon.png`, GitHub Actions, Edge Functions oder den iPhone-Kurzbefehl. Die SQL-Datei gehört in den Supabase SQL Editor, nicht in das öffentliche Frontend.

## 3. Buchungen erfassen

Öffne im Dashboard **Aportes y retiros** (Deutsch: Ein- und Auszahlungen).

- APV 1 oder APV 2 auswählen.
- Aporte (Einzahlung) oder Retiro (Auszahlung) auswählen.
- Buchungsdatum angeben: Datum, an dem der Geldfluss im APV-Saldo berücksichtigt wurde.
- Währung UF oder CLP wählen.
- Positiven Betrag eingeben. UF erlaubt ein Dezimalkomma mit bis zu 4 Nachkommastellen (z.B. 100,1234); CLP ganze Pesos (z.B. 1.000.000).
- Optional eine Notiz hinzufügen und speichern.

Buchungen können im Verlauf bearbeitet und gelöscht werden. Einträge nach dem letzten gemeinsamen APV-Bewertungsdatum sind gespeichert, werden aber noch nicht in den Gewinn eingerechnet. Die Buchung selbst führt keine Zahlung an Confuturo aus; sie dient ausschließlich deiner Auswertung. Salden bitte weiterhin über iPhone oder den vorhandenen Import eintragen.

## 4. Berechnungen

Die Vermögenskurve bleibt die tatsächliche Saldenentwicklung. Ein- und Auszahlungen sind nur zusätzliche Marker (auf der nächsten verfügbaren gemeinsamen Bewertung, Tooltip enthält das tatsächliche Buchungsdatum).

Für die gewählte Zeitspanne zählt nur der Geldfluss nach dem ersten und bis einschließlich dem letzten Bewertungsdatum. Es wird angenommen, dass Salden am Tagesende bereits die Buchungen dieses Tages enthalten. Buchungen am ersten Tag oder früher sind deshalb ausgeschlossen. Ist eine Zahlung erst später im Saldo sichtbar, verwende dieses spätere Buchungsdatum.

- Netto-Geldfluss = Einzahlungen minus Auszahlungen.
- Bereinigter Gewinn = Endwert minus Anfangswert minus Netto-Geldfluss.
- Rendite (näherungsweise Modified Dietz) = bereinigter Gewinn geteilt durch (Anfangswert + zeitgewichtete Netto-Geldflüsse).
- Gewicht jeder Buchung = verbleibende Kalendertage bis zum Enddatum geteilt durch Kalendertage der Zeitspanne.
- Bei nichtpositivem Renditenenner oder nur einem Bewertungstag wird keine Prozent-Rendite ausgegeben.
- UF/CLP werden getrennt berechnet; CLP→UF bzw. UF→CLP für eine Buchung anhand des historischen UF-Kurses genau dieses Buchungstags. Fehlt der Kurs, bleibt die betroffene Umrechnung und die davon abhängige Berechnung nicht verfügbar; kein geschätzter Kurs.
- Bei UF + CLP zeigt das Vergleichsdiagramm die UF-Rendite; mit CLP-Auswahl die CLP-Rendite.
- APV-Karten berechnen ab Beginn der verfügbaren Historie. Gesamtgewinn und Statistikkarten verwenden den gewählten Zeitraum. Die Geldfluss-Zusammenfassung bezieht sich auf das gewählte Investment und den Zeitraum.
- Anfangswert + Netto-Geldfluss ist keine Aussage über lebenslang eingezahltes Kapital vor der vorhandenen Historie.

Beispiel: Anfangswert 1.000 UF, Einzahlung 100 UF, Endwert 1.150 UF → 50 UF bereinigter Gewinn statt 150 UF. Bei Einzahlung genau zur Mitte des Zeitraums entspricht die geschätzte Rendite 50 / 1.050 ≈ 4,76 %.

Hinweis: Renditen setzen eine vollständige Buchungshistorie innerhalb des betrachteten Zeitraums voraus. Bei historischen Buchungen, die nicht erfasst sind, kann die Rendite abweichen. Eine Auszahlung mit Steuern/Gebühren sollte mit dem tatsächlich den APV-Saldo mindernden Betrag erfasst werden, sofern die Differenz als Geldfluss und nicht als Anlageverlust behandelt werden soll.

## 5. Prüfung

JavaScript-Syntax, Initialisierung mit simulierten DOM-Elementen, UF/CLP-Berechnung, Einzahlung/Auszahlung, Datumsgrenzen, fehlender UF-Kurs, Diagramm-Marker und Sprachwechsel wurden lokal getestet. Die tatsächliche Supabase-Installation und Darstellung in einem echten Browser konnten hier nicht getestet werden. Prüfe daher nach der Installation zuerst mit einer vorübergehenden Testbuchung, ob Speichern, Bearbeiten und Löschen funktionieren; lösche sie danach wieder. Ohne SQL-Migration oder bei fehlender Berechtigung zeigt das Dashboard bewusst keine bereinigten Gewinne an.
