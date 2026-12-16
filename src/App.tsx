import { useState } from "react";
import { ArrowUpRight, Check, Clipboard, Moon, Plus, Sparkles, Sun, ExternalLink, Trash2 } from "lucide-react";

type Provider = {
  id: string;
  name: string;
  company: string;
  mark: string;
  accent: string;
  url: string;
};

const providers: Provider[] = [
  { id: "openai", name: "ChatGPT", company: "OpenAI", mark: "◎", accent: "openai", url: "https://chatgpt.com/" },
  { id: "gemini", name: "Gemini", company: "Google", mark: "✳", accent: "gemini", url: "https://gemini.google.com/app" },
  { id: "claude", name: "Claude", company: "Anthropic", mark: "✳", accent: "claude", url: "https://claude.ai/new" },
  { id: "grok", name: "Grok", company: "xAI", mark: "𝕏", accent: "grok", url: "https://grok.com/" }
];

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [dark, setDark] = useState(true);
  const [notice, setNotice] = useState("");

  async function copyText(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(message);
    } catch {
      setNotice("Clipboard access unavailable. Please copy the prompt manually.");
    }
    window.setTimeout(() => setNotice(""), 2200);
  }

  function openProvider(url: string) {
    if (!prompt.trim()) {
      setNotice("Enter a prompt first.");
      window.setTimeout(() => setNotice(""), 2200);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    void copyText(prompt.trim(), "Prompt copied. Paste it into the AI chat you just opened.");
  }

  function clearChat() {
    setPrompt("");
    setAnswers({});
    setNotice("");
  }

  const completed = providers.filter((provider) => answers[provider.id]?.trim()).length;

  return (
    <main className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <a className="brand" href="/" aria-label="ChatwithAI home">
          <span className="brand-icon"><Sparkles size={19} /></span>
          <span>Chatwith<span className="brand-highlight">AI</span></span>
        </a>
        <div className="top-actions">
          <button className="quiet-button" onClick={clearChat}><Plus size={16} /> New chat</button>
          <button className="theme-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
          <a className="about-link" href="#about">About</a>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="pulse" /> FOUR MODELS. ONE QUESTION.</div>
        <h1>One question.<br /><span>Four AI perspectives.</span></h1>
        <p className="subtitle">Use your existing AI accounts. Compare their answers in one place.</p>
        <div className="composer">
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Ask anything. Your prompt will be copied when you open an AI..."
            rows={3}
            maxLength={12000}
          />
          <div className="composer-footer">
            <span className="hint">No API keys · No API charges · No account linking</span>
            <div className="composer-actions">
              {prompt && <button className="clear-button" onClick={() => setPrompt("")}>Clear</button>}
              <button className="ask-button" disabled={!prompt.trim()} onClick={() => void copyText(prompt.trim(), "Prompt copied. Choose an AI below and paste it there.")}>Copy prompt <Clipboard size={15} /></button>
            </div>
          </div>
        </div>
        <p className="workflow-note">1. Enter your question · 2. Open each AI and submit it · 3. Paste each answer below</p>
      </section>

      <section className="results-section" aria-live="polite">
        <div className="section-heading"><span>YOUR FOUR PERSPECTIVES</span><span className="section-line" /><span className="progress-count">{completed}/4 answers added</span></div>
        <div className="results-grid">
          {providers.map((provider) => {
            const answer = answers[provider.id] ?? "";
            return (
              <article className="result-card" key={provider.id}>
                <div className="card-head">
                  <div className="provider-info">
                    <span className={`provider-mark ${provider.accent}`}>{provider.mark}</span>
                    <div><h2>{provider.name}</h2><span>{provider.company}</span></div>
                  </div>
                  <span className={`status ${answer.trim() ? "status-success" : "status-idle"}`}>{answer.trim() ? "Answer added" : "Not started"}</span>
                </div>
                <div className="provider-actions">
                  <button className="provider-open" disabled={!prompt.trim()} onClick={() => openProvider(provider.url)}>
                    Open {provider.name} <ExternalLink size={14} />
                  </button>
                  <span>Opens in a new tab</span>
                </div>
                <label className="answer-label" htmlFor={`answer-${provider.id}`}>Paste {provider.name}'s response</label>
                <textarea
                  id={`answer-${provider.id}`}
                  className="answer-input"
                  value={answer}
                  onChange={(event) => setAnswers((current) => ({ ...current, [provider.id]: event.target.value }))}
                  placeholder={`After you get an answer from ${provider.name}, paste it here...`}
                  rows={9}
                />
                <div className="card-footer">
                  <button disabled={!answer.trim()} onClick={() => void copyText(answer, `${provider.name} answer copied`)}><Clipboard size={14} /> Copy answer</button>
                  <button disabled={!answer} onClick={() => setAnswers((current) => ({ ...current, [provider.id]: "" }))}><Trash2 size={13} /> Clear</button>
                  {answer.trim() && <span className="saved-indicator"><Check size={13} /> Added</span>}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <footer id="about">
        <span>ChatwithAI</span>
        <span>Independent answers. Clear perspectives.</span>
        <span>Browser-only · Your AI sessions stay on their own websites.</span>
      </footer>
      {notice && <div className="toast"><Check size={15} />{notice}</div>}
    </main>
  );
}
