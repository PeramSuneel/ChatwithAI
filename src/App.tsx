import { useEffect, useState } from "react";
import { Check, Clipboard, Moon, Plus, Sparkles, Sun, Trash2, Users, Copy, RefreshCw, Settings2, AlertCircle } from "lucide-react";

type Provider = { id: string; name: string; company: string; mark: string; accent: string; };
type Turn = { id: string; prompt: string; response: string; createdAt: string; status: "generating" | "completed" | "error"; error?: string; };
type AgentState = Record<string, Turn[]>;

const providers: Provider[] = [
  { id: "openai", name: "ChatGPT", company: "OpenAI", mark: "◎", accent: "openai" },
  { id: "gemini", name: "Gemini", company: "Google", mark: "✳", accent: "gemini" },
  { id: "claude", name: "Claude", company: "Anthropic", mark: "✳", accent: "claude" },
  { id: "grok", name: "Grok", company: "xAI", mark: "𝕏", accent: "grok" }
];
const emptyAgents = (): AgentState => Object.fromEntries(providers.map((p) => [p.id, []]));
const initialSelection = (): Record<string, boolean> => ({ openai: false, gemini: true, claude: false, grok: false });
const paidProviders = new Set(["openai", "claude", "grok"]);

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [agents, setAgents] = useState<AgentState>(() => {
    try { const saved = localStorage.getItem("chatwithai-agent-histories-v2"); return saved ? { ...emptyAgents(), ...JSON.parse(saved) } : emptyAgents(); }
    catch { return emptyAgents(); }
  });
  const [selected, setSelected] = useState<Record<string, boolean>>(() => {
    try { const saved = localStorage.getItem("chatwithai-agent-selection-v2"); return saved ? { ...initialSelection(), ...JSON.parse(saved) } : initialSelection(); }
    catch { return initialSelection(); }
  });
  const [dark, setDark] = useState(() => localStorage.getItem("chatwithai-theme") !== "light");
  const [workerUrl, setWorkerUrl] = useState(() => localStorage.getItem("chatwithai-worker-url") ?? "");
  const [showSettings, setShowSettings] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => { try { localStorage.setItem("chatwithai-agent-histories-v2", JSON.stringify(agents)); } catch { setNotice("Browser storage is full. Copy important responses."); } }, [agents]);
  useEffect(() => { localStorage.setItem("chatwithai-agent-selection-v2", JSON.stringify(selected)); }, [selected]);
  useEffect(() => { localStorage.setItem("chatwithai-theme", dark ? "dark" : "light"); }, [dark]);
  useEffect(() => { localStorage.setItem("chatwithai-worker-url", workerUrl); }, [workerUrl]);

  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 3500); }
  async function copyText(value: string, message: string) {
    try { await navigator.clipboard.writeText(value); notify(message); }
    catch { notify("Clipboard access unavailable. Select and copy the text manually."); }
  }
  function toggleAgent(id: string) { if (paidProviders.has(id)) { notify("This provider needs a paid or separately funded API. It is disabled in free-only mode."); return; } setSelected((current) => ({ ...current, [id]: !current[id] })); }
  function updateTurn(providerId: string, turnId: string, patch: Partial<Turn>) {
    setAgents((current) => ({ ...current, [providerId]: (current[providerId] ?? []).map((turn) => turn.id === turnId ? { ...turn, ...patch } : turn) }));
  }

  async function requestGemini(turnId: string, value: string, history: Turn[]) {
    if (!workerUrl.trim()) {
      updateTurn("gemini", turnId, { status: "error", error: "Cloudflare Worker URL is not configured. Open Settings and add your deployed Worker URL." });
      return;
    }
    const context = history.filter((turn) => turn.status === "completed" && turn.response.trim()).flatMap((turn) => [
      { role: "user", text: turn.prompt }, { role: "model", text: turn.response }
    ]);
    try {
      const response = await fetch(workerUrl.trim().replace(/\/$/, "") + "/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: value, history: context })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Gemini request failed. Please try again.");
      if (typeof data.text !== "string" || !data.text.trim()) throw new Error("Gemini returned an empty response.");
      updateTurn("gemini", turnId, { status: "completed", response: data.text });
    } catch (error) {
      updateTurn("gemini", turnId, { status: "error", error: error instanceof Error ? error.message : "Network error. Check your connection and Worker URL." });
    }
  }

  function sendToSelected() {
    const value = prompt.trim();
    if (!value) { notify("Enter a prompt first."); return; }
    if (!selected.gemini) { notify("Select Gemini to use the currently available free AI integration."); return; }
    const id = `${Date.now()}-gemini-${Math.random().toString(36).slice(2, 8)}`;
    const history = agents.gemini ?? [];
    const turn: Turn = { id, prompt: value, response: "", createdAt: new Date().toISOString(), status: "generating" };
    setAgents((current) => ({ ...current, gemini: [...(current.gemini ?? []), turn] }));
    setPrompt("");
    void requestGemini(id, value, history);
  }

  function regenerateGemini(turn: Turn, index: number) {
    const history = (agents.gemini ?? []).slice(0, index);
    updateTurn("gemini", turn.id, { status: "generating", response: "", error: undefined });
    void requestGemini(turn.id, turn.prompt, history);
  }
  function clearAgent(providerId: string) {
    setAgents((current) => ({ ...current, [providerId]: [] }));
    notify(`${providers.find((p) => p.id === providerId)?.name} history cleared.`);
  }
  function newChat() { setPrompt(""); setAgents(emptyAgents()); setSelected(initialSelection()); notify("New chat started. All four histories were cleared."); }

  const totalTurns = providers.reduce((sum, p) => sum + (agents[p.id]?.length ?? 0), 0);
  const completed = providers.reduce((sum, p) => sum + (agents[p.id] ?? []).filter((t) => t.status === "completed").length, 0);
  const selectedCount = providers.filter((p) => selected[p.id] && !paidProviders.has(p.id)).length;

  return (
    <main className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <a className="brand" href="/ChatwithAI/" aria-label="ChatwithAI home"><span className="brand-icon"><Sparkles size={19} /></span><span>Chatwith<span className="brand-highlight">AI</span></span></a>
        <div className="top-actions">
          <button className="quiet-button" onClick={newChat}><Plus size={16} /> New chat</button>
          <button className="theme-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
          <button className="theme-button" aria-label="Settings" onClick={() => setShowSettings(!showSettings)}><Settings2 size={17} /></button>
          <a className="about-link" href="#about">About</a>
        </div>
      </header>

      {showSettings && <section className="settings-panel">
        <label htmlFor="worker-url">Cloudflare Worker URL</label>
        <input id="worker-url" value={workerUrl} onChange={(e) => setWorkerUrl(e.target.value)} placeholder="https://your-worker.your-subdomain.workers.dev" />
        <p>Save the URL of your deployed free-plan Worker. This setting is stored only in this browser. Never enter your Gemini API key here.</p>
      </section>}

      <section className="hero">
        <div className="eyebrow"><span className="pulse" /> ONE PROMPT. FREE AI COMPARISON.</div>
        <h1>One conversation.<br /><span>Four AI perspectives.</span></h1>
        <p className="subtitle">Automatic responses in this page. Each enabled AI keeps its own conversation history.</p>
        <div className="free-notice"><Check size={15} /> Free-only mode: Gemini API is enabled. Other providers remain disabled to prevent API charges.</div>
        <div className="composer">
          <label className="prompt-label" htmlFor="main-prompt">YOUR MESSAGE</label>
          <textarea id="main-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") sendToSelected(); }} placeholder="Ask a question..." rows={4} maxLength={12000} />
          <div className="agent-selector">
            <div className="selector-title"><Users size={15} /> SELECT AGENTS FOR THIS MESSAGE <span>{selectedCount}/1 free agent selected</span></div>
            <div className="selection-options">
              {providers.map((provider) => {
                const locked = paidProviders.has(provider.id);
                return <label className={`agent-choice ${selected[provider.id] && !locked ? "chosen" : ""} ${locked ? "provider-locked" : ""}`} key={provider.id} title={locked ? "Paid API not enabled in free-only mode" : "Available free API"}>
                  <input type="checkbox" checked={!!selected[provider.id] && !locked} disabled={locked} onChange={() => toggleAgent(provider.id)} />
                  <span className={`provider-mark ${provider.accent}`}>{provider.mark}</span>{provider.name}{locked && <span className="paid-label">Paid API</span>}
                </label>;
              })}
            </div>
          </div>
          <div className="composer-footer"><span className="hint">Gemini free tier · Ctrl/⌘ + Enter to send</span><div className="composer-actions">{prompt && <button className="clear-button" onClick={() => setPrompt("")}>Clear prompt</button>}<button className="ask-button" disabled={!prompt.trim() || !selected.gemini} onClick={sendToSelected}>Send to Gemini <Sparkles size={15} /></button></div></div>
        </div>
        <p className="workflow-note">Responses are generated through the official Gemini API and displayed here automatically. No provider tabs or manual pasting.</p>
      </section>

      <section className="results-section" aria-live="polite">
        <div className="section-heading"><span>YOUR AI CONVERSATIONS</span><span className="section-line" /><span className="progress-count">{completed} answers · {totalTurns} turns</span></div>
        <div className="results-grid">
          {providers.map((provider) => {
            const history = agents[provider.id] ?? [];
            const latest = history[history.length - 1];
            const locked = paidProviders.has(provider.id);
            return <article className={`result-card ${provider.id === "gemini" ? "agent-selected" : "provider-unavailable"}`} key={provider.id}>
              <div className="card-head"><div className="provider-info"><span className={`provider-mark ${provider.accent}`}>{provider.mark}</span><div><h2>{provider.name}</h2><span>{provider.company} · {history.length} turn{history.length === 1 ? "" : "s"}</span></div></div><span className={`agent-status ${latest?.status ?? "idle"}`}>{locked ? "Paid API disabled" : latest?.status === "generating" ? "Generating" : latest?.status === "completed" ? "Completed" : latest?.status === "error" ? "Error" : "Ready"}</span></div>
              {locked ? <div className="unavailable-state"><AlertCircle size={20} /><strong>Not enabled in free-only mode</strong><p>The official {provider.name} API requires paid usage or a separately eligible credit benefit. No request will be sent and no charges can occur.</p></div> :
                <div className="conversation-history">
                  {history.length === 0 ? <div className="empty-state"><div className="empty-sparkle">✧</div><p>No messages yet.<br />Select Gemini and send a prompt.</p></div> :
                    history.map((turn, index) => <div className="conversation-turn" key={turn.id}>
                      <div className="turn-heading"><strong>You · Turn {index + 1}</strong><time>{new Date(turn.createdAt).toLocaleString()}</time></div>
                      <p className="turn-prompt">{turn.prompt}</p>
                      {turn.status === "generating" ? <div className="generating-state"><span /><span /><span /><p>Gemini is thinking…</p></div> :
                        turn.status === "error" ? <div className="turn-error"><AlertCircle size={15} /><span>{turn.error || "Request failed."}</span><button onClick={() => regenerateGemini(turn, index)}>Retry</button></div> :
                        <div className="turn-answer"><strong>Gemini</strong><p>{turn.response}</p><div className="response-actions"><button onClick={() => void copyText(turn.response, "Gemini response copied.")}><Clipboard size={13} /> Copy response</button><button onClick={() => regenerateGemini(turn, index)}><RefreshCw size={13} /> Regenerate</button></div></div>}
                    </div>)}
                </div>}
              <div className="card-footer"><button disabled={!latest?.response} onClick={() => void copyText(latest?.response ?? "", `${provider.name} latest answer copied.`)}><Clipboard size={14} /> Copy latest</button><button disabled={!history.length} onClick={() => clearAgent(provider.id)}><Trash2 size={13} /> Clear history</button>{latest?.status === "completed" && <span className="saved-indicator"><Check size={13} /> Answer saved</span>}</div>
            </article>;
          })}
        </div>
      </section>
      <footer id="about"><span>ChatwithAI</span><span>Independent answers. Clear perspectives.</span><span>Free Gemini API · Histories stay in this browser.</span></footer>
      {notice && <div className="toast"><Check size={15} />{notice}</div>}
    </main>
  );
}
