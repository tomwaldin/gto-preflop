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
2. Load a preflop ranges JSON file using the file input.
3. Select your position, situation, and hole cards.
4. Click one of the available actions to display the range and correctness label.

## Notes
- The app intentionally does not support limping.
- Raise sizing is treated as fixed (2.5bb or 3-bet) per the situation.
- The app only shows data from the loaded JSON file; it does not infer ranges.
- This dataset format is ranges-only: it does not include per-hand EV values.

## Dataset format
Use `preflop-ranges.schema.json` to validate the JSON structure.
`preflop-ranges.example.json` shows a minimal example of a ranges-only dataset with source provenance and coverage metadata.
