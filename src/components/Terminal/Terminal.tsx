import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { bootLines, complete, Line, resolve, Segment } from "./commands";
import { profile } from "../../data/profile";
import { experience } from "../utils/experienceState";
import { isNavigating, isRestingOnTerminal } from "../utils/GsapScroll";
import "./Terminal.css";

interface Entry {
  id: number;
  prompt?: string;
  lines: Line[];
}

const PROMPT = `${profile.handle}@portfolio:~$`;
const QUICK = ["/help", "/whoami", "/skills", "/work_exp", "/projects", "/contact"];
let ids = 0;

const SegmentView = ({ seg, run }: { seg: Segment; run: (c: string) => void }) => {
  if (typeof seg === "string") return <>{seg}</>;
  const cls = seg.tone ? `t-${seg.tone}` : undefined;
  if (seg.href) {
    const external = /^https?:/.test(seg.href);
    return (
      <a
        className={`t-link ${cls ?? ""}`}
        href={seg.href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        data-cursor="disable"
      >
        {seg.text}
      </a>
    );
  }
  if (seg.cmd) {
    return (
      <button type="button" className="t-cmd" onClick={() => run(seg.cmd!)} data-cursor="disable">
        {seg.text}
      </button>
    );
  }
  return <span className={cls}>{seg.text}</span>;
};

/**
 * A real, focusable terminal. It is projected onto the existing 3D monitor by
 * Character/utils/screenProjector.ts and only accepts input once the camera
 * has arrived at the screen.
 */
const Terminal = () => {
  const [entries, setEntries] = useState<Entry[]>(() => [
    { id: ids++, lines: bootLines() },
  ]);
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const history = useRef<string[]>([]);
  const historyIndex = useRef(-1);
  const draft = useRef("");
  const rootRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const run = useCallback((raw: string) => {
    const text = raw.trim();
    setSuggestions([]);
    setInput("");
    historyIndex.current = -1;
    if (!text) {
      setEntries((e) => [...e, { id: ids++, prompt: "", lines: [] }]);
      return;
    }
    if (history.current[history.current.length - 1] !== text) {
      history.current.push(text);
    }
    const { cmd, args, name } = resolve(text);
    if (!cmd) {
      setEntries((e) => [
        ...e,
        {
          id: ids++,
          prompt: text,
          lines: [
            {
              segs: [
                {
                  text: `Command not found${name ? `: ${name.slice(0, 40)}` : ""}. Type /help to see available commands.`,
                  tone: "error",
                },
              ],
            },
          ],
        },
      ]);
      return;
    }
    const out = cmd.run(args);
    if (out === "clear") setEntries([]);
    else setEntries((e) => [...e, { id: ids++, prompt: text, lines: out }]);
  }, []);

  const runFromClick = useCallback(
    (c: string) => {
      run(c);
      if (!window.matchMedia("(pointer: coarse)").matches) {
        inputRef.current?.focus({ preventScroll: true });
      }
    },
    [run]
  );

  useLayoutEffect(() => {
    const out = outputRef.current;
    if (out) out.scrollTop = out.scrollHeight;
  }, [entries]);

  // Active = the camera has reached the monitor (event from GsapScroll).
  // React owns the resulting class / inert state, so re-renders can never
  // disagree with it.
  const [active, setActive] = useState(experience.terminalActive);
  useEffect(() => {
    const onActive = (e: Event) => setActive((e as CustomEvent<boolean>).detail);
    window.addEventListener("terminal:active", onActive);
    setActive(experience.terminalActive);
    return () => window.removeEventListener("terminal:active", onActive);
  }, []);

  useEffect(() => {
    const root = rootRef.current!;
    if (!active) {
      if (root.contains(document.activeElement)) {
        (document.activeElement as HTMLElement).blur();
      }
      return;
    }
    // Focusing makes ScrollSmoother scroll to the terminal, so never do it
    // while a link is scrolling the page past it; wait until it settles.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let timer = 0;
    const focusWhenSettled = () => {
      if (isNavigating() || !isRestingOnTerminal()) {
        timer = window.setTimeout(focusWhenSettled, 250);
      } else {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    focusWhenSettled();
    return () => window.clearTimeout(timer);
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const h = history.current;
    if (e.key === "Enter") {
      e.preventDefault();
      run(input);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!h.length) return;
      if (historyIndex.current === -1) {
        draft.current = input;
        historyIndex.current = h.length - 1;
      } else {
        historyIndex.current = Math.max(0, historyIndex.current - 1);
      }
      setInput(h[historyIndex.current]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex.current === -1) return;
      historyIndex.current += 1;
      if (historyIndex.current >= h.length) {
        historyIndex.current = -1;
        setInput(draft.current);
      } else {
        setInput(h[historyIndex.current]);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const matches = complete(input);
      if (matches.length === 1) {
        setInput(matches[0] + (matches[0].split(" ").length === 1 ? " " : ""));
        setSuggestions([]);
      } else if (matches.length > 1) {
        // Complete the common prefix and list the options.
        let prefix = matches[0];
        matches.forEach((m) => {
          while (!m.startsWith(prefix)) prefix = prefix.slice(0, -1);
        });
        if (prefix.length > input.trim().length) setInput(prefix);
        setSuggestions(matches);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    } else if (e.key === "Escape") {
      setSuggestions([]);
      inputRef.current?.blur();
    } else if (suggestions.length) {
      setSuggestions([]);
    }
  };

  const focusInput = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("a, button")) return;
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="screen-terminal" aria-label="Interactive terminal">
      <div
        className={active ? "terminal is-active" : "terminal"}
        ref={rootRef}
        onClick={focusInput}
        data-cursor="disable"
        // Not reachable by keyboard / screen readers until it is on screen.
        {...(active ? {} : { inert: "" })}
      >
        <div className="terminal-bar" aria-hidden="true">
          <span className="terminal-dots">
            <i />
            <i />
            <i />
          </span>
          <span>{PROMPT.replace(":~$", "")} — zsh</span>
        </div>
        <div
          className="terminal-output"
          ref={outputRef}
          role="log"
          aria-live="polite"
        >
          {entries.map((entry) => (
            <div className="terminal-entry" key={entry.id}>
              {entry.prompt !== undefined && (
                <div className="terminal-line">
                  <span className="t-prompt">{PROMPT}</span> {entry.prompt}
                </div>
              )}
              {entry.lines.map((l, i) => (
                <div
                  className={`terminal-line ${l.tone ? `t-${l.tone}` : ""}`}
                  style={l.indent ? { paddingLeft: `${l.indent}ch` } : undefined}
                  key={i}
                >
                  {l.segs.map((s, j) => (
                    <SegmentView seg={s} run={runFromClick} key={j} />
                  ))}
                  {l.segs.length === 1 && l.segs[0] === "" ? " " : null}
                </div>
              ))}
            </div>
          ))}
          {suggestions.length > 1 && (
            <div className="terminal-line t-muted">{suggestions.join("   ")}</div>
          )}
          <form
            className="terminal-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              run(input);
            }}
          >
            <label className="t-prompt" htmlFor="terminal-input">
              {PROMPT}
            </label>
            <input
              id="terminal-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, 200))}
              onKeyDown={onKeyDown}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              aria-label="Terminal command"
            />
          </form>
        </div>
        <div className="terminal-quick">
          {QUICK.map((c) => (
            <button type="button" key={c} onClick={() => runFromClick(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Terminal;
