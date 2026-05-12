# GTO Preflop Trainer Webapp

This is a static browser-based training app for preflop Texas Hold'em situations.

## Files
- `index.html` — main app UI
- `styles.css` — styling
- `app.js` — app logic
- `preflop-ranges.schema.json` — JSON schema for the dataset
- `rag-prompt.txt` — prompt template for a RAG agent to generate the dataset
- `preflop-ranges.example.json` — example dataset structure

## How to use
1. Open `index.html` in a browser.
2. If you use a local web server, the app will attempt to auto-load `preflop-ranges.json`.
3. If auto-load fails, choose your JSON file with the file input.
4. The flash-card will display a position, situation, and hole cards automatically.
5. Click an action button to see whether the source labels it `correct` or `mistake`.

## Notes
- The app intentionally does not support limping.
- Raise sizing is treated as fixed per the situation.
- The app loads your JSON data automatically if it is available as `preflop-ranges.json`.
- If the dataset is incompatible, the app attempts to normalize missing metadata and still use entries when possible.
- This dataset format is ranges-only: it does not include per-hand EV values.

## Dataset format
Use `preflop-ranges.schema.json` to validate the JSON structure.
`preflop-ranges.sample.json` shows a minimal sample dataset structure.
