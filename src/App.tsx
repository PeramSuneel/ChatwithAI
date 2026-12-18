import { useEffect, useState } from "react";
import { Check, Clipboard, Moon, Plus, Sparkles, Sun, ExternalLink, Trash2, Users, Copy } from "lucide-react";

type Provider = {
  id: string;
  name: string;
  company: string;
  mark: string;
  accent: string;
  url: string;
};

type Turn = {
  id: string;
  prompt: string;
  preparedPrompt: string;
  response: string;
  createdAt: string;
};

type AgentState = Record<string, Turn[]>;

const providers: Provider[] = [
  { id: "openai", name: "ChatGPT", company: "OpenAI", mark: "◎", accent: "openai", url: "https://chatgpt.com/" },
  { id: "gemini", name: "Gemini", company: "Google", mark: "✳", accent: "gemini", url: "https://gemini.google.com/app" },
  { id: "claude", name: "Claude", company: "Anthropic", mark: "✳", accent: "claude", url: "https://claude.ai/new" },
  { id: "grok", name: "Grok", company: "xAI", mark: "𝕏", accent: "grok", url: "https://grok.com/" }
];

const emptyAgents = (): AgentState => Object.fromEntries(providers.map((p) => [p.id, []]));
const initialSelection = (): Record<string, boolean> => Object.fromEntries(providers.map((p) => [p.id, true]));

