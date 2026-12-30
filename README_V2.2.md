# Investment Tracker Chile — Version 2.2

Update auf Basis von Version 2.1; keine Supabase- oder Collector-Änderungen.

## Installation

Die drei Frontend-Dateien index.html, app.js, style.css im bestehenden
GitHub-Pages-Ordner ersetzen. config.js, Workflows, SQL, Secrets,
Manifest und Icons unverändert lassen. Nach dem Deployment Seite neu laden.

## Gewinn / Verlust

Der Bereich „Ganancia / pérdida“ zeigt getrennte Werte für UF und CLP:
jeweils absolute Veränderung und prozentuale Veränderung, bezogen auf
denselben ersten und letzten gemeinsamen Bewertungsstand des gewählten
Zeitraums. Die CLP-Werte nutzen jeweils die historische UF des betreffenden
Bewertungstags. Fehlende CLP-Daten werden als nicht verfügbar angezeigt.
Die Werte sind Vermögensänderungen ohne Bereinigung um Ein-/Auszahlungen.

## iPhone-Kurzbefehl (bestehender funktionierender JavaScript-Code bleibt!)

1. Öffne Confuturo in Kurzbefehle / Atajos.
2. Nach „Copiar Resultado de JavaScript en el portapapeles“ eine Aktion „URL“
   (bzw. URL) hinzufügen.
3. Dort deine bestehende vollständige Dashboard-Adresse eintragen; am Ende
   den Fragment-Marker #iphone anhängen. Beispiel nur als Platzhalter:
   https://DEIN-NAME.github.io/investment-tracker-chile/#iphone
4. Aktion „URLs öffnen“ / „Abrir URLs“ hinzufügen. Eingabe ist die zuvor
   definierte URL. „Mostrar resultado“ kann entfallen, wenn die Diagnose
   nicht mehr benötigt wird.
5. Aus Safari starten wie bisher. Das Dashboard wird geöffnet und klappt
   nach dem Login den iPhone-Import automatisch auf. Die APV-Daten bleiben
   in der Zwischenablage (keine Beträge oder Tokens in der URL).
6. JSON in das Feld einfügen, „Cargar valores“ und nach Kontrolle „Guardar
   valores APV“ drücken. iOS kann eine Berechtigung zum Einfügen anzeigen.

Keine weiteren SQL-Änderungen für bestehende Version 2.1.
Der bisherige funktionierende iPhone-JavaScript-Code braucht nicht ersetzt
zu werden.

Test: JavaScript-Syntax geprüft. UF/CLP-Berechnung, positive/negative
Veränderungen, fehlende CLP-Daten und Öffnen des Importbereichs mit simulierten
DOM-Objekten getestet. Kein Live-Test in deinem Supabase-Projekt oder auf
deinem iPhone.
