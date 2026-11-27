# Gilvan Ophaalplanner — gezamenlijke versie

Een zelfstandige Cloudflare Worker-webapp met D1-database, R2-foto's en afgeschermde toegang. Geen Supabase of Netlify nodig. De bestaande zeven ophaalafspraken zijn ingebouwd en worden **alleen** gebruikt bij het aanmaken van een lege database.

## Eenmalig online zetten

1. Maak op GitHub een **privé-repository** `gilvan-planner` en upload deze projectbestanden (zonder zip-map als buitenste map). Alternatief: werk lokaal met de uitgepakte map; GitHub is voor Cloudflare niet noodzakelijk om te kunnen publiceren.
2. Installeer Node.js en open de projectmap in Terminal; voer `npm install` en `npx wrangler login` uit. Gebruik je bestaande Cloudflare-account.
3. Maak de database: `npx wrangler d1 create gilvan-planner-db`. Kopieer de vermelde `database_id` naar `wrangler.toml` op de plek `VUL_HIER_JE_D1_DATABASE_ID_IN`.
4. Maak de fotobucket: `npx wrangler r2 bucket create gilvan-planner-fotos`.
5. Maak de tabel: `npm run db:migrate`.
6. Stel een sterk wachtwoord in (wordt **niet** in GitHub opgeslagen): `npx wrangler secret put PLANNER_PASSWORD`. Typ de gekozen toegangscode in Terminal wanneer daarom gevraagd wordt.
7. Publiceer: `npm run deploy`. Cloudflare geeft vervolgens de URL van de planner. Open die URL en log in met **gebruikersnaam `gilvan`** en het gekozen wachtwoord. Deel dezelfde link en login met Gilvan via een veilig kanaal.

Bij later aanpassen van de code: `npm run deploy` opnieuw uitvoeren. Werkt met de standaard `*.workers.dev`-URL van Cloudflare. Een eigen domein is niet nodig.

## Zo werkt de planner

- Beide gebruikers zien dezelfde items. De site haalt elke 12 seconden wijzigingen op en ook wanneer je weer naar het tabblad gaat.
- Foto's worden in R2 opgeslagen, nooit openbaar als anonieme bucket. Ook ophalen van foto's vereist de inloggegevens.
- D1 slaat alle afspraken centraal op. Bij gelijktijdig bewerken ontvangt de tweede gebruiker een waarschuwing; dan wordt de laatste online versie geladen zodat wijzigingen niet stilzwijgend worden overschreven.
- Er is één **gezamenlijke** toegangscode; dit is nog geen systeem met persoonlijke accounts.
- De app heeft een JSON-back-upknop. Maak een back-up voordat je een bestaande lokale planning wilt overzetten. De standaarditems zijn gebaseerd op de oorspronkelijke Excel; lokale wijzigingen verschijnen niet automatisch in deze online variant.

## Veiligheid en kosten

- Zet deze repository op **privé** vanwege de adressen in de oorspronkelijke items.
- Bewaar de `PLANNER_PASSWORD` alleen als Cloudflare Secret; zet hem niet in de HTML, GitHub of `wrangler.toml`.
- Je gebruikt D1, R2 en Workers. Cloudflare kan afhankelijk van je abonnement/gebruik kosten rekenen. Controleer hun actuele tarieven en R2-voorwaarden; voor weinig gebruik kan het binnen gratis limieten vallen.
- Basic Auth wordt via HTTPS door Cloudflare afgehandeld. Gebruik geen zwak wachtwoord en deel het niet publiek.
- Voor echte individuele logins/gebruikersbeheer kan later Cloudflare Access worden toegevoegd.

## Ontwikkeling

`npm run dev` start een lokale ontwikkelserver. Voor D1 en R2 moet je de bindings lokaal beschikbaar hebben via Wrangler. Gebruik altijd de remote migratie op je echte D1 vóór publicatie.
