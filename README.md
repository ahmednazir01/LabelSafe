# LabelSafe

A website that checks a food label against the people you shop for. It is plain HTML, CSS and JavaScript: nothing to install or build.

To use the camera on a phone, the site must be on an HTTPS address. The typed barcode, photo and demo products always work.

## Quick demo
1. Choose **Try a demo profile**. It adds Ama (peanut allergy), Kofi (high blood pressure) and Esi (milk allergy, coeliac disease).
2. Open **Smooth Groundnut Paste** from the Scan screen: high risk for Ama, no risks found for Kofi.
3. Tap an ingredient, then look at the better options.
4. Open **Pain Relief Tablets** to see how it handles something that isn't food.

`barcodes.html` has every demo barcode ready to print and scan.

## What is where
| File | What it does |
| --- | --- |
| `index.html` | The page frame: top bar, navigation and a space for each screen |
| `css/style.css` | Colours, type and layout. Colours are listed at the top |
| `js/products.js` | The 30 foods and one medicine |
| `js/ingredients.js` | A short explanation of each ingredient |
| `js/logic.js` | Risk checks, score, search and better options |
| `js/art.js` | Icons and product drawings |
| `js/screens.js` | One function for each screen |
| `js/scanner.js` | Camera and photo scanning |
| `js/app.js` | Saved profiles, moving between screens and buttons |

## About the data
Brands are invented and all values are samples. The barcodes start with 2, a range kept for in-store use, so they should not match real packs. Do not use LabelSafe for real food choices.

## Credits
Barcode reading: ZXing (licence in `js/vendor`). Typeface: Inter (licence in `assets`).
