Broker logos
============
The small icon beside each broker name is the broker's own site icon.

  angel-one.png  in this folder (from https://www.angelone.in/favicon.ico, 7 Dec 2026)
  lemonn.png     in this folder (from https://lemonn.co.in/favicon.ico, scaled to 256px, 7 Dec 2026)
  Upstox, Dhan   loaded live from the broker's own website (address in brokers.logo_url)

The addresses are in the `brokers.logo_url` column and, until the database tables are applied, in
src/lib/data/brokers.ts. To host another one here, add the official file (for example upstox.png) and set
that broker's logo_url to "/brokers/upstox.png". Do not redraw or recolour a logo.
A logo on a new https host needs that host added to img-src in next.config.ts.
