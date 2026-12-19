# CLARION v2 validation report

19 December 2026 · Local rule-based engine and browser application

## Outcome

All four failures from the recheck passed after the fixes.

| Case | Previous result | Verified result |
| --- | --- | --- |
| `Presupuesto: €1.500,50.` | Dropped cents | Confirmed €1,500.50 |
| `Presupuesto: 1.500,50 €.` | Unclear | Confirmed €1,500.50 |
| Confirmed budget reply | Confidence missing | 95% |
| Updated evidence | Reply missing | Original sentence and current reply preserved |

Regression tests also cover an approximate Spanish amount, English currency formatting, original source offsets, 80% tentative confidence, replacing a reply and reopening the original finding.

## Results

| Check | Result |
| --- | --- |
| Vitest | 115/115 across six files |
| Labeled benchmark | 40/40 requests, 242 fields, zero mismatches |
| Focused v2 acceptance | 19/19, previously 17/19 |
| Studio comparison | 9/9 labels in each language, 9/9 Spanish excerpts |
| Production build | Passed |
| Browser | Passed at 1366 and 390 pixels, including exports and saved answers |
| Document intake | Spanish DOCX, two-page PDF and English OCR passed |

## Reproduction

Run these commands from the project root.

```sh
npm run verify
node evaluation/validate-v2.mjs
node evaluation/spanish-studio.mjs
```

## Limits

These results describe the tested examples. Confidence percentages are fixed by the classification rules. The browser suite simulates Grok. The revision check covers the original and current reply only. Intermediate revision history remains unavailable. The build emitted a nonblocking bundle-size warning.
