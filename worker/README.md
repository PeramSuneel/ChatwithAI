# ChatwithAI API Worker

This Cloudflare Worker is the server-side boundary for provider integrations.

## Current status

The API shell validates requests and reports provider configuration status. It deliberately does not generate sample or simulated answers. Real provider adapters are the next stage.

## Local setup

```bash
npm install
npx wrangler dev
```

Create an untracked `.dev.vars` file in this directory and add provider keys there. Do not commit it.

## Configure secrets

From this directory, run:

```bash
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put XAI_API_KEY
```

Enter the corresponding value when prompted. Never paste secrets into source files, GitHub issues, or chat.

## Deploy

```bash
npx wrangler deploy
```

After deployment, set the frontend's API base URL to the Worker URL. Production CORS allowlisting, rate limiting, Turnstile, provider timeouts, and usage caps must be configured before public launch.
