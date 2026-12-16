import { useState } from "react";
import { ArrowUp, Check, ChevronDown, ChevronUp, Clipboard, Moon, Plus, Sun, Sparkles, X } from "lucide-react";

type Provider = {
  id: string;
  name: string;
  model: string;
  mark: string;
  accent: string;
};

const providers: Provider[] = [
  { id: "openai", name: "ChatGPT", model: "OpenAI", mark: "◎", accent: "openai" },
  { id: "gemini", name: "Gemini", model: "Google", mark: "✳", accent: "gemini" },
  { id: "claude", name: "Claude", model: "Anthropic", mark: "✳", accent: "claude" },
  { id: "grok", name: "Grok", model: "xAI", mark: "𝕏", accent: "grok" }
];

type Result = { status: "idle" | "loading" | "success" | "error"; text: string; error?: string };

const emptyResults = (): Record<string, Result> =>
  Object.fromEntries(providers.map((p) => [p.id, { status: "idle", text: "" }]));

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [results, setResults] = useState<Record<string, Result>>(emptyResults);
  const [dark, setDark] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");

  async function askAll() {
    const question = prompt.trim();
    if (!question) return;
    setNotice("");
    setResults(Object.fromEntries(providers.map((p) => [p.id, { status: "loading", text: "" }])));
    try {
      const response = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: question })
      });
      const data = await response.json() as { results?: Record<string, { status: string; text?: string; error?: string }> };
      if (!response.ok || !data.results) throw new Error("The comparison service could not be reached.");
      setResults(Object.fromEntries(providers.map((p) => {
        const item = data.results?.[p.id];
        return [p.id, item?.status === "success"
          ? { status: "success", text: item.text ?? "" }
          : { status: "error", text: "", error: item?.error ?? "No response received." }];
      })));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected service error.";
      setResults(Object.fromEntries(providers.map((p) => [p.id, { status: "error", text: "", error: message }])));
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied to clipboard");
      window.setTimeout(() => setNotice(""), 1800);
    } catch {
      setNotice("Clipboard access was unavailable");
    }
  }

  function regenerate(id: string) {
    // Regeneration is intentionally not simulated. It will call the provider-specific endpoint
    // when individual regeneration is added alongside the real provider adapters.
    setResults((current) => ({ ...current, [id]: { status: "error", text: "", error: "Individual regeneration will be enabled with the provider integration stage." } }));
  }

  return (
    <main className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <a className="brand" href="/" aria-label="ChatwithAI home">
          <span className="brand-icon"><Sparkles size={19} /></span>
          <span>Chatwith<span className="brand-highlight">AI</span></span>
        </a>
        <div className="top-actions">
          <button className="quiet-button" onClick={() => { setPrompt(""); setResults(emptyResults()); setNotice(""); }}><Plus size={16} /> New chat</button>
          <button className="theme-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
          <a className="about-link" href="#about">About</a>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="pulse" /> FOUR MODELS. ONE QUESTION.</div>
        <h1>One question.<br /><span>Four AI perspectives.</span></h1>
        <p className="subtitle">Compare answers from the world's leading AI models.</p>
        <div className="composer">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void askAll(); } }}
            placeholder="Ask anything. Get four independent perspectives..."
            rows={3}
            maxLength={12000}
          />
          <div className="composer-footer">
            <span className="hint">Press Enter to ask · Shift + Enter for a new line</span>
            <div className="composer-actions">
              {prompt && <button className="clear-button" onClick={() => setPrompt("")}>Clear</button>}
              <button className="ask-button" disabled={!prompt.trim()} onClick={() => void askAll()}>Ask all AIs <ArrowUp size={16} /></button>
            </div>
          </div>
        </div>
      </section>

      <section className="results-section" aria-live="polite">
        <div className="section-heading"><span>YOUR FOUR PERSPECTIVES</span><span className="section-line" /></div>
        <div className="results-grid">
          {providers.map((provider) => {
            const result = results[provider.id];
            const isExpanded = expanded[provider.id] ?? true;
            return (
              <article className="result-card" key={provider.id}>
                <div className="card-head">
                  <div className="provider-info">
                    <span className={`provider-mark ${provider.accent}`}>{provider.mark}</span>
                    <div><h2>{provider.name}</h2><span>{provider.model}</span></div>
                  </div>
                  <span className={`status status-${result.status}`}>{result.status === "loading" ? "Thinking…" : result.status === "success" ? "Complete" : result.status === "error" ? "Unavailable" : "Ready"}</span>
                </div>
                <div className={`answer ${isExpanded ? "" : "collapsed"}`}>
                  {result.status === "idle" && <div className="empty-state"><span className="empty-sparkle">{provider.mark}</span><p>Your {provider.name} response will appear here.</p></div>}
                  {result.status === "loading" && <div className="loading-state"><span /><span /><span /><p>Waiting for {provider.name}…</p></div>}
                  {result.status === "success" && <p className="answer-text">{result.text}</p>}
                  {result.status === "error" && <div className="error-state"><X size={16} /><p>{result.error}</p></div>}
                </div>
                <div className="card-footer">
                  <button disabled={result.status !== "success"} onClick={() => void copy(result.text)}><Clipboard size={14} /> Copy</button>
                  <button onClick={() => regenerate(provider.id)}>Regenerate</button>
                  <button className="expand-button" aria-label={isExpanded ? "Collapse response" : "Expand response"} onClick={() => setExpanded((v) => ({ ...v, [provider.id]: !isExpanded }))}>{isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <footer id="about"><span>ChatwithAI</span><span>Independent answers. Clear perspectives.</span><span>Provider responses require live API configuration.</span></footer>
      {notice && <div className="toast"><Check size={15} />{notice}</div>}
    </main>
  );
}
