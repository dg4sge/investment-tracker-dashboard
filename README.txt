V1.5 – Installation
1. Supabase > Edge Functions > trigger-updates: replace code with edge-function.ts and deploy. Keep existing secrets and authentication settings.
2. Public dashboard repository: replace index.html, app.js, style.css only. Keep config.js and all other files.
3. Reload after GitHub Pages deploys (Ctrl+F5). Test Confuturo, UF, then both. Existing workflows remain unchanged.
Confuturo and UF are independently dispatched; successful runs refresh the dashboard immediately. Buttons are disabled during monitoring to avoid accidental duplicate runs. A failed UF fetch does not delete existing rates. CLP historical conversions still require the matching valuation-date rate. No live deployment test performed.
