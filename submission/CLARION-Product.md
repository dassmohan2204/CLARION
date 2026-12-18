# CLARION

[Application](https://clarion-phi-neon.vercel.app)

[Repository](https://github.com/Nithinvishnu2007/CLARION)

## A project brief that changes with the client’s answers

Freelancers often receive a mix of decisions, estimates and ideas in a single message. CLARION links requirements to the client’s words, identifies what still needs agreement and updates the brief as answers arrive.

![Updated website review](review.png)

## A four-page website

“We need a website with 4 pages.” The request specifies scope but leaves the budget open. After the client replies “$950”, the budget moves from Missing to Confirmed. Content, hosting and deadline remain open.

## Team Phantom Coders

Nithinvishnu V L  /  Team lead     •     Karthikheyan V  /  Frontend     •     Mohan Dass J V  /  Backend
Pari R  /  AI     •     Gopikrishna P  /  Testing     •     Dharun Nikhelesh K  /  Deployment

# From request to handoff

## 01    Bring in the request

Paste text, choose a sample, browse or drop a TXT, Markdown, PDF, DOCX, JPG, JPEG or PNG file. Inspect the extracted text and character count before submitting. Inputs are limited to one file, 10 MB and 20,000 characters.

## 02    Choose analysis

Rules are the default. Users can opt into Grok for an individual request. A badge identifies the engine used. A fallback message explains when the rules took over. Users can cancel a pending analysis.

## 03    Inspect the evidence

Review Confirmed, Unclear, Missing, Optional, Tentative and Conflict groups. Select a highlight or finding to move between the original wording and its card. Inspect supporting sentences, explanations, confidence estimates, existing resources and exclusions.

## 04    Resolve decisions

Prioritized questions focus attention on conflicts and important gaps. Save an answer, compare the original and revised finding, update an uncertain reply or reopen a decision. Review counts show confirmed items, unresolved items and evidence coverage.

## 05    Export the current brief

The brief covers overview, objectives, scope, functional, design and technical requirements, budget, timeline, resources, missing information, optional features, risks, questions and deliverables. Copy it, download Markdown or export the full report as HTML or PDF.

## 06    Return to work

The latest review survives reloads in the same browser. Editing the source resets the review. Clear saved review removes the local copy. Responsive layouts, keyboard controls, light and dark themes and motion settings support different devices.

# Three improvements delivered

## 1    Labelled requests and measurement

Thirty synthetic requests cover websites, commerce, mobile apps, branding, UI/UX and copywriting. Each has a field-level answer key. The evaluation command runs the current rules and prints category scores and mismatches. JSON output supports repeat comparisons.

## 2    Language and document support

Keyword detection selects English or Spanish vocabulary. Spanish phrases map to rule inputs while source offsets preserve the original evidence. Unrecognized language falls back to English rules. Results remain in English.

PDF.js reads up to 25 pages in order, shows progress and sends sparse pages to a shared English OCR worker. The browser scales images and adjusts grayscale and contrast. Results below 40 confidence are discarded. Page warnings flag omissions. DOCX extraction reads body paragraphs from up to 4 MB of document XML.

## 3    Client answers and brief evolution

The original analysis stays intact. Each answer is classified in its field context. The latest replies rebuild the review, questions, metrics and exports. A new project type can introduce new questions. A firm launch date can replace a tentative schedule.

## Try the same decision three ways

Start with a website request without a budget. Enter “not sure” to leave the budget unclear, “around $950” for a tentative estimate or “$950” for confirmation. Reopen the budget to return to the original state.

## Supporting fixes after Round 2

Clearer opt-in text, visible checkbox states, a fallback notice, instructions on review cards, bounded waits and repeatable browser tests support the same three commitments.

# Technical architecture

## Browser   /   React 18 and Vite

RequestInput handles paste and upload. PDF.js, Tesseract.js and fflate process documents in the browser. Files stay on the device. When the user selects Analyse, the browser sends the resulting text and consent flag to the application API.

## API   /   Node.js and Express

POST /api/analyze validates input using Zod and applies a rate limit of 20 requests per minute. Helmet sets response headers. GET /api/health reports availability and whether xAI is configured. The English OCR model is served from the application origin.

## Classification   /   server/engine.js and server/language.js

The rules identify project type, extract field observations, retain evidence positions, merge duplicates, distinguish exclusions and estimates, and add missing fields from a project-specific checklist. Classification and source coverage are shown separately.

## Optional inference   /   server/grok.js

With consent, credentials and a configured model, the server sends request text to xAI and checks structured findings against the source. Failure or a 30-second provider timeout returns rule-based findings. Credentials stay server-side.

## Revision and output   /   client/evolution.js

The browser applies field-specific rules to answers. The original request, initial review, replies and revised findings are stored in localStorage. Markdown, HTML and pdfmake exports use the revised findings. Consent is never restored.

## Deployment and data boundaries

Express serves the production build locally. Vercel configuration maps static assets and API functions to the same origin. Storage is browser-specific and accessible to anyone using that profile. Clear reviews on shared devices.

# How the rules performed

## 30 requests    /    180 labelled findings    /    2 extra predictions

A true positive requires the same request, field ID and category. A wrong category adds a false positive to the predicted class and a false negative to the expected class. Missing predictions reduce recall. Extra predictions reduce precision.

| Category | Labels | Precision | Recall | F1 |
|---|---|---|---|---|
| Confirmed | 58 | 96.7% | 100.0% | 98.3% |
| Unclear | 5 | 100.0% | 100.0% | 100.0% |
| Missing | 105 | 100.0% | 100.0% | 100.0% |
| Optional | 4 | 100.0% | 100.0% | 100.0% |
| Tentative | 4 | 100.0% | 100.0% | 100.0% |
| Conflict | 4 | 100.0% | 100.0% | 100.0% |

## What the two mismatches mean

Two copywriting requests generated an extra confirmed writing-help field. The annotation counts copywriting as the project type and does not infer a second service. The report retains both mismatches for inspection.

## How to interpret the scores

Precision measures the share of predicted findings that match the labels. Recall measures the share of labels recovered. F1 is their harmonic mean. Missing fields dominate this small synthetic set. Several categories have only four examples.

## Limits of the evidence

These are development-set scores for the rule engine. They do not measure OCR quality, live Grok accuracy or performance on unseen client work. Evidence coverage in the app measures how many findings have supporting text or confirmed replies.

## Reproduce the report

Run npm run evaluate for the table and mismatches. Run npm run --silent evaluate -- --json for the complete machine-readable report. The dataset and metric implementation are in evaluation/.

# Testing and recovery

## Fresh installation    /    87 automated tests passed

A separate temporary project copy installed dependencies from package-lock.json with npm ci. npm run check passed four Vitest suites and built the production client. The same copy ran the browser suite without a configured xAI account.

## Northstar Studio regression

Checks cover the approximate $1,500 target, budget flexibility, undecided platforms, optional booking, provisional schedule, editing scope, SEO detail and project objectives. The browser imported the text fixture and checked budget and booking.

## Browser journeys    /    Edge at 1366 and 390 pixels

Both widths passed keyboard and checkbox controls, theme changes, the rules path, provider fallback, simulated Grok success, saving a reply, refresh, reopening and clearing. PDF downloads had a valid signature. HTML and Markdown contained the revised amount. A second Markdown export succeeded.

## Document and failure cases    /    desktop

Tests imported a Spanish DOCX body fixture, two-page generated PDF, synthetic English PNG through real OCR and Northstar text. They checked empty input, invalid file types, malformed DOCX, an empty text file, cancellation, a server error and retry.

## Reliability changes

The interface blocks overlapping analyses, preserves the draft after failure and offers cancellation. Time limits cover analysis, document processing and PDF generation. Damaged JSON and unavailable storage are handled without blocking a new review.

## Coverage boundaries

Mobile checks used an Edge viewport. Live xAI calls, a public deployment, physical phones and difficult real-world scans were outside this run. Vite reports large lazy-loaded PDF bundles.

# What comes next

## Current release boundaries

Spanish support uses a limited vocabulary. OCR is English-only. The DOCX reader skips image content and headers. One browser profile retains one review. Users should check dates, mixed-language requests and low-quality scans before sharing.

## Next four weeks    /    Validate classification

The AI and testing owners will collect permissioned, anonymized requests, have two reviewers label them independently and reserve a held-out test set. Review the duplicate writing-help cases first. Publish per-class counts and scores alongside the current baseline.

## Months two and three    /    Improve document quality

Frontend and testing owners will compare Spanish OCR and alternative image preprocessing on a fixed mix of photos, scans and digital PDFs. Track word errors, unreadable pages and import time on low-memory devices before releasing a new language model.

## Following quarter    /    Review history

The team will prototype multiple locally stored briefs and dated revisions. Test recovery, deletion and export of an earlier version before considering shared workspaces. Any shared storage will require separate consent and access controls.

## Release checks

Repeat the Northstar suite, browser journeys and field evaluation before each release. Verify the public build in a private browser, test the configured provider with consent and confirm that the repository can be installed from a clean checkout.

## Run locally

Use Node.js 24. From the repository root run npm ci, then npm run dev. Open http://localhost:5173. The README includes optional provider setup, production commands and test instructions.
