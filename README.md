# BhuMitra 360 · Bihar

Find Bihar village codes, public notices, selected plot references and Patna High Court decision dates. Scan a document, review the extracted fields and follow up on the official portals in Hindi or English.

## Try a search

- Select Gaya and enter plot 1132 to find a published court reference. Compare the original document with your mauja, survey and khata.
- Select Patna and enter Sarhan to find a district notice. This is a location match only.
- Use **Court case** for a full Patna High Court CNR, or **Analyse court order** for a PDF, image or pasted order. Passages include page numbers and flags for possible requests or refusals. They are text matches, not a finding on the law or current case status.
- Use **Scan document** on a printed record. PDF.js 5.6.205 reads embedded text. Image pages use Tesseract.js 7.0.0 neural OCR. Verify names, digits, units and dates. For longer PDFs, change the first page and repeat. Each pass reads up to 12 pages.

## Public sources and limits

The 31 December 2026 snapshot has the following coverage.

- 48,927 village directory entries from the Local Government Directory (LGD), Government of India. [Published export](https://github.com/vanga/india-local-government-directory/tree/d43ab199f27e472f64f88d291a7cf9511aa899ed) generated 25 May 2026. This subset retains English place names and LGD village codes. A village entry is not a boundary or title record.
- [Indian High Court Judgments](https://registry.opendata.aws/indian-high-court-judgments/) by Dattam Labs, accessed 31 December 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Filtered to Patna, 2024–26. Withheld cases excluded. Contains 335,814 distinct CNRs with 336,015 decision-date pairs through 24 December 2026. Coverage is incomplete and includes all case types. No party names, orders or pending status are copied.
- Selected land-related metadata from 107 district notices and 14 Patna High Court judgments. Each entry links to its source in `docs/references.json`. An old notice may have expired. A plot reference may appear only in an argument or request. Absence from this selection says nothing about other records.

Run `node --test tools/test.cjs` from the project root. The read-only public index workflow generates a reviewable artifact from published metadata. To refresh, run it manually, inspect the artifact, extract it, then use `python tools/pack.py PATH_TO_EXTRACTED_ARTIFACT`. Verify exclusions, update totals and dates, and review changes before publishing. The notice list is maintained separately.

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
| `docs/analysis.js`, `docs/scan.js` | Extraction, OCR and court passage review |
| `docs/lookup.js`, `docs/data/` | Local public index retrieval |
| `tools/sync-site.mjs` | Compare or copy the web files between checkouts |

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

Searches automatically retrieve local snapshot matches. Current Jamabandi, mutation, names, registry details and case status still require official portals. No automated login, CAPTCHA handling or restricted record access.

Document processing is in the browser. PDF and OCR libraries and models load from jsDelivr when required. Files are not submitted to these servers. Only reviewed fields, selected excerpts, notes and status choices are saved when requested. Saved reports use local browser storage for the current website address. They do not sync to GitHub or across devices. Avoid storing sensitive details on shared devices or committing real land documents. This worksheet cannot establish legal title or confirm that no disputes exist.
