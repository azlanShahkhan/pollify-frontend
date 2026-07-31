import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useAuth } from "./AuthContext";
import Login from "./Login";
import Signup from "./Signup";

/* ---------------------------------------------------------
   Ballotroom — community polling & voting
   Single-file React component. Persists real data through
   the artifact's key-value storage API (window.storage):
     - "polls"      shared:true   the actual poll data, votes,
                                   and comments — visible to
                                   everyone who opens this
     - "voted-map"  shared:false  which option *you* picked,
                                   kept private per user so you
                                   can't double-vote
   No localStorage/sessionStorage is used (unsupported here).
   Falls back to working entirely in-memory if storage isn't
   reachable, so the app never hard-fails.
--------------------------------------------------------- */

const FILL_COLORS = ["var(--teal)", "var(--coral)", "var(--gold)", "#7A8CD9", "#B279D9"];
const STORAGE_POLLS_KEY = "polls";
const STORAGE_VOTES_KEY = "voted-map";

// Timestamp + random suffix so ids stay unique across different users'
// browsers, not just within one session (a simple incrementing counter
// would collide once poll data is shared).
const nextId = () => `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const INITIAL_POLLS = [
  {
    id: nextId(),
    question: "Best way to end a meeting early?",
    category: "Work",
    isHero: true,
    options: [
      { label: "Fake a fire drill", votes: 41 },
      { label: "Say “per my last email”", votes: 68 },
      { label: "Just stand up and leave", votes: 23 },
      { label: "Schedule a follow-up (never happens)", votes: 55 },
    ],
    comments: [
      { who: "Priya", txt: "The follow-up one is the real villain here." },
      { who: "Dev", txt: "Fire drill has never once worked for me." },
    ],
  },
  {
    id: nextId(),
    question: "Pineapple on pizza: verdict?",
    category: "Food",
    options: [
      { label: "Yes, absolutely", votes: 312 },
      { label: "No, never", votes: 289 },
      { label: "Only on Hawaiian, obviously", votes: 145 },
    ],
    comments: [
      { who: "Marcus", txt: "It's the acidity, people. Balance." },
      { who: "Wren", txt: "Never trust anyone who says never." },
      { who: "Ola", txt: "This poll should be illegal." },
    ],
  },
  {
    id: nextId(),
    question: "Best debugging technique?",
    category: "Tech",
    options: [
      { label: "Print statements everywhere", votes: 210 },
      { label: "Rubber duck it out loud", votes: 134 },
      { label: "Use the actual debugger", votes: 98 },
      { label: "Stare at it until it fixes itself", votes: 176 },
    ],
    comments: [{ who: "Tobi", txt: "Staring genuinely works more than it should." }],
  },
  {
    id: nextId(),
    question: "Ideal weekend, two words:",
    category: "Life",
    options: [
      { label: "Do nothing", votes: 201 },
      { label: "Road trip", votes: 167 },
      { label: "Deep clean", votes: 54 },
      { label: "Brunch marathon", votes: 122 },
    ],
    comments: [],
  },
  {
    id: nextId(),
    question: "Should meetings have a hard time limit?",
    category: "Work",
    options: [
      { label: "Yes — 25 minute cap", votes: 178 },
      { label: "Yes — 45 minute cap", votes: 96 },
      { label: "No, let them breathe", votes: 41 },
    ],
    comments: [{ who: "Sana", txt: "25 minutes and not a second more." }],
  },
  {
    id: nextId(),
    question: "Which browser tab count is 'too many'?",
    category: "Tech",
    options: [
      { label: "Past 15", votes: 88 },
      { label: "Past 40", votes: 121 },
      { label: "There is no such thing", votes: 203 },
    ],
    comments: [],
  },
];

function totalVotes(poll) {
  return poll.options.reduce((s, o) => s + o.votes, 0);
}

function CheckIcon({ color = "currentColor", size = 9 }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" width={size} height={size}>
      <path d="M2 8.5L6 12.5L14 3.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PollCard({ poll, votedIndex, onVote, onAddComment, highlight }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const total = totalVotes(poll);

  const submitComment = (e) => {
    e.preventDefault();
    const val = draft.trim();
    if (!val) return;
    onAddComment(poll.id, val);
    setDraft("");
    setCommentsOpen(true);
  };

  return (
    <article className={"poll-card" + (highlight ? " new-flash" : "")}>
      <div className="poll-card-head">
        <span className="poll-tag">{poll.category}</span>
      </div>

      <div className="poll-question">{poll.question}</div>

      <div className="poll-options">
        {poll.options.map((opt, i) => {
          const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
          const isVoted = votedIndex === i;
          const disabled = votedIndex !== undefined;
          return (
            <button
              key={i}
              type="button"
              className={"poll-option" + (isVoted ? " voted" : "")}
              style={{ "--fill-color": FILL_COLORS[i % FILL_COLORS.length] }}
              aria-pressed={isVoted}
              disabled={disabled}
              onClick={() => onVote(poll.id, i)}
            >
              <span className="poll-option-fill" style={{ width: pct + "%" }} />
              <span className="poll-option-row">
                <span className="poll-option-label">
                  <span className="poll-option-check">
                    <CheckIcon color="#F6F3EA" />
                  </span>
                  {opt.label}
                </span>
                <span className="poll-option-meta">
                  <span className="pct">{pct}%</span>
                  <span>{opt.votes.toLocaleString()}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="poll-foot">
        <span className="poll-foot-left">
          <span className="poll-total">{total.toLocaleString()} votes</span>
        </span>
        <button type="button" className="comments-toggle" onClick={() => setCommentsOpen((o) => !o)}>
          {poll.comments.length} comment{poll.comments.length === 1 ? "" : "s"} {commentsOpen ? "▲" : "▼"}
        </button>
      </div>

      <div className={"comments" + (commentsOpen ? " open" : "")}>
        <div className="comment-list">
          {poll.comments.map((c, i) => (
            <div className="comment" key={i}>
              <span className="who">{c.who}</span>
              <span className="txt">{c.txt}</span>
            </div>
          ))}
        </div>
        <form className="comment-form" onSubmit={submitComment}>
          <input
            type="text"
            placeholder="Add a comment…"
            maxLength={140}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit">Post</button>
        </form>
      </div>
    </article>
  );
}

const hasStorage = typeof window !== "undefined" && !!window.storage;

export default function Ballotroom() {
  const { isAuthenticated, user, logout } = useAuth();
  const [authPage, setAuthPage] = useState("login"); // "login" or "signup"
  const [polls, setPolls] = useState(INITIAL_POLLS);
  const [votedMap, setVotedMap] = useState({}); // pollId -> option index
  const votedMapRef = useRef({});
  const [highlightId, setHighlightId] = useState(null);

  // "loading" -> fetching shared data | "synced" -> saved/up to date
  // "saving"  -> a write is in flight | "offline" -> storage unreachable,
  // running on in-memory data only for this tab
  const [syncState, setSyncState] = useState(hasStorage ? "loading" : "offline");
  const hasLoadedRef = useRef(false);
  const savingRef = useRef(false);
  const saveTimerRef = useRef(null);
  const [resetArmed, setResetArmed] = useState(false);

  // create-poll form state
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("Work");
  const [optionInputs, setOptionInputs] = useState(["", ""]);
  const [formError, setFormError] = useState(false);
  const ballotRef = useRef(null);

  // Load fonts once
  useEffect(() => {
    const id = "ballotroom-fonts";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;700;800&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  const heroPoll = useMemo(() => polls.find((p) => p.isHero), [polls]);
  const feedPolls = useMemo(() => polls.filter((p) => !p.isHero), [polls]);

  const stats = useMemo(() => {
    let votes = 0,
      comments = 0;
    polls.forEach((p) => {
      votes += totalVotes(p);
      comments += p.comments.length;
    });
    return { pollCount: polls.length, votes, comments };
  }, [polls]);

  const castVote = useCallback((pollId, optionIndex) => {
    if (votedMapRef.current[pollId] !== undefined) return; // already voted, ignore
    votedMapRef.current = { ...votedMapRef.current, [pollId]: optionIndex };
    setVotedMap(votedMapRef.current);
    setPolls((prev) =>
      prev.map((p) => {
        if (p.id !== pollId) return p;
        const options = p.options.map((o, i) => (i === optionIndex ? { ...o, votes: o.votes + 1 } : o));
        return { ...p, options };
      })
    );
  }, []);

  const addComment = useCallback((pollId, text) => {
    setPolls((prev) =>
      prev.map((p) => (p.id === pollId ? { ...p, comments: [{ who: "You", txt: text }, ...p.comments] } : p))
    );
  }, []);

  // ---- Load real data on mount: shared polls + this user's own votes ----
  useEffect(() => {
    if (!hasStorage) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await window.storage.get(STORAGE_POLLS_KEY, true);
        if (!cancelled && res && res.value) {
          const parsed = JSON.parse(res.value);
          if (Array.isArray(parsed) && parsed.length) setPolls(parsed);
        }
      } catch (err) {
        // Nothing stored yet — seed shared storage with the starter polls
        // so every visitor from here on loads the same live data.
        try {
          await window.storage.set(STORAGE_POLLS_KEY, JSON.stringify(INITIAL_POLLS), true);
        } catch (seedErr) {
          if (!cancelled) setSyncState("offline");
        }
      }

      try {
        const res = await window.storage.get(STORAGE_VOTES_KEY, false);
        if (!cancelled && res && res.value) {
          const parsed = JSON.parse(res.value);
          if (parsed && typeof parsed === "object") {
            votedMapRef.current = parsed;
            setVotedMap(parsed);
          }
        }
      } catch (err) {
        // No personal vote record yet — that's expected for a first visit.
      }

      if (!cancelled) {
        hasLoadedRef.current = true;
        setSyncState((s) => (s === "offline" ? "offline" : "synced"));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ---- Save shared poll data whenever it changes (debounced) ----
  useEffect(() => {
    if (!hasStorage || !hasLoadedRef.current) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      savingRef.current = true;
      setSyncState("saving");
      try {
        await window.storage.set(STORAGE_POLLS_KEY, JSON.stringify(polls), true);
        setSyncState("synced");
      } catch (err) {
        setSyncState("offline");
      } finally {
        savingRef.current = false;
      }
    }, 350);
    return () => clearTimeout(saveTimerRef.current);
  }, [polls]);

  // ---- Save this user's own vote record whenever it changes ----
  useEffect(() => {
    if (!hasStorage || !hasLoadedRef.current) return;
    (async () => {
      try {
        await window.storage.set(STORAGE_VOTES_KEY, JSON.stringify(votedMap), false);
      } catch (err) {
        // Non-fatal: your vote still counted locally and in the shared
        // tally, it just won't be remembered on your next visit.
      }
    })();
  }, [votedMap]);

  // ---- Poll shared storage periodically so other people's votes/polls/
  // comments show up without needing a refresh ----
  useEffect(() => {
    if (!hasStorage) return;
    const interval = setInterval(async () => {
      if (savingRef.current) return; // don't clobber a write in flight
      try {
        const res = await window.storage.get(STORAGE_POLLS_KEY, true);
        if (res && res.value) {
          const parsed = JSON.parse(res.value);
          if (Array.isArray(parsed)) {
            setPolls((prev) => (JSON.stringify(prev) === JSON.stringify(parsed) ? prev : parsed));
          }
        }
      } catch (err) {
        // transient — try again on the next tick
      }
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleReset = async () => {
    if (!resetArmed) {
      setResetArmed(true);
      setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    setResetArmed(false);
    votedMapRef.current = {};
    setVotedMap({});
    setPolls(INITIAL_POLLS);
    if (hasStorage) {
      try {
        await window.storage.set(STORAGE_POLLS_KEY, JSON.stringify(INITIAL_POLLS), true);
        await window.storage.delete(STORAGE_VOTES_KEY, false);
      } catch (err) {
        setSyncState("offline");
      }
    }
  };

  const updateOption = (idx, value) => {
    setOptionInputs((prev) => prev.map((v, i) => (i === idx ? value : v)));
  };
  const addOptionRow = () => {
    setOptionInputs((prev) => (prev.length >= 5 ? prev : [...prev, ""]));
  };
  const removeOptionRow = (idx) => {
    setOptionInputs((prev) => (prev.length > 2 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = question.trim();
    const opts = optionInputs.map((v) => v.trim()).filter((v) => v.length > 0);
    if (!q || opts.length < 2) {
      setFormError(true);
      return;
    }
    setFormError(false);
    const poll = {
      id: nextId(),
      question: q,
      category,
      options: opts.map((label) => ({ label, votes: 0 })),
      comments: [],
    };
    setPolls((prev) => [poll, ...prev]);
    setHighlightId(poll.id);
    setTimeout(() => setHighlightId(null), 1400);

    setQuestion("");
    setCategory("Work");
    setOptionInputs(["", ""]);

    requestAnimationFrame(() => {
      ballotRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  // Show login/signup pages if not authenticated
  if (!isAuthenticated) {
    if (authPage === "login") {
      return <Login onSwitchToSignup={() => setAuthPage("signup")} />;
    }
    return <Signup onSwitchToLogin={() => setAuthPage("login")} />;
  }

  return (
    <div className="ballotroom-root">
      <style>{`
        .ballotroom-root{
          --bg:#10162B;
          --bg-elevated:#171F3D;
          --paper:#F6F3EA;
          --gold:#D4A24E;
          --gold-bright:#E8BA6E;
          --teal:#3FC1A0;
          --coral:#E8654A;
          --ink:#EDEAE0;
          --ink-dim:#B7BEDB;
          --muted:#8891B0;
           --line:rgba(150, 100, 54, 0.6);
           --line-strong:rgba(245, 226, 61, 0.88);



          --radius:14px;
          --shadow: 0 20px 50px rgba(88, 228, 216, 0.88); 

          --display: "Big Shoulders Display", sans-serif;
          --body: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
          --mono: "IBM Plex Mono", ui-monospace, monospace;

          background:var(--bg);
          color:var(--ink);
          font-family:var(--body);
          line-height:1.5;
          -webkit-font-smoothing:antialiased;
          min-height:100vh;
        }
        .ballotroom-root *,.ballotroom-root *::before,.ballotroom-root *::after{ box-sizing:border-box; }
        .ballotroom-root img,.ballotroom-root svg{ display:block; }
        .ballotroom-root a{ color:inherit; }
        .ballotroom-root button{ font-family:inherit; cursor:pointer; }
        .ballotroom-root input,.ballotroom-root select{ font-family:inherit; }
        .ballotroom-root :focus-visible{ outline:2px solid var(--gold-bright); outline-offset:3px; }

        .br-wrap{ max-width:1180px; margin:0 auto; padding:0 28px; }

        .br-eyebrow{
          font-family:var(--mono); font-size:12px; letter-spacing:0.16em; text-transform:uppercase;
          color:var(--gold-bright); display:flex; align-items:center; gap:9px;
        }
        .br-eyebrow .dot{ width:7px; height:7px; border-radius:50%; background:var(--teal); box-shadow:0 0 0 3px rgba(63,193,160,0.18); flex:none; }
        .live-dot{ width:7px; height:7px; border-radius:50%; background:var(--coral); display:inline-block; animation:br-pulse 1.8s ease-in-out infinite; flex:none; }
        @keyframes br-pulse{ 0%,100%{ box-shadow:0 0 0 0 rgba(232,101,74,0.55);} 50%{ box-shadow:0 0 0 6px rgba(232,101,74,0);} }

        .ballotroom-root h1,.ballotroom-root h2,.ballotroom-root h3{ font-family:var(--display); font-weight:700; letter-spacing:-0.01em; margin:0; }

        header{ position:sticky; top:0; z-index:40; background:rgba(16,22,43,0.86); backdrop-filter:blur(10px); border-bottom:1px solid var(--line); }
        .br-nav{ display:flex; align-items:center; justify-content:space-between; padding:16px 28px; }
        .br-logo{ display:flex; align-items:center; gap:10px; font-family:var(--display); font-size:22px; font-weight:700; text-decoration:none; color:var(--ink); }
        .br-logo-mark{ width:30px; height:30px; border-radius:8px; background:var(--gold); display:flex; align-items:center; justify-content:center; flex:none; }
        .br-nav-links{ display:flex; align-items:center; gap:30px; list-style:none; margin:0; padding:0; }
        .br-nav-links a{ text-decoration:none; color:var(--ink-dim); font-size:14.5px; font-weight:500; transition:color .15s ease; }
        .br-nav-links a:hover{ color:var(--ink); }
        .br-nav-cta{ background:var(--gold); color:#1A1406; border:none; padding:10px 18px; border-radius:999px; font-weight:600; font-size:14px; transition:transform .15s ease, background .15s ease; text-decoration:none; display:inline-block; }
        .br-nav-cta:hover{ background:var(--gold-bright); transform:translateY(-1px); }

        .br-hero{
          padding:76px 0 90px; border-bottom:1px solid var(--line);
          background:
            radial-gradient(600px 300px at 85% -10%, rgba(212,162,78,0.16), transparent 60%),
            radial-gradient(500px 260px at 10% 110%, rgba(63,193,160,0.10), transparent 60%);
        }
        .br-hero-grid{ display:grid; grid-template-columns:1.05fr 0.95fr; gap:56px; align-items:center; }
        .br-hero h1{ font-size:clamp(40px, 5.4vw, 68px); line-height:0.98; margin:18px 0 22px; }
        .br-hero h1 em{ font-style:normal; color:var(--gold-bright); }
        .br-hero p.lead{ font-size:17.5px; color:var(--ink-dim); max-width:46ch; margin:0 0 30px; }
        .br-hero-ctas{ display:flex; gap:14px; flex-wrap:wrap; }
        .btn-primary{ background:var(--gold); color:#1A1406; border:none; padding:14px 24px; border-radius:10px; font-weight:700; font-size:15px; transition:transform .15s ease, background .15s ease; text-decoration:none; display:inline-block; }
        .btn-primary:hover{ background:var(--gold-bright); transform:translateY(-2px); }
        .btn-secondary{ background:transparent; color:var(--ink); border:1px solid var(--line-strong); padding:14px 24px; border-radius:10px; font-weight:600; font-size:15px; transition:border-color .15s ease, background .15s ease; text-decoration:none; display:inline-block; }
        .btn-secondary:hover{ border-color:var(--gold-bright); background:rgba(212,162,78,0.06); }
        .br-hero-stats{ display:flex; gap:28px; margin-top:38px; }
        .br-hero-stats div{ font-family:var(--mono); }
        .br-hero-stats .num{ font-size:22px; color:var(--ink); font-weight:600; }
        .br-hero-stats .label{ font-size:12px; color:var(--muted); text-transform:uppercase; letter-spacing:.08em; }

        .poll-card{ background:var(--paper); color:#1A1B22; border-radius:var(--radius); padding:24px; box-shadow:var(--shadow); }
        .poll-card-head{ display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:6px; }
        .poll-tag{ font-family:var(--mono); font-size:10.5px; letter-spacing:.08em; text-transform:uppercase; background:rgba(26,27,34,0.08); color:#514A38; padding:4px 9px; border-radius:999px; white-space:nowrap; }
        .poll-question{ font-family:var(--display); font-weight:700; font-size:22px; line-height:1.15; margin:10px 0 16px; color:#161821; }
        .poll-options{ display:flex; flex-direction:column; gap:9px; }
        .poll-option{ position:relative; width:100%; text-align:left; border:1px solid rgba(26,27,34,0.14); background:rgba(26,27,34,0.03); border-radius:9px; padding:0; overflow:hidden; font-size:14.5px; color:#1A1B22; transition:border-color .15s ease; }
        .poll-option:hover{ border-color:rgba(26,27,34,0.3); }
        .poll-option[disabled]{ cursor:default; }
        .poll-option-fill{ position:absolute; inset:0; width:0%; background:var(--fill-color, var(--teal)); opacity:0.24; transition:width .6s cubic-bezier(.22,.9,.3,1); }
        .poll-option.voted{ border-color:rgba(26,27,34,0.35); }
        .poll-option.voted .poll-option-fill{ opacity:0.34; }
        .poll-option-row{ position:relative; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 13px; }
        .poll-option-label{ display:flex; align-items:center; gap:8px; font-weight:500; }
        .poll-option-check{ width:15px; height:15px; border-radius:4px; border:1.5px solid rgba(26,27,34,0.3); flex:none; display:flex; align-items:center; justify-content:center; }
        .poll-option.voted .poll-option-check{ background:#1A1B22; border-color:#1A1B22; }
        .poll-option-check svg{ opacity:0; }
        .poll-option.voted .poll-option-check svg{ opacity:1; }
        .poll-option-meta{ font-family:var(--mono); font-size:12.5px; color:#57503F; white-space:nowrap; display:flex; gap:8px; }
        .poll-option-meta .pct{ font-weight:600; color:#1A1B22; min-width:34px; text-align:right; }

        .poll-foot{ display:flex; justify-content:space-between; align-items:center; margin-top:16px; padding-top:14px; border-top:1px dashed rgba(26,27,34,0.15); font-family:var(--mono); font-size:12px; color:#7A7462; }
        .comments-toggle{ background:none; border:none; color:#57503F; font-family:var(--mono); font-size:12px; text-decoration:underline; padding:0; }
        .comments-toggle:hover{ color:#1A1B22; }

        .comments{ margin-top:14px; display:none; }
        .comments.open{ display:block; }
        .comment-list{ display:flex; flex-direction:column; gap:10px; margin-bottom:12px; }
        .comment{ background:rgba(26,27,34,0.04); border-radius:8px; padding:9px 12px; font-size:13.5px; }
        .comment .who{ font-weight:600; font-size:12.5px; display:block; margin-bottom:2px; color:#1A1B22; }
        .comment .txt{ color:#3A3628; }
        .comment-form{ display:flex; gap:8px; }
        .comment-form input{ flex:1; border:1px solid rgba(26,27,34,0.18); background:#fff; border-radius:7px; padding:8px 11px; font-size:13.5px; color:#1A1B22; }
        .comment-form button{ background:#1A1B22; color:var(--paper); border:none; border-radius:7px; padding:8px 14px; font-size:13px; font-weight:600; }
        .comment-form button:hover{ background:#33322b; }

        .demo-card-wrap{ position:relative; }
        .live-badge{ position:absolute; top:-13px; left:22px; background:var(--bg); border:1px solid var(--line-strong); color:var(--ink-dim); font-family:var(--mono); font-size:11px; letter-spacing:.08em; text-transform:uppercase; padding:5px 11px; border-radius:999px; display:flex; align-items:center; gap:7px; z-index:2; }

        .br-section{ padding:88px 0; }
        .br-section-head{ display:flex; justify-content:space-between; align-items:flex-end; gap:20px; margin-bottom:38px; flex-wrap:wrap; }
        .br-section-head h2{ font-size:clamp(30px,3.6vw,42px); margin-top:10px; }
        .br-section-sub{ color:var(--ink-dim); max-width:52ch; font-size:15.5px; }

        .feed-grid{ display:grid; grid-template-columns:repeat(3, 1fr); gap:20px; }
        .new-flash{ animation:br-flash 1.4s ease; }
        @keyframes br-flash{ 0%{ box-shadow:0 0 0 3px rgba(212,162,78,0.7), var(--shadow);} 100%{ box-shadow:var(--shadow);} }

        .br-how{ background:var(--bg-elevated); border-top:1px solid var(--line); border-bottom:1px solid var(--line); }
        .how-grid{ display:grid; grid-template-columns:repeat(3,1fr); gap:0; margin-top:40px; border:1px solid var(--line); border-radius:var(--radius); overflow:hidden; }
        .how-step{ padding:32px 28px; border-right:1px solid var(--line); background:var(--bg-elevated); }
        .how-step:last-child{ border-right:none; }
        .how-step .n{ font-family:var(--mono); color:var(--gold-bright); font-size:13px; letter-spacing:.08em; }
        .how-step h3{ font-size:22px; margin:14px 0 10px; }
        .how-step p{ color:var(--ink-dim); font-size:14.5px; margin:0; max-width:36ch; }

        .create-grid{ display:grid; grid-template-columns:0.9fr 1.1fr; gap:48px; align-items:start; }
        .create-copy p.lead{ color:var(--ink-dim); font-size:15.5px; max-width:40ch; margin-top:14px; }
        .create-list{ list-style:none; margin:26px 0 0; padding:0; display:flex; flex-direction:column; gap:14px; }
        .create-list li{ display:flex; gap:12px; align-items:flex-start; font-size:14.5px; color:var(--ink-dim); }
        .create-list li svg{ flex:none; margin-top:3px; color:var(--teal); }

        .create-form{ background:var(--bg-elevated); border:1px solid var(--line); border-radius:var(--radius); padding:26px; }
        .field{ margin-bottom:16px; }
        .field label{ display:block; font-family:var(--mono); font-size:11.5px; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); margin-bottom:7px; }
        .field input[type="text"], .field select{ width:100%; background:var(--bg); border:1px solid var(--line-strong); color:var(--ink); border-radius:8px; padding:11px 13px; font-size:14.5px; }
        .field input::placeholder{ color:var(--muted); }
        .option-rows{ display:flex; flex-direction:column; gap:9px; margin-bottom:6px; }
        .option-row{ display:flex; gap:8px; }
        .option-row input{ flex:1; background:var(--bg); border:1px solid var(--line-strong); color:var(--ink); border-radius:8px; padding:10px 12px; font-size:14px; }
        .option-row .remove-opt{ background:none; border:1px solid var(--line-strong); color:var(--muted); border-radius:8px; width:38px; flex:none; font-size:16px; line-height:1; }
        .option-row .remove-opt:hover{ color:var(--coral); border-color:var(--coral); }
        .add-opt{ background:none; border:1px dashed var(--line-strong); color:var(--ink-dim); border-radius:8px; padding:9px 12px; font-size:13.5px; width:100%; margin-top:2px; }
        .add-opt:hover{ border-color:var(--gold-bright); color:var(--gold-bright); }
        .add-opt:disabled{ opacity:0.4; cursor:default; }
        .form-error{ color:var(--coral); font-size:13px; margin:4px 0 0; }
        .submit-row{ margin-top:22px; display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
        .form-note{ font-size:12.5px; color:var(--muted); }

        footer{ padding:52px 0 40px; border-top:1px solid var(--line); }
        .footer-grid{ display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:24px; }
        .footer-tag{ color:var(--muted); font-size:13.5px; max-width:34ch; margin-top:10px; }
        .footer-links{ display:flex; gap:26px; list-style:none; padding:0; margin:0; }
        .footer-links a{ color:var(--ink-dim); text-decoration:none; font-size:13.5px; }
        .footer-links a:hover{ color:var(--ink); }
        .footer-bottom{ margin-top:36px; padding-top:20px; border-top:1px solid var(--line); color:var(--muted); font-size:12.5px; font-family:var(--mono); line-height:1.6; }
        .reset-link{ background:none; border:none; padding:0; color:var(--coral); font-family:var(--mono); font-size:12.5px; text-decoration:underline; cursor:pointer; }
        .reset-link:hover{ color:var(--gold-bright); }

        @media (max-width: 880px){
          .br-nav-links{ display:none; }
          .br-hero-grid{ grid-template-columns:1fr; }
          .feed-grid{ grid-template-columns:1fr 1fr; }
          .how-grid{ grid-template-columns:1fr; }
          .how-step{ border-right:none; border-bottom:1px solid var(--line); }
          .create-grid{ grid-template-columns:1fr; }
        }
        @media (max-width: 600px){
          .br-wrap{ padding:0 18px; }
          .feed-grid{ grid-template-columns:1fr; }
          .br-hero{ padding:52px 0 60px; }
          .br-section{ padding:60px 0; }
          .footer-grid{ flex-direction:column; align-items:flex-start; }
        }
        @media (prefers-reduced-motion: reduce){
          .ballotroom-root *{ animation-duration:0.001ms !important; animation-iteration-count:1 !important; transition-duration:0.001ms !important; }
        }
      `}</style>

      <header>
        <div className="br-nav br-wrap">
          <a href="#top" className="br-logo">
            <span className="br-logo-mark">
              <img src="logo.png" alt="logo" style={{ width: '95px', height: '70px', marginLeft: '-10px' }}/>
            </span>
            <p style={{ marginLeft: '20px' }}>
              Pollify
            </p>
          </a>
          <ul className="br-nav-links">
            <li><a href="#ballot">Explore</a></li>
            <li><a href="#how">How it works</a></li>
            <li><a href="#create">Create a poll</a></li>
          </ul>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ color: 'var(--ink-dim)', fontSize: '14px' }}>Hi, {user?.name || 'User'}</span>
            <button onClick={logout} style={{ background: 'var(--coral)', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '999px', fontWeight: '600', fontSize: '14px', cursor: 'pointer', transition: 'transform 0.15s ease, background 0.15s ease' }}>Logout</button>
            <a href="#create" className="br-nav-cta">New poll</a>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="br-hero">
          <div className="br-wrap br-hero-grid">
            <div>
              <span className="br-eyebrow"><span className="dot" />NO ACCOUNT NEEDED — VOTES COUNT INSTANTLY</span>
              <h1>Put it to<br /><em>a vote.</em></h1>
              <p className="lead">Ask your group anything. Watch the tally move while people vote, then let the comments settle it — or start a bigger argument.</p>
              <div className="br-hero-ctas">
                <a href="#create" className="btn-primary">Create a poll</a>
                <a href="#ballot" className="btn-secondary">Browse live polls</a>
              </div>
              <div className="br-hero-stats">
                <div><div className="num">{stats.pollCount}</div><div className="label">Polls open</div></div>
                <div><div className="num">{stats.votes.toLocaleString()}</div><div className="label">Votes cast</div></div>
                <div><div className="num">{stats.comments.toLocaleString()}</div><div className="label">Comments</div></div>
              </div>
            </div>

            <div className="demo-card-wrap">
              <span className="live-badge">
                <span className="live-dot" />
                {syncState === "offline"
                  ? "Local only — not synced"
                  : syncState === "loading"
                  ? "Loading live votes…"
                  : syncState === "saving"
                  ? "Saving…"
                  : "Live · shared with everyone"}
              </span>
              {heroPoll && (
                <PollCard
                  poll={heroPoll}
                  votedIndex={votedMap[heroPoll.id]}
                  onVote={castVote}
                  onAddComment={addComment}
                />
              )}
            </div>
          </div>
        </section>

        <section className="br-section" id="ballot" ref={ballotRef}>
          <div className="br-wrap">
            <div className="br-section-head">
              <div>
                <span className="br-eyebrow"><span className="dot" />OPEN NOW</span>
                <h2>On the ballot right now</h2>
              </div>
              <p className="br-section-sub">Cast a vote on any of these and the bars move immediately — results are visible to everyone, no waiting for a reveal.</p>
            </div>
            <div className="feed-grid">
              {feedPolls.map((poll) => (
                <PollCard
                  key={poll.id}
                  poll={poll}
                  votedIndex={votedMap[poll.id]}
                  onVote={castVote}
                  onAddComment={addComment}
                  highlight={poll.id === highlightId}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="br-how br-section" id="how">
          <div className="br-wrap">
            <span className="br-eyebrow"><span className="dot" />THREE STEPS</span>
            <h2>From question to consensus</h2>
            <div className="how-grid">
              <div className="how-step">
                <span className="n">01</span>
                <h3>Ask your question</h3>
                <p>Type a question, add up to five options, publish it in under a minute. No sign-up, no setup screens.</p>
              </div>
              <div className="how-step">
                <span className="n">02</span>
                <h3>Share the link</h3>
                <p>Send it to your group chat, team, or timeline. Anyone with the link can vote once — no account required.</p>
              </div>
              <div className="how-step">
                <span className="n">03</span>
                <h3>Watch it decide</h3>
                <p>Bars update the moment a vote lands, so the group's opinion is never a mystery or a spreadsheet later.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="br-section" id="create">
          <div className="br-wrap create-grid">
            <div className="create-copy">
              <span className="br-eyebrow"><span className="dot" />START A NEW ONE</span>
              <h2>Get a straight<br />answer, fast.</h2>
              <p className="lead">Good polls ask one clear question. Write yours, give people a short list of real options, and publish.</p>
              <ul className="create-list">
                <li><CheckIcon color="var(--teal)" size={16} />Two to five options works best — more than that and nobody reads past the third one.</li>
                <li><CheckIcon color="var(--teal)" size={16} />Your poll appears at the top of the ballot immediately, live for anyone browsing.</li>
                <li><CheckIcon color="var(--teal)" size={16} />Comments open by default, so the "well actually" crowd has somewhere to go.</li>
              </ul>
            </div>

            <form className="create-form" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="qInput">Your question</label>
                <input
                  type="text"
                  id="qInput"
                  placeholder="e.g. What should we name the office plant?"
                  maxLength={120}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="catInput">Category</label>
                <select id="catInput" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option>Work</option>
                  <option>Food</option>
                  <option>Tech</option>
                  <option>Life</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="field">
                <label>Options</label>
                <div className="option-rows">
                  {optionInputs.map((val, i) => (
                    <div className="option-row" key={i}>
                      <input
                        type="text"
                        placeholder={`Option ${i + 1}`}
                        maxLength={60}
                        value={val}
                        onChange={(e) => updateOption(i, e.target.value)}
                      />
                      {optionInputs.length > 2 && (
                        <button type="button" className="remove-opt" aria-label="Remove option" onClick={() => removeOptionRow(i)}>×</button>
                      )}
                    </div>
                  ))}
                </div>
                <button type="button" className="add-opt" onClick={addOptionRow} disabled={optionInputs.length >= 5}>
                  + Add another option
                </button>
                {formError && <p className="form-error">Add a question and at least two options first.</p>}
              </div>
              <div className="submit-row">
                <button type="submit" className="btn-primary">Publish poll</button>
                <span className="form-note">Goes live instantly, right at the top of the ballot.</span>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer>
        <div className="br-wrap">
          <div className="footer-grid">
            <div>
              <a href="#top" className="br-logo">
            <span className="br-logo-mark">
              <img src="logo.png" alt="logo" style={{ width: '95px', height: '70px', marginLeft: '-10px' }}/>
            </span>
            <p style={{ marginLeft: '20px' }}>
              Pollify
            </p>
              </a>
              <p className="footer-tag">A place to ask a question and get a real answer, counted in front of everyone.</p>
            </div>
            <ul className="footer-links">
              <li><a href="#ballot">Explore</a></li>
              <li><a href="#how">How it works</a></li>
              <li><a href="#create">Create a poll</a></li>
            </ul>
          </div>
          <div className="footer-bottom">
            © {new Date().getFullYear()} Ballotroom — polls, votes, and comments are saved to this artifact's shared
            storage, so everyone who opens it votes on the same live data.{" "}
            {hasStorage && (
              <button type="button" className="reset-link" onClick={handleReset}>
                {resetArmed ? "Click again to confirm reset" : "Reset demo data"}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
