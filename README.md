# Investment Tracker Chile
1. config.js: echte Supabase Project URL und sb_publishable_ Key eintragen. Niemals secret/service_role verwenden.
2. Alle sechs Web-Dateien in das öffentliche Dashboard-Repository (Root) hochladen. Settings > Pages > Deploy from a branch > main > /(root) > Save.
3. Supabase Authentication: Site URL auf die Pages-Adresse setzen. Registrierung deaktiviert lassen. Nur die eigene UID darf per RLS lesen; View muss security_invoker=true haben. Keine anonymen Leserechte auf Finanzdaten oder anderen Views erlauben.
4. Pages-Adresse öffnen, anmelden, Daten prüfen. Im privaten Browser ohne Login darf nichts angezeigt werden. Prüfe zusätzlich RLS und Grants im Supabase Dashboard.
5. iPhone Safari: Teilen > Zum Home-Bildschirm.
Die App benötigt Internet; keine Offline-Finanzdaten. Sie zeigt gemeinsame Bewertungstage der zwei bestehenden Verträge aus apv_chart_data, keine echten Fondsanteilspreise. Zeiträume enden am letzten Bewertungstag. CLP ist berechnet, nicht der exakte CLP-API-Saldo. Die Bibliotheken werden über jsDelivr geladen. Kein Live-Test gegen dein Projekt erfolgt.

## Version 1.1 – Español / Deutsch
Spanisch (Chile) ist Standard. Die Sprache kann oben rechts gewechselt werden und bleibt im Browser gespeichert. Für ein Update nur index.html, app.js und style.css ersetzen; die bestehende config.js behalten. Login-Fehler zeigen zusätzlich die Originalmeldung von Supabase.
