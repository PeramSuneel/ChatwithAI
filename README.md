# ChatwithAI

**One Prompt. Four AI Brains. Four Perspectives.**

ChatwithAI is an independent AI comparison workspace. Submit one prompt and compare separate answers from OpenAI, Google Gemini, Anthropic Claude, and xAI Grok.

## Project status

Stage 1 foundation: React + TypeScript frontend and a Cloudflare Worker API shell.

Provider integrations are not enabled yet. The interface must never display placeholder text as a genuine provider answer. A provider is only marked successful after its real API responds.

## Structure

- `src/` — React application
- `worker/` — Cloudflare Worker API
- `.dev.vars.example` — local secret names only (never real credentials)

## Requirements

- Node.js 20+
- npm
- Cloudflare account for deployment
- API credentials for each provider before live comparisons can work

## Local development

```bash
npm install
npm run dev
```

The frontend runs on Vite. During local development, configure the Worker separately:

```bash
cd worker
npm install
npm run dev
```

Set provider credentials as Worker secrets, never in frontend environment variables or committed files.

## Planned provider secrets

- `OPENAI_API_KEY`
- `GEMINI_API_KEY`
- `ANTHROPIC_API_KEY`
- `XAI_API_KEY`

See `worker/README.md` for the API setup and deployment plan.

## Security principles

- No visitor accounts or mandatory visitor API keys.
- Provider credentials stay on the server.
- No prompt/response persistence by this application.
- Validate request size and input on the server.
- Return provider-specific errors independently; one failure must not hide other results.

## Deployment

Frontend: Cloudflare Pages. API: Cloudflare Workers. Configure the frontend API base URL and Worker secrets in the respective deployment environments.

## License

To be decided by the repository owner.
