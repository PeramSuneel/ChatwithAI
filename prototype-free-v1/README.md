# ChatwithAI — Free-first prototype

This is an isolated prototype at `/prototype-free-v1/`. It does not replace the existing site.

## What works
- One prompt box and one Send action.
- Gemini API requests using a Google AI Studio key entered by the visitor.
- Gemini follow-up context is kept in JavaScript memory for the current tab only.
- Reset Gemini conversation and clear the API key.
- Responsive two-panel layout.
- ChatGPT panel accurately explains why the ChatGPT Free subscription cannot be used as free API access and links to chatgpt.com.

## Cost and security
- No API key is embedded in source code or sent to a ChatwithAI server.
- The Gemini key is held in memory only, not localStorage/sessionStorage, and is cleared when the tab closes.
- Requests go directly from the browser to Google's Gemini API.
- This does not guarantee free Gemini usage. Google determines whether a project is eligible for its free tier and applies quotas. Use only a project that AI Studio explicitly shows as Free Tier and do not enable Cloud Billing. If the API rejects the key or free-tier access, the app reports the error and does not fall back to a paid route.
- A browser-only app cannot keep a key secret from the person using that browser. Do not share the key or use this approach for a public multi-user service.

## Preview
Open `prototype-free-v1/index.html` locally in a browser, or enable a preview deployment for this branch. GitHub Pages deployment is intentionally not changed by this prototype branch.

## Known limitation
ChatGPT's consumer website does not expose its conversation interface for secure embedding or automatic response capture. OpenAI API usage is separate from a ChatGPT Free subscription and is not enabled in this free-first prototype.
