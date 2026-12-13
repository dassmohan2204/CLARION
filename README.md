# CLARION

CLARION turns freelance client requests into structured project briefs. It separates confirmed, unclear, missing, optional, tentative, and conflicting requirements, links findings to the source wording, and suggests questions for unresolved decisions. Built by **Phantom Coders**.

## Run locally

Use Node.js 24 or Node.js 22.13 and later in the 22.x line. From the project root in PowerShell:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [CLARION](http://localhost:5173). The analysis API defaults to port 5000. Create a local `.env` from `.env.example` if you want to change the port or enable Grok. Set `XAI_API_KEY` and `XAI_MODEL` together. Grok runs only when the client chooses to send the request, and CLARION falls back to its rule-based engine if Grok is unavailable.

```powershell
npm.cmd run check   # Run tests and build production assets
npm.cmd start       # Serve the production build and API on port 5000
```

## Project layout

| Path | Purpose |
| --- | --- |
| `client/` | React interface, file imports, structured briefs, and exports |
| `server/app.js` | Shared Express health and analysis routes |
| `server/index.js` | Local Node entry point for the API, web assets, and OCR data |
| `server/engine.js`, `server/grok.js` | Context-aware English rules and evidence-validated Grok integration |
| `api/` | Vercel function entry points for the same health and analysis routes |
| `tests/` | Regression tests and request fixtures, including Northstar Studio |

## Deploy to Vercel

1. Import the repository with the project root set to the directory containing `vercel.json`. Use Node.js 24 in the project settings. The configuration runs `npm run build` and publishes `client/dist`.
2. To enable Grok, add `XAI_API_KEY` and `XAI_MODEL` under **Settings → Environment Variables** for the deployment environments you intend to use. Keep the key server-side. Vercel routes API requests on the same domain, so a separate backend URL or port setting is unnecessary.
3. Deploy a preview and open `/api/health`. Expect `ok: true`, and check that the `grok` flag matches your configuration. In the app, analyse a sample request, upload a PDF and an image, and download a PDF report before promoting the preview to production.

Vercel serves the frontend and English OCR model as static assets and runs the shared analysis API as Node.js functions. [Vercel's Vite guide](https://vercel.com/docs/frameworks/frontend/vite) · [Environment variables](https://vercel.com/docs/environment-variables)

## Project conclusion

CLARION takes a client request from initial intake to an evidence-backed brief. It supports TXT, Markdown, PDF, JPG, JPEG, and PNG imports, English OCR for scans, and PDF, HTML, and Markdown exports. The Northstar Studio regression covers the distinction between a confirmed budget target, flexible spending, an optional booking feature, and a tentative launch window. Evidence coverage measures traceability. Classification accuracy requires comparison with labelled examples.