function makePreparedPrompt(history: Turn[], prompt: string) {
  const completed = history.filter((turn) => turn.response.trim());
  if (!completed.length) return prompt.trim();
  const context = completed.map((turn, index) =>
    `Previous exchange ${index + 1}:\nUser: ${turn.prompt}\nYou: ${turn.response}`
  ).join("\n\n");
  return `Continue our conversation. The following is the conversation history from this AI assistant only. Use it as context and answer the latest message.\n\n${context}\n\nLatest user message:\n${prompt.trim()}`;
}

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [agents, setAgents] = useState<AgentState>(() => {
    try {
      const saved = localStorage.getItem("chatwithai-agent-histories-v2");
      return saved ? { ...emptyAgents(), ...JSON.parse(saved) } : emptyAgents();
    } catch { return emptyAgents(); }
  });
  const [selected, setSelected] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem("chatwithai-agent-selection-v2");
      return saved ? { ...initialSelection(), ...JSON.parse(saved) } : initialSelection();
    } catch { return initialSelection(); }
  });
  const [dark, setDark] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try { localStorage.setItem("chatwithai-agent-histories-v2", JSON.stringify(agents)); } catch { setNotice("Browser storage is full. Copy important responses before leaving."); }
  }, [agents]);

  useEffect(() => {
    try { localStorage.setItem("chatwithai-agent-selection-v2", JSON.stringify(selected)); } catch { /* selection remains in memory */ }
  }, [selected]);

  function notify(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  }

  async function copyText(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      notify(message);
    } catch {
      notify("Clipboard access unavailable. Select and copy the text manually.");
    }
  }

  function toggleAgent(id: string) {
    setSelected((current) => ({ ...current, [id]: !current[id] }));
  }

  function sendToSelected() {
    const value = prompt.trim();
    const chosen = providers.filter((provider) => selected[provider.id]);
    if (!value) { notify("Enter a prompt first."); return; }
    if (!chosen.length) { notify("Select at least one AI agent."); return; }

    const prepared: Record<string, string> = {};
    for (const provider of chosen) {
      prepared[provider.id] = makePreparedPrompt(agents[provider.id] ?? [], value);
    }

    setAgents((current) => {
      const next = { ...current };
      for (const provider of chosen) {
        next[provider.id] = [...(current[provider.id] ?? []), {
          id: `${Date.now()}-${provider.id}-${Math.random().toString(36).slice(2, 8)}`,
          prompt: value,
          preparedPrompt: prepared[provider.id],
          response: "",
          createdAt: new Date().toISOString()
        }];
      }
      return next;
    });

    // Open tabs synchronously from the click handler to reduce popup-blocker issues.
    let opened = 0;
    for (const provider of chosen) {
      const tab = window.open(provider.url, "_blank");
      if (tab) opened += 1;
    }
    setPrompt("");
    notify(`${chosen.length} agent(s) queued. Copy each prepared prompt in its panel and paste it into that agent's tab.${opened < chosen.length ? " Some tabs were blocked; use the Open buttons." : ""}`);
  }

  function updateResponse(providerId: string, turnId: string, response: string) {
    setAgents((current) => ({
      ...current,
      [providerId]: (current[providerId] ?? []).map((turn) => turn.id === turnId ? { ...turn, response } : turn)
    }));
  }

  function clearAgent(providerId: string) {
    setAgents((current) => ({ ...current, [providerId]: [] }));
    notify(`${providers.find((p) => p.id === providerId)?.name} history cleared.`);
  }

  function newChat() {
    setPrompt("");
    setAgents(emptyAgents());
    setSelected(initialSelection());
    notify("New chat started. All four histories were cleared.");
  }

  const totalTurns = providers.reduce((sum, provider) => sum + (agents[provider.id]?.length ?? 0), 0);
  const completed = providers.reduce((sum, provider) => sum + (agents[provider.id] ?? []).filter((turn) => turn.response.trim()).length, 0);
  const selectedCount = providers.filter((provider) => selected[provider.id]).length;

  return (
    <main className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <a className="brand" href="/ChatwithAI/" aria-label="ChatwithAI home">
          <span className="brand-icon"><Sparkles size={19} /></span>
          <span>Chatwith<span className="brand-highlight">AI</span></span>
        </a>
        <div className="top-actions">
          <button className="quiet-button" onClick={newChat}><Plus size={16} /> New chat</button>
          <button className="theme-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
          <a className="about-link" href="#about">About</a>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="pulse" /> ONE PROMPT. YOUR CHOICE OF AI.</div>
        <h1>One conversation.<br /><span>Four AI perspectives.</span></h1>
        <p className="subtitle">Choose who joins each turn. Every AI keeps its own conversation history.</p>

        <div className="composer">
          <label className="prompt-label" htmlFor="main-prompt">YOUR MESSAGE</label>
          <textarea
            id="main-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") sendToSelected();
            }}
            placeholder="Ask a question or continue the conversation..."
            rows={4}
            maxLength={12000}
          />
          <div className="agent-selector">
            <div className="selector-title"><Users size={15} /> SELECT AGENTS FOR THIS MESSAGE <span>{selectedCount}/4 selected</span></div>
            <div className="selection-options">
              {providers.map((provider) => (
                <label className={`agent-choice ${selected[provider.id] ? "chosen" : ""}`} key={provider.id}>
                  <input type="checkbox" checked={!!selected[provider.id]} onChange={() => toggleAgent(provider.id)} />
                  <span className={`provider-mark ${provider.accent}`}>{provider.mark}</span>
                  {provider.name}
                </label>
              ))}
              <button className="selection-link" onClick={() => setSelected(initialSelection())}>Select all</button>
              <button className="selection-link" onClick={() => setSelected(Object.fromEntries(providers.map((p) => [p.id, false])))}>Deselect all</button>
            </div>
          </div>
          <div className="composer-footer">
            <span className="hint">Browser-only · No APIs · Ctrl/⌘ + Enter to send</span>
            <div className="composer-actions">
              {prompt && <button className="clear-button" onClick={() => setPrompt("")}>Clear prompt</button>}
              <button className="ask-button" disabled={!prompt.trim() || selectedCount === 0} onClick={sendToSelected}>Send to {selectedCount} agent{selectedCount === 1 ? "" : "s"} <ExternalLink size={15} /></button>
            </div>
          </div>
        </div>
        <p className="workflow-note">Selected AI tabs open separately. Copy the prepared prompt in each panel, submit it on that AI website, then paste its answer back here.</p>
      </section>

      <section className="results-section" aria-live="polite">
        <div className="section-heading"><span>YOUR AI CONVERSATIONS</span><span className="section-line" /><span className="progress-count">{completed} answers · {totalTurns} turns</span></div>
        <div className="results-grid">
          {providers.map((provider) => {
            const history = agents[provider.id] ?? [];
            const latest = history[history.length - 1];
            const isSelected = !!selected[provider.id];
            return (
              <article className={`result-card ${isSelected ? "agent-selected" : ""}`} key={provider.id}>
                <div className="card-head">
                  <div className="provider-info">
                    <span className={`provider-mark ${provider.accent}`}>{provider.mark}</span>
                    <div><h2>{provider.name}</h2><span>{provider.company} · {history.length} turn{history.length === 1 ? "" : "s"}</span></div>
                  </div>
                  <label className="card-select" title={`Include ${provider.name} in the next message`}>
                    <input type="checkbox" checked={isSelected} onChange={() => toggleAgent(provider.id)} />
                    <span>Next turn</span>
                  </label>
                </div>
                <div className="provider-actions">
                  <button className="provider-open" onClick={() => window.open(provider.url, "_blank")}>Open {provider.name} <ExternalLink size={14} /></button>
                  <span>{!isSelected ? "Not selected for next turn" : latest && !latest.response.trim() ? "Waiting for response" : latest?.response.trim() ? "Latest answer received" : "Ready"}</span>
                </div>

                <div className="conversation-history">
                  {history.length === 0 ? (
                    <div className="empty-state"><div className="empty-sparkle">✧</div><p>No messages yet.<br />Select this agent and send a prompt.</p></div>
                  ) : history.map((turn, index) => (
                    <div className="conversation-turn" key={turn.id}>
                      <div className="turn-heading"><strong>You · Turn {index + 1}</strong><time>{new Date(turn.createdAt).toLocaleString()}</time></div>
                      <p className="turn-prompt">{turn.prompt}</p>
                      <button className="copy-prepared" onClick={() => void copyText(turn.preparedPrompt, `${provider.name} prepared prompt copied.`)}><Copy size={13} /> Copy prepared prompt for {provider.name}</button>
                      {turn.response.trim() ? (
                        <div className="turn-answer"><strong>{provider.name}</strong><p>{turn.response}</p></div>
                      ) : (
                        <div className="response-entry">
                          <label htmlFor={`response-${provider.id}-${turn.id}`}>Paste {provider.name}'s response for this turn</label>
                          <textarea
                            id={`response-${provider.id}-${turn.id}`}
                            value={turn.response}
                            onChange={(event) => updateResponse(provider.id, turn.id, event.target.value)}
                            placeholder="Paste the answer from the AI website here..."
                            rows={5}
                          />
                          <div className="response-actions">
                            <button disabled={!turn.response.trim()} onClick={() => void copyText(turn.response, "Response copied.")}><Clipboard size={13} /> Copy response</button>
                            <span className="waiting-label">Awaiting your paste</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="card-footer">
                  <button disabled={!latest?.response.trim()} onClick={() => void copyText(latest?.response ?? "", `${provider.name} latest answer copied.`)}><Clipboard size={14} /> Copy latest</button>
                  <button disabled={!history.length} onClick={() => clearAgent(provider.id)}><Trash2 size={13} /> Clear history</button>
                  {latest?.response.trim() && <span className="saved-indicator"><Check size={13} /> Answer added</span>}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <footer id="about">
        <span>ChatwithAI</span>
        <span>Independent answers. Clear perspectives.</span>
        <span>Browser-only · Histories stay in this browser.</span>
      </footer>
      {notice && <div className="toast"><Check size={15} />{notice}</div>}
    </main>
  );
}
