Copy the text below into your GitHub `README.md`.

````markdown
# CLARION

**Turn vague requests into crystal-clear project briefs.**

Developed by **Phantom Coders**, CLARION helps freelancers and project teams turn an initial client request into a structured, evidence-backed brief. It identifies what the client has agreed to, what still needs clarification, and which questions to ask before committing to scope, budget, or delivery.

## The problem

Client requests often mix firm requirements, rough estimates, optional ideas, and missing details. A client might ask for a website, suggest a booking feature, and say they would like to launch in about a month. Treating all three statements as firm commitments can lead to inaccurate estimates and unnecessary rework.

CLARION separates these decisions and links its findings to the client's original wording so the team can review them before work begins.

## Features

- **Request intake:** Paste a client message or upload a TXT, Markdown, PDF, JPG, JPEG, or PNG file using the file picker or drag-and-drop.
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
3. The Express API analyses the request using the English rule-based engine or optional Grok integration.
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
| Analysis | Context-aware English rules, optional Grok through the xAI API | Requirement extraction, classification, and follow-up questions |
| Document processing | PDF.js, Tesseract.js | PDF text extraction and English OCR |
| Reporting | pdfmake, HTML, Markdown | Downloadable reports and project briefs |
| API middleware | Helmet, express-rate-limit, dotenv | HTTP headers, request rate limits, and local configuration |
| Development and testing | VS Code, Codex, npm, concurrently, Vitest, Chrome | Development workflow, automated regression tests, and browser verification |
| Deployment | Vercel and Node.js functions | Static frontend, OCR assets, and the analysis API on one domain |

## Getting started

### Prerequisites

- Node.js 24, or Node.js 22.13 and later in the 22.x release line
- npm

From the project root, run the following in Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open **http://localhost:5173**. The local Express API defaults to port **5000**. On macOS or Linux, use `npm` in place of `npm.cmd`.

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
│   ├── request-file.js      # Document text extraction
│   └── analysis-insights.js # Brief generation and analysis metrics
├── server/
│   ├── app.js               # Shared Express API
│   ├── index.js             # Local server entry point
│   ├── engine.js            # English rule-based analysis
│   └── grok.js              # Optional xAI integration and validation
├── tests/                   # Regression tests and request fixtures
├── .env.example             # Environment variable template
├── .gitignore               # Excludes local secrets and generated files
├── package.json             # Scripts and dependencies
├── vercel.json              # Vercel build, function, and routing settings
└── README.md
```

## Testing and verification

The latest release check passed **72 automated tests** and the production build. The original two-page **Northstar Studio** PDF passed **28 checked classifications** after being uploaded and analysed through the local API in Chrome.

The Northstar regression verifies that CLARION:

- Records **$1,500 as the approximate planning target** and tracks budget flexibility separately.
- Leaves WordPress and Webflow as undecided platform options.
- Classifies booking as optional and the one-month timeline as tentative.
- Separates requested editing from an unresolved full writing scope.
- Confirms the basic search visibility goal while keeping detailed SEO scope open.
- Extracts the business objectives of refreshing the outdated website and generating more enquiries.

Browser verification also covered file uploads, clarification replies, PDF, HTML, and Markdown downloads, theme and motion controls, and responsive layouts. The release dependency audit reported zero known vulnerabilities at the time it ran.

**Evidence coverage** measures how many findings have supporting text or documented replies. **Classification accuracy** requires comparison against verified expected results.

## Deploy to Vercel

1. Import the repository into Vercel. Set the project root to the folder containing `vercel.json` and select **Node.js 24**.
2. The configuration runs `npm run build` and publishes `client/dist`. The API runs through Vercel Node.js functions, and the English OCR model is served as a static asset.
3. If you want Grok enabled, set `XAI_API_KEY` and `XAI_MODEL` in the Vercel project’s environment settings for the intended Preview and Production environments.
4. Open the preview deployment and check `/api/health`. Confirm that `ok` is `true` and that the `grok` flag matches your configuration.
5. Analyse a sample request, upload a PDF and an image, and download a report before promoting the preview to production.

The Vercel entry points passed local smoke tests. A hosted preview and live xAI request remain to be verified.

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

The English rule-based engine can miss unfamiliar phrasing or complex context. OCR quality depends on the scan or image, so users should review extracted text before analysing it.

Future work could expand the labelled evaluation dataset, add multilingual document support, and compare how requirements change across client revisions.

## License

This repository currently does not include a `LICENSE` file. Contact Phantom Coders about permission to reuse or redistribute the project source.

## Conclusion

CLARION gives freelancers and clients a shared brief they can review before work begins. By preserving the client’s wording and making open decisions visible, it helps teams agree on what to deliver, what to clarify, and what to leave optional.
````
