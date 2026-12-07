Broker logos
============
The small icon beside each broker name is the broker's own site icon, loaded directly from the broker's
official website (not copied here). The addresses are in the `brokers.logo_url` column and, until the
database tables are applied, in src/lib/data/brokers.ts.

To use a brand-kit logo instead, put the official file in this folder (for example angel-one.svg) and set
that broker's logo_url to "/brokers/angel-one.svg". Do not redraw or recolour a logo.
A logo on a new https host also needs that host added to img-src in next.config.ts.
