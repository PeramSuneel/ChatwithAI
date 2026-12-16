# ChatwithAI

**One Prompt. Four AI Brains. Four Perspectives.**

ChatwithAI is a browser-only workspace for comparing answers from ChatGPT, Google Gemini, Anthropic Claude, and xAI Grok.

## How it works

1. Enter your question in ChatwithAI.
2. Open each AI website using its button. ChatwithAI copies the same prompt to your clipboard.
3. Paste and submit the prompt on that AI provider's website using your own account.
4. Copy the answer from the provider and paste it into its matching panel in ChatwithAI.
5. Compare all four answers side by side.

## Important design choices

- No API keys or API billing.
- No backend, Cloudflare Worker, or database.
- No account linking or passwords collected by ChatwithAI.
- Provider websites handle their own sign-in, usage limits, and terms.
- Answers are pasted by the user; ChatwithAI does not scrape other tabs or access provider sessions.
- Answers stay in the current browser page state and are not uploaded to a ChatwithAI server. Refreshing or closing the page clears them.

## Local development

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

Create a production build:

```bash
npm run build
npm run preview
```

## Deployment

This is a static Vite site. It can be hosted on GitHub Pages, Cloudflare Pages, or any static web host. No server-side secrets or environment variables are required.

## Browser limitations

A website cannot normally read content from other websites' tabs or reuse their signed-in sessions. This project intentionally uses official provider website links and user-mediated copy/paste instead of automating or scraping private chats.

## License

To be decided by the repository owner.
