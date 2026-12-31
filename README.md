# BhuMitra 360 · Bihar

Find Bihar revenue maujas, public notices, selected plot references and Patna High Court decision dates. Scan a document, review the extracted fields and follow up on the official portals in Hindi or English.

## Official Bihar services

Use **Choose revenue mauja** on the plot or raiyat tab. Filter by district, subdivision and anchal, then select a Hindi mauja name and revenue thana number. Hindi and English digits work. Typing a Roman spelling suggests similar Hindi names. Choose a row explicitly to use the published spelling. Check similarly named rows carefully. You can enter missing locations manually. The earlier village-code directory has been removed.

- [Bihar Bhumi](https://emutation.bihar.gov.in/biharBhumireport/ViewJamabandi) displays its Jamabandi form inside BhuMitra. Select the district and anchal, click Proceed, choose halka and mauja, pick a search type and enter the security code in that same official form.
- [RoR Bihar](https://land.bihar.gov.in/Ror2025/ViewRor.aspx) displays the Apna Khata form. Compare the mauja and revenue thana in its table.
- [BhuNaksha](https://bhunaksha.bihar.gov.in/index.jsp) opens separately because the map blocks embedding. Use the checklist and copy the plot number across. Confirm the survey and sheet in the official map.

Tap a value above a form to copy it. Government forms keep their own session while switching tabs inside the viewer. The GitHub Pages site cannot directly read a cross-origin government form. BhuMitra does not request, store or relay security codes. If the form is blocked or a browser restricts third-party cookies, open the official site in a new tab and complete verification there. Closing the viewer discards the displayed forms and map checklist. A report saves your own notes only when requested.

## Import Jamabandi results

1. On a desktop, [download the BhuMitra add-on](https://omprakashds.github.io/Bhumitra360/bhumitra-jamabandi.zip) and unzip it. Review the contents before installation. This is a locally loaded extension and is not distributed via the Chrome Web Store.
2. In Chrome open `chrome://extensions` or in Edge open `edge://extensions`. Enable Developer mode and click **Load unpacked**. Select the extracted folder containing `manifest.json`. Keep this folder on the computer. Reload BhuMitra.
3. [Open Bihar Bhumi in BhuMitra](https://omprakashds.github.io/Bhumitra360/?service=bhumi). Check for **Auto transfer on**. Search manually in the embedded form, including the security code. The results panel automatically shows up to 100 recognised rows on the visible page. It refreshes when the table changes. Use **Pause** to stop. Separate government tabs, hidden rows, other portals and full record popups are outside its scope.
4. Compare the selected mauja, thana, raiyat and identifiers. The list may omit location or plot details. Choose **Add to report** on the correct row. Conflicting fields block the merge. Use a new report for another property. Check the result against the full government register before using **Save on device**.

On a phone or without the add-on, copy the table with column headings and choose **Paste results**. Paste tab-separated columns, or paste a single record with one labelled field per line, for example `Jamabandi No. : 0019` and `Khata No. : 73` on separate lines. Do not paste a search form, security code or sensitive identification details. An unrecognised table leaves the report unchanged.

The add-on uses a Manifest V3 content script limited to the official Jamabandi page embedded inside the BhuMitra origin. It transfers allowlisted result cells via browser messages. It has no background process, storage or network requests. It does not read form values or automate verification. It keeps no copy of the transfer. The viewer retains rows in memory until it closes. Saving a report can store a selected raiyat name and record identifiers in this browser. A transfer does not verify identity or title.

The downloadable package includes `extension/manifest.json`, `extension/bridge.js` and `docs/jamabandi.js`. Rebuild it using `python tools/pack-jamabandi.py` after changes. CI checks the package against source and tests its operation with a synthetic cross-origin results page in an isolated Chromium profile. The test sends no queries to Bihar Bhumi. If Bihar Bhumi changes table headings or navigation, review an anonymised layout and update the parser tests.

## Try a search

- Select Bhagalpur → भागलपुर → नाथनगर [011] and look up इंगलिश. Compare thana numbers 0361, 0362 and 0363.

- Try Rohtas, type Narayanpur and enter revenue thana 427. Choose नारायणपुर in सूर्यपुरा [015], बिक्रमगंज. Its printed number stays 0427.
- Select Gaya and enter plot 1132 to find a published court reference. Compare the original document with your mauja, survey and khata.
- Select Patna and enter Sarhan to find a district notice. This is a location match only.
- Use **Court case** for a full Patna High Court CNR, or **Analyse court order** for a PDF, image or pasted order. Passages include page numbers and flags for possible requests or refusals. They are text matches, not a finding on the law or current case status.
- Use **Scan document** on a printed record. PDF.js 5.6.205 reads embedded text. Image pages use Tesseract.js 7.0.0 neural OCR. Verify names, digits, units and dates. For longer PDFs, change the first page and repeat. Each pass reads up to 12 pages.

## Public sources and limits

The 31 December 2026 snapshot has the following coverage.

- 42,818 revenue entries across 520 anchal listings in 38 districts from the [RoR Bihar public location selector](https://land.bihar.gov.in/Ror2025/ViewRor.aspx). This is a partial snapshot. The names and thana numbers are preserved as published. No khata contents, personal details, plot ownership or boundaries are included. Look up missing locations on RoR. The separate notice and judgment selection uses English place names. A Hindi search may miss these references.
- [Indian High Court Judgments](https://registry.opendata.aws/indian-high-court-judgments/) by Dattam Labs, accessed 31 December 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Filtered to Patna, 2024–26. Withheld cases excluded. Contains 335,814 distinct CNRs with 336,015 decision-date pairs through 24 December 2026. Coverage is incomplete and includes all case types. No party names, orders or pending status are copied.
- Selected land-related metadata from 107 district notices and 14 Patna High Court judgments. Each entry links to its source in `docs/references.json`. An old notice may have expired. A plot reference may appear only in an argument or request. Absence from this selection says nothing about other records.

### Refresh and verify

Run the manual revenue workflow to read the public location dropdowns and mauja table. The reader stops if it encounters a verification requirement and excludes circles without a usable table. Review the artifact and any missing circles before replacing the snapshot. Use `python tools/pack-revenue.py PATH_TO_MAUJA_JSON` to package one or more reviewed exports. Overlapping circles must agree. Update totals and tests for intentional coverage changes.

Run `node --test tools/test.cjs` from the project root. The workflow also runs browser checks on the local static files at 320, 390 and 1280 px with external requests blocked. The read-only court index workflow generates a reviewable artifact from published metadata. To refresh, run it manually, inspect the artifact, extract it, then use `python tools/pack.py PATH_TO_EXTRACTED_ARTIFACT`. Verify exclusions, update totals and dates, and review changes before publishing. The notice list is maintained separately.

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
| `docs/lookup.js`, `docs/revenue.js`, `docs/data/` | Local public index retrieval |
| `docs/official.html`, `docs/official.js` | Official service viewer and map checklist |
| `tools/sync-site.mjs` | Compare or copy the web files between checkouts |

The included Noto Sans Devanagari web font uses the [SIL Open Font License](docs/OFL.txt).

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

Choose one direction after reviewing the differences. The destination must have a clean Git working tree for the web files. Review the resulting diff, test both languages and the sample report, then commit or publish through the destination's normal process. Hosting settings remain in the hosting checkout.

## Privacy and limitations

Searches automatically retrieve local snapshot matches. Current Jamabandi, khata, mutation, names, registry details and case status still require official portal searches. No automated login, CAPTCHA handling or restricted record access.

Document processing is in the browser. PDF and OCR libraries and models load from jsDelivr when required. Files are not submitted to these servers. Only reviewed fields, selected excerpts, notes and status choices are saved when requested. Saved reports use local browser storage for the current website address. They do not sync to GitHub or across devices. Avoid storing sensitive details on shared devices or committing real land documents. This worksheet cannot establish legal title or confirm that no disputes exist.
