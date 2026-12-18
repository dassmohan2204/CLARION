# CLARION | Round 3 marking and submission checklist

**Team Phantom Coders** · Nithinvishnu V L submits once for the team. Other members do not submit separately.

## Mark allocation and evidence

These are the available marks. Judges assign the score. Page references point to the [product PDF](CLARION-Product.pdf).

| Judging area | Marks | Evidence to show | Remaining limits |
| --- | ---: | --- | --- |
| Product completeness | 25 | Pages 1–2. Paste or import a request, review source highlights, answer a question and export the updated brief in three formats. | One saved review per browser profile. |
| Three promised improvements | 20 | Pages 3 and 5. Run the labelled evaluation, import Spanish text and documents, then show the before/after review. | The benchmark uses synthetic development examples. Spanish vocabulary is limited and OCR is English-only. |
| Reliability under normal use | 20 | Page 6. Run npm run verify. Test empty and malformed inputs, cancellation, recovery, refresh, repeated download and Northstar Studio. | Successful Grok responses are simulated. OCR tests use a generated image. |
| Usability and real-world fit | 20 | Pages 1–2. Demonstrate the default rules path, keyboard controls, evidence links, question priority, updated answers and the engine badge. | The 390 px check uses an Edge viewport. A physical phone and a first-time user trial would give stronger evidence. |
| Documentation and roadmap | 15 | [README](../README.md), page 4 architecture, page 6 test details and page 7 roadmap with owners and milestones. | Confirm access to the submitted version from outside the team. |
| **Total available** | **100** | | |

## Exactly three Round 2 commitments

- [x] **Labelled evaluation.** [40 requests](../evaluation/dataset.js), 242 expected fields, six categories and [precision, recall and F1](evaluation.json). The original 30 examples remain unchanged. The 10 additional examples were used to improve the engine.
- [x] **Languages and documents.** English and Spanish text, DOCX body extraction, ordered PDF pages, OCR preprocessing, confidence filtering and page warnings.
- [x] **Client answers and brief evolution.** Save an uncertain answer, update it, compare against the original, reload, reopen and export.

## Reproducible review

1. Follow [Getting started](../README.md#getting-started) with Node.js 24. Run npm ci and npm run verify with Edge installed. The release check covers 103 tests, a production build, the evaluation and browser journeys.
2. Paste “We need a website with 4 pages.” Leave Grok off. Check that Budget is missing. Save “not sure”, then update to “$950”. Confirm the revised amount survives refresh, appears in the exported brief and disappears on reopening.
3. Try “Necesitamos un sitio web. Presupuesto de 1200 euros. Fecha límite: 15 de junio de 2027.” Select the date and check the highlighted source. Repeat with a blank request and an invalid file. Clear the saved review after testing.

## Team leader’s final checks

- [ ] Open the [production app](https://clarion-phi-neon.vercel.app) and [API health](https://clarion-phi-neon.vercel.app/api/health) in a private window. Confirm the submitted revision is live.
- [ ] Include the [team repository](https://github.com/Nithinvishnu2007/CLARION) and verify public read access. Use this as the single submission repository.
- [ ] Upload the [product PDF](CLARION-Product.pdf) and open the uploaded copy. Use the [text version](CLARION-Product.md) for separate fields covering features, implementation, improvements, testing and roadmap.
- [ ] Check the official deadline and time zone. Submit all items together and save the receipt.
