# ChatwithAI

**One prompt. Automatic AI responses. One page.**

ChatwithAI is a browser-based AI comparison workspace. In the free-only configuration, automatic API responses are enabled for Google Gemini using the Gemini Developer API free tier. ChatGPT, Claude, and Grok remain visible but disabled because their official APIs do not offer a generally available free tier for this setup.

## Current free-only capability

- One prompt is sent to Gemini and its response appears automatically in the Gemini panel.
- Gemini conversation context is kept separate and stored in this browser.
- Four provider panels remain visible. Paid-only providers are clearly marked unavailable and receive no requests.
- Dark and light themes are supported and saved locally.
- API keys are stored as Cloudflare Worker secrets, never in frontend code or this repository.
- No provider website tabs, manual copy/paste, database, or ChatwithAI account are required.

## Architecture

- Frontend: Vite + React, hosted on GitHub Pages.
- Backend: Cloudflare Worker on the Cloudflare Workers Free plan.
- Model: `gemini-2.5-flash-lite`, selected because Google's current pricing documentation lists free input and output tokens on the free tier.
- Secret: `GEMINI_API_KEY`, stored as a Worker secret.

## Setup (do not enable billing)

### 1. Create a Gemini API key

1. Open [Google AI Studio](https://aistudio.google.com/).
2. Create or select a project eligible for the Gemini API free tier.
3. Create an API key.
4. **Do not attach a Cloud Billing account or upgrade the project to a paid tier.**
5. Keep the key private. Never paste it into ChatwithAI's browser settings or commit it to GitHub.

Google's free tier has model-specific rate limits and availability. Free-tier content may be used by Google to improve its products; do not submit sensitive or confidential information. Check the current [Gemini API pricing and data terms](https://ai.google.dev/gemini-api/docs/pricing) before use.

### 2. Deploy the Worker on Cloudflare Free

1. Create/sign in to a Cloudflare account and remain on the **Workers Free** plan.
2. Install Node.js and Wrangler locally if not already installed.
3. From this repository folder, run:

```bash
npm install
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

4. When prompted for the secret, paste the Gemini API key into the terminal prompt. Do not put it in a file.
5. Copy the deployed Worker URL (for example, `https://chatwithai-free-gemini.<your-subdomain>.workers.dev`).

**Cost guard:** Do not select Workers Paid, add paid Cloudflare products, attach Google Cloud Billing, or enable any paid Gemini model. The Worker is designed for the Free plan and uses a fixed free-tier model. Free quotas can be exhausted, in which case requests should fail rather than upgrade automatically.

### 3. Connect the website

1. Open ChatwithAI.
2. Click the settings (gear) icon.
3. Paste the deployed Worker URL into the Cloudflare Worker URL field.
4. Send a prompt with Gemini selected.

The Worker URL is saved in localStorage on that browser. The Gemini API key stays in Cloudflare Worker secrets.

## Security notes

- The Worker checks the browser Origin and only allows the production GitHub Pages origin and local Vite development origins.
- CORS is not authentication: a technically capable person can call a public Worker outside a browser. Before broad public use, add a Cloudflare Turnstile challenge and/or another abuse-control layer. Do not rely on CORS alone to protect free API quota.
- Keep the Google project on the free tier with no billing account attached. If Google changes its free-tier policy or availability, stop using the endpoint until reviewed.
- Do not use this free-tier integration for confidential or sensitive prompts.

## Local development

```bash
npm install
npm run dev
```

The frontend can be previewed without a Worker, but automatic Gemini responses require a configured Worker URL and its secret.

## Deployment status

The Cloudflare Worker is source code only until you explicitly deploy it. This repository change does not create a Cloudflare resource, configure billing, upload a secret, or deploy the Worker. The GitHub Pages site is not changed by this feature branch.

## Provider availability

| Provider | Free-only status |
|---|---|
| Gemini | Enabled with eligible Gemini API free-tier model and limits |
| ChatGPT | Disabled; API credits require an eligible Pro or Business benefit or paid API balance |
| Claude | Disabled; no general free API tier |
| Grok | Disabled; usage-based API |

Provider pricing and free-tier eligibility can change. Check official provider documentation before enabling any additional integration.

## License

To be decided by the repository owner.
