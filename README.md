# BhuMitra 360 · Bihar

A Hindi and English website for looking up Bihar land records and organising the results. Start with a plot, khata, jamabandi number, raiyat name, deed or court case. The site opens official government portals and provides a checklist for recording what you find.

## Run locally

From the repository root, run the following command with Python 3 installed.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [the local website](http://127.0.0.1:8080/). No build step or API key is required. The sample report uses fictional data.

## Source

| File | Purpose |
| --- | --- |
| `docs/index.html` | Page structure and responsive styles |
| `docs/app.js` | Bilingual interface, guided search, portal directory, reports and printing |
| `docs/bihar.svg` | Village and farmland illustration |
| `tools/sync-site.mjs` | Compare or copy the three web files between checkouts |

## Publishing

[Open BhuMitra 360](https://omprakashds.github.io/Bhumitra360/)

GitHub Pages uses **Deploy from a branch** with `main` and `/docs`. Changes to the website on `main` publish automatically. Keep resource links relative so they work under the repository path.

## Optional sync with the separate private site

The private site uses a separate publishing process and keeps its web files in `dist/`.

When both checkouts are available, run these commands from the GitHub checkout with Node.js 18 or later. Replace the example path with the root of the hosting checkout.

```sh
# Compare the web files without modifying anything
node tools/sync-site.mjs check /path/to/site-checkout

# Copy changes from this repository to the hosting checkout
node tools/sync-site.mjs to-site /path/to/site-checkout

# Or copy changes from the hosting checkout back to this repository
node tools/sync-site.mjs from-site /path/to/site-checkout
```

Choose one direction after reviewing the differences. The destination must have a clean Git working tree for the three web files. Review the resulting diff, test both languages and the sample report, then commit or publish through the destination's normal process. Hosting settings remain in the hosting checkout.

## Privacy and limitations

The website does not automatically retrieve government or court records. Searches and any required verification take place on official portals. Saved reports use local browser storage for the current website address. They do not sync to GitHub or across devices. Avoid storing sensitive details on shared devices or committing real land documents. This worksheet cannot establish legal title or confirm that no disputes exist.
