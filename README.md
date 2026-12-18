# CLARION

[Open CLARION](https://clarion-phi-neon.vercel.app) · [Source repository](https://github.com/Nithinvishnu2007/CLARION)

**Turn vague requests into crystal-clear project briefs.**

Developed by **Phantom Coders**, CLARION helps freelancers and project teams turn an initial client request into a structured, evidence-backed brief. It identifies what the client has agreed to, what still needs clarification, and which questions to ask before committing to scope, budget, or delivery.

## The problem

Client requests often mix firm requirements, rough estimates, optional ideas, and missing details. A client might ask for a website, suggest a booking feature, and say they would like to launch in about a month. Treating all three statements as firm commitments can lead to inaccurate estimates and unnecessary rework.

CLARION separates these decisions and links its findings to the client's original wording so the team can review them before work begins.

## Features

- **Request intake:** Paste a client message or upload a TXT, Markdown, PDF, DOCX, JPG, JPEG, or PNG file using the file picker or drag-and-drop.
- **Document processing:** Extract text from PDFs and use English OCR for images and scanned PDF pages. File extraction runs in the browser.
- **Requirement classification:** Categorize findings as confirmed, unclear, missing, optional, tentative, or conflicting.
- **Source evidence:** Highlight the original wording behind findings and distinguish existing resources from new deliverables.
- **Clarification workflow:** Review prioritized questions and record the client's answers to resolve open decisions.
- **Structured project brief:** Organize business objectives, scope, requirements, budget, timeline, existing resources, risks, optional features, and deliverables.
- **Report downloads:** Export the full analysis as PDF or HTML, or download the project brief as Markdown.
- **Responsive interface:** Use light and dark themes, motion controls, and reduced-motion support across desktop and mobile layouts.

## How it works

**Client request → Text extraction → Requirement analysis → Evidence validation → Review and clarification → Project brief**

1. The user pastes a request or imports a file.
2. For uploaded documents, the browser extracts the text and lets the user review it.
3. The Express API analyses the request using the English and Spanish rule-based engine or optional Grok integration.
4. The review panel groups findings by classification and displays supporting text where available.
5. The user can record clarifications and download the updated analysis or brief.

Grok requires both server configuration and user consent. When enabled, CLARION sends the extracted request text to xAI and validates supporting quotations before merging Grok findings. If the Grok request fails, the rule-based engine handles the analysis.

### Classification guide

| Classification | Meaning | Example |
| --- | --- | --- |
| Confirmed | The client explicitly requested or decided it | “We need a contact form.” |
| Unclear | The topic is mentioned, but a decision or detail is still open | “We’ve heard of WordPress and Webflow.” |
| Missing | A necessary detail was not supplied | The email address that should receive contact form submissions |
| Optional | The client suggested something without committing to it | “It would be great if visitors could book a call.” |
| Tentative | The client gave an estimate or provisional target | “Ideally in about a month.” |
| Conflict | Two statements are genuinely incompatible | Two different firm launch dates for the same release |

## Technology stack

| Layer | Technologies | Purpose |
| --- | --- | --- |
| Frontend | React 18, Vite 6, JavaScript, CSS | Request editor, upload interface, review dashboard, and responsive galaxy theme |
| Backend | Node.js, Express 4, Zod 4 | API routing and request validation |
| Analysis | English rules with Spanish normalization, optional Grok through the xAI API | Requirement extraction, classification, and follow-up questions |
| Document processing | PDF.js, Tesseract.js | PDF text extraction and English OCR |
| Reporting | pdfmake, HTML, Markdown | Downloadable reports and project briefs |
| API middleware | Helmet, express-rate-limit, dotenv | HTTP headers, request rate limits, and local configuration |
| Development and testing | VS Code, Codex, npm, concurrently, Vitest, Chrome | Development workflow, automated regression tests, and browser verification |
| Deployment | Vercel and Node.js functions | Static frontend, OCR assets, and the analysis API on one domain |

## Getting started

### Prerequisites

- Node.js 24, or Node.js 22.13 and later in the 22.x release line
- npm

Clone the team repository using its HTTPS URL or extract the supplied source archive.

```powershell
git clone https://github.com/Nithinvishnu2007/CLARION.git CLARION
Set-Location CLARION
```

From the directory containing package.json, run the following in Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open **http://localhost:5173**. The local Express API defaults to port **5000**. On macOS or Linux, use `npm` in place of `npm.cmd`.

### First review

Paste “We need a website with 4 pages.” Leave Grok off and choose **Analyse request**. Open **Resolve** on the missing Budget card. Enter **$950**, save, and check that Brief evolution shows the change from missing to confirmed. Reload and export Markdown. Use **Clear saved review** to start again.

For a production check, run **npm run build** and **npm start**, then visit http://localhost:5000. If you changed PORT, use that port. If the development UI opens but analysis fails, check that both processes started and visit http://localhost:5000/api/health. Stop the development processes before starting the production server on the same port.

### Environment variables

The rule-based engine works without credentials. To customize the API port or enable Grok, create a local `.env` from `.env.example`:

```powershell
Copy-Item .env.example .env
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Local Express server port |
| `XAI_API_KEY` | Empty | Server-side xAI API credential |
| `XAI_MODEL` | Empty | xAI model ID used for analysis |

Set both xAI variables to make Grok available. Each analysis still requires the user's opt-in. Keep real credentials out of the repository and use `.env.example` as the shared setup template.

### Project commands

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start the Vite frontend and Express API |
| `npm.cmd test` | Run automated regression tests |
| `npm.cmd run build` | Build the frontend into `client/dist` |
| `npm.cmd run check` | Run tests and create the production build |
| `npm.cmd run evaluate` | Print precision, recall, F1 and mismatches by category |
| `npm.cmd run test:browser` | Build and run desktop and mobile-width browser journeys |
| `npm.cmd run verify` | Run unit and API tests, build, evaluate and run Edge journeys |
| `npm.cmd run report` | Rebuild product PDF, Markdown and evaluation JSON |
| `npm.cmd start` | Serve the production build and API after building |

## API reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Checks API availability and reports whether Grok is configured |
| `POST` | `/api/analyze` | Analyses the request text and returns the engine name and findings |
| `GET` | `/api/ocr/eng.traineddata.gz` | Serves the English OCR model used by the browser |

Example body for `POST /api/analyze`:

```json
{
  "text": "We need a four-page website with a contact form. Booking would be nice.",
  "consent": false
}
```

`consent` is optional and defaults to `false`. Requests support up to **20,000 characters**. Uploaded files have a **10 MB** limit, and PDFs can contain up to **25 pages**.

## Project structure

```text
CLARION/
├── api/                     # Vercel health and analysis entry points
├── client/                  # React UI, assets, imports, and reports
│   ├── main.jsx             # Application and workspace
│   ├── RequestInput.jsx     # Request editor and upload controls
│   ├── RequirementReview.jsx # Findings, metrics, and clarification UI
│   ├── documents/           # PDF, OCR, DOCX and text intake
│   ├── reports/             # Brief, metrics, HTML and PDF generation
│   ├── operation.js         # Time limits for asynchronous jobs
│   └── evolution.js         # Reply classification and saved state validation
├── server/
│   ├── app.js               # Shared Express API
│   ├── index.js             # Local server entry point
│   ├── language.js          # Spanish vocabulary and source offset mapping
│   ├── engine.js            # Rule-based analysis
│   └── grok.js              # Optional xAI integration and validation
├── evaluation/              # Labelled requests and precision, recall and F1
├── submission/              # Product report, evaluation and roadmap
├── tests/                   # Regression tests and request fixtures
├── .env.example             # Environment variable template
├── .gitignore               # Excludes local secrets and generated files
├── package.json             # Scripts and dependencies
├── vercel.json              # Vercel build, function, and routing settings
└── README.md
```

## Round 3

Run **npm run evaluate** to compare the local rules against 40 synthetic requests in evaluation/dataset.js. Run **npm run --silent evaluate -- --json** for machine-readable output. No API key or server is required.

The first 30 examples form the original baseline. Ten additional cases exercise exclusions, Spanish dates, contradictory prices and other edge cases. The current rules matched 242 labelled fields across all 40 requests. The labels were used while improving the rules, so this is regression evidence. See [evaluation JSON](submission/evaluation.json) for counts by class and [the marking checklist](submission/Checklist.md) for evidence by rubric area.

Each sample starts with the missing fields required for its project type. Explicit labels override those defaults. Copywriting as a project type alone does not count as a separate editing service. Matching uses request, field ID and category. An incorrect category counts as a false positive for the prediction and a false negative for the expected category. Extra and omitted fields count too. Undefined ratios score zero. These examples measure field classification only. They are a small development set with few rare cases, so scores cannot establish accuracy on unseen requests.

- Paste English or Spanish text, for example “Necesitamos un sitio web con 5 páginas. Presupuesto de $900.” Language detection uses project keywords. Spanish support covers common project phrases, with English output and original source highlights. Unrecognized text falls back to English rules. Review dates, idioms and mixed languages manually.
- Upload a DOCX to extract body paragraphs (up to 4 MB of uncompressed XML). Headers, images and formatting are skipped. PDF imports show page progress and use English OCR for scans and pages with only numeric or sparse text. Images are scaled and contrast-adjusted. OCR results below 40 confidence are discarded. Check any flagged pages and review the extracted text before analysis.
- Open **Resolve**, enter one answer per question and choose **Save and re-analyse**. Replies are classified locally using field context even after an initial Grok analysis. A direct answer replaces the earlier decision. Estimates and uncertain replies can stay open. Review **Brief evolution**, update a reply or **Reopen** to undo it. Export the current brief as Markdown, HTML or PDF.
- The latest original request, initial findings, saved replies and revised findings persist in this browser's local storage. Reloading recomputes revisions from the saved baseline. Consent and drafts are not saved. Use **Clear saved review** on shared devices. Editing the original resets the review.

## Testing and verification

Run **npm run test:browser** with Microsoft Edge installed (or set BROWSER_CHANNEL to chrome for Google Chrome). Playwright builds the app and tests desktop and mobile widths on a temporary local server. It uses real rule-based analysis and fallback, simulates Grok success, and checks saved replies after reload. No xAI key is needed.

The Round 3 clean install passed **103 automated tests across five suites**, a production build and the Edge journeys at 1366 and 390 pixels. Desktop intake tests cover empty and invalid uploads, a Spanish DOCX fixture, a generated two-page PDF, a synthetic PNG with real English OCR, the Northstar text fixture, cancellation and a failed request. Both widths check all three downloads, repeated Markdown export and reopening after refresh.

The Northstar regression verifies that CLARION:

- Records **$1,500 as the approximate planning target** and tracks budget flexibility separately.
- Leaves WordPress and Webflow as undecided platform options.
- Classifies booking as optional and the one-month timeline as tentative.
- Separates requested editing from an unresolved full writing scope.
- Confirms the basic search visibility goal while keeping detailed SEO scope open.
- Extracts the business objectives of refreshing the outdated website and generating more enquiries.


**Evidence coverage** measures how many findings have supporting text or documented replies. **Classification accuracy** requires comparison against verified expected results.

## Deploy to Vercel

1. Import the repository into Vercel. Set the project root to the folder containing `vercel.json` and select **Node.js 24**.
2. The configuration runs `npm run build` and publishes `client/dist`. The API runs through Vercel Node.js functions, and the English OCR model is served as a static asset.
3. If you want Grok enabled, set `XAI_API_KEY` and `XAI_MODEL` in the Vercel project’s environment settings for the intended Preview and Production environments.
4. Open the preview deployment and check `/api/health`. Confirm that `ok` is `true` and that the `grok` flag matches your configuration.
5. Analyse a sample request, upload a PDF and an image, and download a report before promoting the preview to production.

Verify the production release after each push. A successful health response with `grok: false` means the rules are available and optional xAI is unconfigured. No live provider call is part of the automated tests.

## Team Phantom Coders

| Team member | Role | Responsibilities |
| --- | --- | --- |
| **Nithinvishnu V L** | Team Lead | Project planning, team coordination, milestones, and demo preparation |
| **Karthikheyan V** | Frontend Developer | React and Vite interface, galaxy theme, file uploads, and review dashboard using VS Code and Codex |
| **Mohan Dass J V** | Backend Developer | Node.js and Express API, request validation, and frontend integration |
| **Pari R** | AI Developer | Requirement classification, Grok integration, source evidence validation, and follow-up questions |
| **Gopikrishna P** | Tester | Vitest regression coverage, Northstar Studio checks, and Chrome verification |
| **Dharun Nikhelesh K** | Deployer | Vercel deployment setup, build configuration, and environment settings |

## Limitations and future work

The English and Spanish rule-based engine can miss unfamiliar phrasing or complex context. OCR quality depends on the scan or image, so users should review extracted text before analysing it.

See the [product report](submission/CLARION-Product.pdf) or [text version](submission/CLARION-Product.md) for the full feature list, architecture, testing boundaries and roadmap. Planned work covers independent labels, multilingual OCR benchmarks and dated revisions. Run **npm run report** from the root to rebuild the report and evaluation JSON. Review the included screenshot and test counts when preparing a later release. Never commit .env, node_modules, client/dist or local source archives.

## License

CLARION is released under the [MIT License](LICENSE).

## Conclusion

CLARION gives freelancers and clients a shared brief they can review before work begins. By preserving the client’s wording and making open decisions visible, it helps teams agree on what to deliver, what to clarify, and what to leave optional.
