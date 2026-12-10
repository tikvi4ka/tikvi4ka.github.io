import { useEffect, useRef, useState } from 'react';
import { profile } from '../data/profile';
import { findProject, projects, type Project, type VisualMode } from '../data/projects';
import ProjectVisual from './ProjectVisual';

type EntryKind =
  | 'system'
  | 'command'
  | 'info'
  | 'whoami'
  | 'project-list'
  | 'project-detail'
  | 'error';

interface TerminalEntry {
  id: number;
  kind: EntryKind;
  text: string;
  project?: Project;
}

const COMMANDS = [
  'help',
  'ls',
  'projects',
  'open',
  'cd',
  'cat',
  'next',
  'prev',
  'whoami',
  'neofetch',
  'contact',
  'clear',
];

const QUICK_COMMANDS = [
  { label: 'ls', cmd: 'ls' },
  { label: 'open video-retrieval', cmd: 'open video-retrieval' },
  { label: 'open smart-book', cmd: 'open smart-book' },
  { label: 'open esdr', cmd: 'open esdr' },
  { label: 'open mountaincar', cmd: 'open mountaincar' },
  { label: 'whoami', cmd: 'whoami' },
  { label: 'clear', cmd: 'clear' },
];

export default function TerminalPortfolio() {
  const [entries, setEntries] = useState<TerminalEntry[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [typingEntryId, setTypingEntryId] = useState<number | null>(null);
  const [typedText, setTypedText] = useState('');

  const nextIdRef = useRef(1);
  const logRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const bootTimersRef = useRef<number[]>([]);

  const clearBootTimers = () => {
    if (bootTimersRef.current.length > 0) {
      bootTimersRef.current.forEach((t) => window.clearTimeout(t));
      bootTimersRef.current = [];
    }
  };

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const startTypewriter = (id: number, text: string) => {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypingEntryId(id);
    setTypedText('');
    let index = 0;
    const step = Math.max(2, Math.ceil(text.length / 24));
    typingTimerRef.current = window.setInterval(() => {
      index += step;
      if (index >= text.length) {
        setTypedText(text);
        setTypingEntryId(null);
        if (typingTimerRef.current) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
      } else {
        setTypedText(text.slice(0, index));
      }
    }, 12);
  };

  const pushEntry = (
    kind: EntryKind,
    text: string,
    animate = false,
    project?: Project
  ) => {
    const id = nextIdRef.current++;
    setEntries((prev) => [...prev, { id, kind, text, project }]);
    if (animate && !prefersReducedMotion()) {
      startTypewriter(id, text);
    }
  };

  const replaceView = (
    commandText: string,
    kind: EntryKind,
    text: string,
    animate = false,
    project?: Project
  ) => {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypingEntryId(null);
    const cmdId = nextIdRef.current++;
    const resId = nextIdRef.current++;
    setEntries([
      { id: cmdId, kind: 'command', text: commandText },
      { id: resId, kind, text, project },
    ]);
    if (animate && !prefersReducedMotion()) {
      startTypewriter(resId, text);
    }
  };

  useEffect(() => {
    const bootLines: { kind: EntryKind; text: string }[] = [
      {
        kind: 'command',
        text: 'neofetch --short',
      },
      {
        kind: 'info',
        text: profile.shortBio,
      },
      {
        kind: 'project-list',
        text: 'Indexed repositories:',
      },
    ];

    if (prefersReducedMotion()) {
      setEntries(
        bootLines.map((line) => ({
          id: nextIdRef.current++,
          kind: line.kind,
          text: line.text,
        }))
      );
      return;
    }

    const timers: number[] = [];
    bootLines.forEach((line, idx) => {
      const t = window.setTimeout(() => {
        pushEntry(line.kind, line.text, idx === 1);
      }, idx * 240);
      timers.push(t);
    });
    bootTimersRef.current = timers;

    return () => {
      clearBootTimers();
      if (typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, [entries.length]);

  useEffect(() => {
    if (typingEntryId === null) return;
    const el = logRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [typedText, typingEntryId]);

  const openProjectEntry = (commandText: string, project: Project) => {
    setSelectedProject(project);
    replaceView(commandText, 'project-detail', project.summary, false, project);
  };

  const runCommand = (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    clearBootTimers();
    setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIdx(-1);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').trim();

    switch (cmd) {
      case 'help':
      case '?': {
        replaceView(
          trimmed,
          'info',
          [
            'Available commands:',
            '  ls | projects       List indexed projects',
            '  open <project>      Inspect a project (also: cd, cat)',
            '  next | prev         Cycle through projects',
            '  whoami              Show profile, bio, and links',
            '  contact             Show email, GitHub, and LinkedIn',
            '  clear               Clear terminal output',
          ].join('\n'),
          true
        );
        break;
      }

      case 'ls':
      case 'projects': {
        setSelectedProject(null);
        replaceView(trimmed, 'project-list', 'Indexed repositories:');
        break;
      }

      case 'open':
      case 'cd':
      case 'cat': {
        if (!arg || arg === '~' || arg === '..' || arg === 'overview') {
          setSelectedProject(null);
          replaceView(trimmed, 'info', 'Switched to ~/projects overview.', true);
          break;
        }
        const match = findProject(arg);
        if (match) {
          openProjectEntry(trimmed, match);
        } else {
          pushEntry('command', trimmed);
          pushEntry(
            'error',
            `Project '${arg}' not found. Try: ${projects.map((p) => p.slug).join(', ')}.`
          );
        }
        break;
      }

      case 'next': {
        const currentIdx = selectedProject
          ? projects.findIndex((p) => p.slug === selectedProject.slug)
          : -1;
        const nextProject = projects[(currentIdx + 1) % projects.length];
        openProjectEntry(trimmed, nextProject);
        break;
      }

      case 'prev': {
        const currentIdx = selectedProject
          ? projects.findIndex((p) => p.slug === selectedProject.slug)
          : 0;
        const prevProject =
          projects[(currentIdx - 1 + projects.length) % projects.length];
        openProjectEntry(trimmed, prevProject);
        break;
      }

      case 'whoami': {
        setSelectedProject(null);
        replaceView(trimmed, 'whoami', '');
        break;
      }

      case 'neofetch': {
        setSelectedProject(null);
        if (typingTimerRef.current) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        setTypingEntryId(null);
        const cmdId = nextIdRef.current++;
        const bioId = nextIdRef.current++;
        const listId = nextIdRef.current++;
        setEntries([
          { id: cmdId, kind: 'command', text: trimmed },
          { id: bioId, kind: 'info', text: profile.shortBio },
          { id: listId, kind: 'project-list', text: 'Indexed repositories:' },
        ]);
        break;
      }

      case 'contact': {
        replaceView(
          trimmed,
          'info',
          `email:    ${profile.links.email}\ngithub:   ${profile.links.github}\nlinkedin: ${profile.links.linkedin}`,
          true
        );
        break;
      }

      case 'clear': {
        if (typingTimerRef.current) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        setTypingEntryId(null);
        setEntries([]);
        break;
      }

      default: {
        const directMatch = findProject(trimmed);
        if (directMatch) {
          openProjectEntry(trimmed, directMatch);
        } else {
          pushEntry('command', trimmed);
          pushEntry(
            'error',
            `Command not found: '${cmd}'. Type 'help' to see available commands.`
          );
        }
      }
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inputValue.trim()) return;
    runCommand(inputValue);
    setInputValue('');
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      // Safari delivers compositionend before the confirming Enter keydown
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        event.preventDefault();
        return;
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (history.length === 0) return;
      const nextIndex = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(nextIndex);
      setInputValue(history[nextIndex]);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInputValue('');
      } else {
        const nextIndex = historyIdx - 1;
        setHistoryIdx(nextIndex);
        setInputValue(history[nextIndex]);
      }
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      const val = inputValue.trimStart();
      if (!val) return;

      const tokens = val.split(/\s+/);
      if (tokens.length === 1) {
        const candidates = [...COMMANDS, ...projects.map((p) => p.slug)];
        const match = candidates.find((c) => c.startsWith(tokens[0].toLowerCase()));
        if (match) {
          setInputValue(
            match === 'open' || match === 'cd' || match === 'cat' ? `${match} ` : match
          );
        }
      } else if (
        ['open', 'cd', 'cat'].includes(tokens[0].toLowerCase()) &&
        tokens.length >= 2
      ) {
        const partial = tokens[1].toLowerCase();
        const match = projects.find(
          (p) =>
            p.slug.startsWith(partial) ||
            p.aliases.some((alias) => alias.startsWith(partial))
        );
        if (match) {
          setInputValue(`${tokens[0]} ${match.slug}`);
        }
      }
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.links.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.links.email}`;
    }
  };

  const activeVisualMode: VisualMode = selectedProject
    ? selectedProject.visualMode
    : 'overview';
  const currentPath = selectedProject ? `~/projects/${selectedProject.slug}` : '~/projects';

  return (
    <>
      <ProjectVisual mode={activeVisualMode} />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-4 py-8 sm:px-6">
        <main
          aria-label="Interactive portfolio terminal"
          className="flex flex-col overflow-hidden rounded-xl border border-[rgba(148,163,255,0.20)] bg-[#070811]/38 shadow-[0_0_90px_24px_rgba(7,7,13,0.75)] backdrop-blur-[6px]"
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (!target.closest('button, a')) {
              inputRef.current?.focus();
            }
          }}
        >
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(139,152,255,0.18)] bg-[#0d0f1d]/22 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[#60a5fa]/75" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#818cf8]/85" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#a78bfa]/90" />
              </div>
              <h1 className="font-mono text-xs font-medium text-[#eef0ff]">
                {profile.name} <span className="text-[#64748b]">·</span>{' '}
                <span className="text-[#a78bfa]">{profile.handle}</span>
              </h1>
            </div>

            <div
              key={currentPath}
              className="status-pill-in flex flex-wrap items-center gap-2.5 font-mono text-[11px] text-[#94a3b8]"
            >
              <span className="text-[#cbd5e1]">{currentPath}</span>
              <span
                className="status-dot inline-block h-2 w-2 rounded-full bg-[#818cf8]"
                aria-hidden="true"
              />
            </div>
          </header>

          <div
            ref={logRef}
            aria-live="polite"
            className="terminal-scroll flex h-[390px] flex-col gap-3.5 overflow-y-auto p-4 font-mono text-[13px] leading-relaxed [text-shadow:0_1px_3px_rgba(4,5,12,0.95)] sm:h-[430px] sm:p-5"
          >
            {entries.map((entry) => {
              const displayText =
                entry.id === typingEntryId ? typedText : entry.text;

              if (entry.kind === 'command') {
                return (
                  <div
                    key={entry.id}
                    className="terminal-entry-in flex items-baseline gap-2 text-[#eef0ff]"
                  >
                    <span className="select-none text-[#818cf8]">tikvi4ka@io:~$</span>
                    <span>{displayText}</span>
                  </div>
                );
              }

              if (entry.kind === 'system') {
                return (
                  <div
                    key={entry.id}
                    className="terminal-entry-in text-xs font-medium tracking-wide text-[#a78bfa]"
                  >
                    {displayText}
                  </div>
                );
              }

              if (entry.kind === 'error') {
                return (
                  <div
                    key={entry.id}
                    className="terminal-entry-in rounded border border-rose-400/30 bg-rose-950/35 px-3 py-2 text-rose-200"
                  >
                    {displayText}
                  </div>
                );
              }

              if (entry.kind === 'whoami') {
                return (
                  <div
                    key={entry.id}
                    className="terminal-entry-in flex flex-col gap-4 rounded-lg border border-[rgba(148,163,255,0.22)] bg-[#0c0e1c]/28 p-5"
                  >
                    <div className="flex flex-col gap-2.5 text-[13px]">
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
                        <span className="w-14 shrink-0 text-[11px] text-[#818cf8]">
                          study
                        </span>
                        <span className="font-sans font-medium text-[#eef0ff]">
                          {profile.study}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
                        <span className="w-14 shrink-0 text-[11px] text-[#a78bfa]">
                          work
                        </span>
                        <span className="font-sans font-medium text-[#eef0ff]">
                          {profile.work}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-[rgba(139,152,255,0.12)] pt-3.5">
                      <p className="font-sans text-[13px] leading-relaxed text-[#e2e8f0]">
                        {profile.bio}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1 border-t border-[rgba(139,152,255,0.12)] pt-3 text-[11px]">
                      <span className="text-[#818cf8]">stack</span>
                      <span className="leading-relaxed text-[#cbd5e1]">
                        {profile.stack.join(' · ')}
                      </span>
                    </div>
                  </div>
                );
              }

              if (entry.kind === 'project-list') {
                return (
                  <div key={entry.id} className="terminal-entry-in flex flex-col gap-2">
                    <span className="text-xs text-[#94a3b8]">{displayText}</span>
                    <div className="flex flex-col gap-1.5">
                      {projects.map((project, idx) => {
                        const isActive = selectedProject?.slug === project.slug;
                        return (
                          <button
                            key={project.slug}
                            type="button"
                            onClick={() => runCommand(`open ${project.slug}`)}
                            className={`ui-interactive group flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2 text-left ${
                              isActive
                                ? 'border-[#818cf8]/55 bg-[#181c36]/38 text-[#f1f5ff]'
                                : 'border-[rgba(139,152,255,0.16)] bg-[#0c0e1c]/22 text-[#e2e8f0] hover:bg-[#16192e]/38'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="text-xs text-[#64748b]">
                                0{idx + 1}
                              </span>
                              <span className="truncate font-medium text-[#eef0ff] group-hover:text-[#a78bfa]">
                                {project.slug}
                              </span>
                              <span className="hidden truncate text-xs text-[#94a3b8] sm:inline">
                                · {project.domain}
                              </span>
                            </div>
                            {project.visibility === 'private-soon' && (
                              <span className="shrink-0 rounded border border-[#a78bfa]/35 bg-[#a78bfa]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#ddd6fe]">
                                PUBLIC SOON
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (entry.kind === 'project-detail' && entry.project) {
                const project = entry.project;
                return (
                  <div
                    key={entry.id}
                    className="terminal-entry-in flex flex-col gap-3 rounded-lg border border-[rgba(148,163,255,0.24)] bg-[#0c0e1c]/28 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-[#818cf8]">{project.domain}</p>
                        <h2 className="mt-0.5 font-sans text-base font-semibold tracking-tight text-[#eef0ff]">
                          {project.title}
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {project.demoUrl && (
                          <a
                            href={project.demoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="ui-interactive inline-flex items-center gap-1 rounded border border-[#a78bfa]/45 bg-[#a78bfa]/15 px-2 py-0.5 text-[11px] text-[#ede9fe] hover:bg-[#a78bfa]/25"
                          >
                            live demo ↗
                          </a>
                        )}
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ui-interactive inline-flex items-center gap-1 rounded border border-[#818cf8]/35 bg-[#191d36]/65 px-2 py-0.5 text-[11px] text-[#eef0ff] hover:bg-[#222747]"
                        >
                          {project.visibility === 'private-soon'
                            ? 'repo (soon)'
                            : 'github ↗'}
                        </a>
                        {project.visibility === 'private-soon' && (
                          <span className="shrink-0 rounded border border-[#a78bfa]/40 bg-[#a78bfa]/15 px-2 py-0.5 text-[10px] font-medium text-[#ddd6fe]">
                            PUBLIC SOON
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="font-sans text-[13px] leading-relaxed text-[#f1f5ff]">
                      {displayText}
                    </p>

                    {project.visibility === 'private-soon' && (
                      <p className="rounded border border-[#a78bfa]/25 bg-[#a78bfa]/10 px-2.5 py-1.5 text-[11px] text-[#ddd6fe]">
                        Repository is currently private and will be made public soon.
                      </p>
                    )}

                    <ul className="flex flex-col gap-1.5 font-sans text-xs text-[#cbd5e1]">
                      {project.highlights.map((bullet) => (
                        <li key={bullet} className="flex gap-2">
                          <span className="font-mono text-[#818cf8]">›</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap gap-1.5">
                      {project.stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-[rgba(139,152,255,0.18)] bg-[#0b0d18]/80 px-2 py-0.5 text-[11px] text-[#a5b4fc]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <pre
                  key={entry.id}
                  className="terminal-entry-in whitespace-pre-wrap font-mono text-[13px] text-[#f1f5ff]"
                >
                  {displayText}
                </pre>
              );
            })}
          </div>

          <form
            onSubmit={handleSubmit}
            className="terminal-prompt flex items-center gap-2 border-t border-[rgba(139,152,255,0.18)] bg-[#080912]/20 px-4 py-3 font-mono text-[13px]"
          >
            <label htmlFor="terminal-input" className="sr-only">
              Terminal command
            </label>
            <span className="shrink-0 select-none text-[#818cf8]">
              tikvi4ka@io:~$
            </span>
            <div className="flex flex-1 items-center">
              <input
                ref={inputRef}
                id="terminal-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="type 'help', 'ls', or 'open esdr'..."
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="w-full bg-transparent text-[#eef0ff] placeholder-[#64748b] caret-[#a78bfa] focus:outline-none focus-visible:outline-none"
              />
            </div>
            <button
              type="submit"
              aria-label="Run terminal command"
              className="ui-interactive rounded border border-[rgba(139,152,255,0.24)] bg-[#141628]/85 px-2 py-1 text-xs text-[#a78bfa] hover:bg-[#1b1e36]"
            >
              ↵
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-[rgba(139,152,255,0.14)] bg-[#080912]/16 px-4 py-2.5">
            <span className="mr-1 font-mono text-[11px] text-[#64748b]">quick:</span>
            {QUICK_COMMANDS.map((item) => {
              const isProjectActive =
                selectedProject !== null && item.cmd === `open ${selectedProject.slug}`;
              const isWhoamiActive =
                item.cmd === 'whoami' &&
                selectedProject === null &&
                entries.some((e) => e.kind === 'whoami');
              const isActive = isProjectActive || isWhoamiActive;
              return (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() => runCommand(item.cmd)}
                  className={`ui-interactive rounded border px-2 py-1 font-mono text-[11px] ${
                    isActive
                      ? 'border-[#818cf8]/55 bg-[#818cf8]/18 text-[#eef0ff]'
                      : 'border-[rgba(139,152,255,0.18)] bg-[#111322]/35 text-[#e2e8f0] hover:text-[#ffffff]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(139,152,255,0.18)] bg-[#0d0f1d]/22 px-4 py-2.5 font-mono text-[11px] text-[#cbd5e1]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded bg-[#818cf8]/20 px-1.5 py-0.5 font-semibold text-[#c7d2fe]">
                NORMAL
              </span>
              <span>Tab complete · ↑↓ history · help</span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href={profile.links.github}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#eef0ff]"
              >
                github
              </a>
              <a
                href={profile.links.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#eef0ff]"
              >
                linkedin
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="ui-interactive text-left text-[#a78bfa] hover:text-[#eef0ff]"
                title={`Copy ${profile.links.email}`}
              >
                {copiedEmail ? 'copied email ✓' : profile.links.email}
              </button>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
}
