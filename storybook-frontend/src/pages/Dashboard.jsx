import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import SpaceBackground from "../components/SpaceBackground";
import { clearAuth } from "../auth/currentUser";

const examples = [
  "A tiny astronaut finds a garden on the moon",
  "A shy dragon wants to join a music band",
  "Two ocean friends build a home for a lost starfish",
  "A clever fox helps a village prepare for a rainy day",
];
const inputClass = "rounded-xl border border-purple-500/30 bg-space-800 px-3 py-2 text-white focus:outline-none focus:border-purple-400";

function LogoutButton({ collapsed, onLogout }) {
  return <button
    type="button"
    onClick={onLogout}
    title={collapsed ? "Log out" : undefined}
    aria-label="Log out"
    className={`flex w-full items-center gap-3 rounded-xl border border-purple-500/40 bg-space-900/80 px-3 py-2.5 text-sm text-ink-200 transition hover:border-coral-400/60 hover:bg-coral-400/5 hover:text-coral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 focus-visible:ring-offset-2 focus-visible:ring-offset-space-950 ${collapsed ? "justify-center" : ""}`}
  >
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 shrink-0">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 17l5-5-5-5m5 5H3m9-8h5a2 2 0 012 2v12a2 2 0 01-2 2h-5" />
    </svg>
    {!collapsed && <span>Log out</span>}
  </button>;
}

function StorySidebar({ stories, activeStory, collapsed, mobile = false, onNewStory, onLogout, onClose, onDelete, deletingStoryId, onToggleCollapse }) {
  const widthClass = "w-[280px] max-w-[86vw]";
  return <aside
    onClick={(event) => event.stopPropagation()}
    className={`dashboard-sidebar flex h-full min-h-0 shrink-0 flex-col border-r border-purple-500/30 bg-space-950/95 px-3 py-4 shadow-2xl backdrop-blur-xl ${widthClass} ${mobile ? "dashboard-sidebar-drawer" : collapsed ? "hidden" : "dashboard-sidebar-desktop"}`}
    aria-label="Story navigation"
  >
    <div className={`mb-5 flex min-h-10 items-center ${collapsed && !mobile ? "justify-center" : "justify-between px-1"}`}>
      <h1 className="font-display text-xl font-bold text-gold-400">Storybook</h1>
      {(!mobile || collapsed) && <button
        type="button"
        onClick={() => { onToggleCollapse(); if (mobile) onClose?.(); }}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="rounded-lg border border-purple-500/30 p-2 text-ink-200 hover:bg-space-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
      ><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><rect x="3" y="4" width="18" height="16" rx="2" /><path strokeLinecap="round" d="M9 4v16m7-11-3 3 3 3" /></svg></button>}
    </div>

    <button
      type="button"
      onClick={onNewStory}
      className="mb-5 flex min-h-10 items-center gap-2 rounded-xl border border-purple-400/50 bg-purple-900/30 px-3 py-2 text-sm font-semibold text-white transition hover:border-purple-300 hover:bg-purple-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
    ><span aria-hidden="true" className="text-lg leading-none">+</span>New story</button>

    <div className="mb-2 px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-ink-200/65">Recent</div>
    <nav aria-label="Recent stories" className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pr-1">
      {stories.length === 0 ? <p className="px-2 py-3 text-sm leading-relaxed text-ink-200/70">Your stories will appear here.</p> : stories.map((story) => {
        const selected = activeStory?.id === story.id;
        return <div key={story.id} className={`group flex min-w-0 items-center rounded-xl border transition ${selected ? "border-purple-400/50 bg-purple-900/35" : "border-transparent hover:border-purple-500/25 hover:bg-space-900/75"}`}>
          <Link
            to={`/story/${story.id}`}
            onClick={onClose}
            title={story.title}
            aria-current={selected ? "page" : undefined}
            className={`min-w-0 flex-1 truncate rounded-xl px-3 py-2.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-300 ${selected ? "font-semibold text-gold-300" : "text-ink-200 hover:text-white"}`}
          >{story.title}</Link>
          <button
            type="button"
            onClick={() => onDelete(story.id)}
            disabled={deletingStoryId === story.id}
            aria-label={`Delete ${story.title}`}
            title="Delete story"
            className="mr-1 rounded-lg p-1.5 text-ink-200/55 opacity-0 transition hover:bg-space-800 hover:text-coral-300 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 group-hover:opacity-100 disabled:opacity-40"
          ><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" /></svg></button>
        </div>;
      })}
    </nav>

    <div className="mt-3 border-t border-purple-500/20 pt-3">
      <LogoutButton collapsed={collapsed && !mobile} onLogout={onLogout} />
    </div>
  </aside>;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [ageGroup, setAgeGroup] = useState("6-8");
  const [artStyle, setArtStyle] = useState("storybook watercolor");
  const [stories, setStories] = useState([]);
  const [activeStory, setActiveStory] = useState(null);
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingStoryId, setDeletingStoryId] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState(null);
  const [linkedAdults, setLinkedAdults] = useState([]);
  const [inviteError, setInviteError] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);

  const fetchStories = async () => {
    try {
      const response = await api.get("/stories/");
      setStories([...response.data].sort((left, right) => right.id - left.id));
    } catch {
      setError("Could not load your stories. Please try again.");
    }
  };
  useEffect(() => { fetchStories(); }, []);

  const fetchLinkedAdults = async () => {
    try {
      const response = await api.get("/supervision/linked-adults/");
      setLinkedAdults(response.data);
    } catch {
      // ignore; non-student or not linked
    }
  };

  const generateInviteCode = async () => {
    setInviteLoading(true);
    setInviteError("");
    try {
      const response = await api.post("/supervision/invite-codes/");
      setInviteCode(response.data);
      fetchLinkedAdults();
    } catch (err) {
      setInviteError(err.response?.data?.detail || "Could not generate invite code.");
    } finally {
      setInviteLoading(false);
    }
  };

  const unlinkAdult = async (adultId) => {
    try {
      await api.delete(`/supervision/linked-adults/${adultId}/`);
      setLinkedAdults((items) => items.filter((a) => a.id !== adultId));
    } catch {
      setInviteError("Could not unlink.");
    }
  };

  useEffect(() => {
    if (!mobileSidebarOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileSidebarOpen]);

  const logout = () => { clearAuth(); navigate("/login"); };
  const startNewStory = () => {
    setActiveStory(null);
    setChat([]);
    setMessage("");
    setError("");
    setMobileSidebarOpen(false);
  };

  const sendMessage = async (event, suggested) => {
    event?.preventDefault();
    const text = (suggested || message).trim();
    if (!text || loading) return;
    setError(""); setMessage(""); setChat((items) => [...items, { role: "student", text }]); setLoading(true);
    try {
      const response = await api.post("/stories/generate/", {
        message: text, age_group: ageGroup, art_style: artStyle,
        ...(activeStory ? { story_id: activeStory.id } : {}),
      });
      setActiveStory(response.data);
      setChat((items) => [...items, { role: "story", story: response.data }]);
      await fetchStories();
    } catch (err) {
      setError(err.response?.data?.detail || "The story writer had trouble. Please try again.");
      setChat((items) => items.slice(0, -1));
      setMessage(text);
    } finally { setLoading(false); }
  };

  const deleteStory = async (id) => {
    if (!window.confirm("Delete this story and its quiz? This cannot be undone.")) return;
    setDeletingStoryId(id);
    try {
      await api.delete(`/stories/${id}/`);
      setStories((items) => items.filter((story) => story.id !== id));
      if (activeStory?.id === id) { setActiveStory(null); setChat([]); }
    } catch { setError("Could not delete this story. Please try again."); }
    finally { setDeletingStoryId(null); }
  };

  const sidebarProps = {
    stories,
    activeStory,
    onNewStory: startNewStory,
    onLogout: logout,
    onDelete: deleteStory,
    deletingStoryId,
  };

  return <SpaceBackground>
    <div className="flex h-[100dvh] min-h-[32rem] overflow-hidden">
      <StorySidebar {...sidebarProps} collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed((value) => !value)} />

      {mobileSidebarOpen && <div className="fixed inset-0 z-40 bg-black/55" onClick={() => setMobileSidebarOpen(false)}>
        <StorySidebar {...sidebarProps} collapsed={sidebarCollapsed} mobile onClose={() => setMobileSidebarOpen(false)} />
      </div>}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className={`dashboard-menu flex h-14 shrink-0 items-center gap-3 border-b border-purple-500/15 px-4 sm:px-6 ${sidebarCollapsed ? "dashboard-menu-always" : "dashboard-menu-mobile"}`}>
          <button type="button" onClick={() => setMobileSidebarOpen(true)} aria-label="Open story menu" aria-expanded={mobileSidebarOpen} className="rounded-xl border border-purple-500/40 bg-space-900/80 p-2 text-ink-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <span className="font-display text-lg font-bold text-gold-400">{sidebarCollapsed ? "Storybook" : ""}</span>
          <button
            type="button"
            onClick={() => { setInviteOpen(true); fetchLinkedAdults(); }}
            className="ml-auto rounded-xl border border-purple-500/40 bg-space-900/80 px-3 py-1.5 text-sm text-ink-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
          >
            Invite parent/teacher
          </button>
        </header>

        <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col px-4 sm:px-8">
          <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4 pt-6 sm:pt-8">
            {!chat.length && <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center pb-6 text-center">
              <h2 className="mb-2 font-display text-2xl font-bold text-gold-400 sm:text-3xl">What story shall we imagine?</h2>
              <p className="mb-5 text-ink-200">Pick an idea or tell me your own.</p>
              <div className="grid gap-3 sm:grid-cols-2">{examples.map((idea) => <button key={idea} onClick={(event) => sendMessage(event, idea)} className="rounded-2xl border border-purple-500/40 bg-space-900/80 p-4 text-left text-ink-200 transition hover:border-purple-300 hover:text-white">{idea}</button>)}</div>
            </div>}
            <div className="mx-auto max-w-3xl space-y-4">
              {chat.map((item, index) => item.role === "student" ? <div key={index} className="ml-auto max-w-xl rounded-2xl rounded-br-sm border border-purple-400/40 bg-purple-900/50 p-4 text-white">{item.text}</div> : <article key={index} className="max-w-2xl rounded-3xl border border-purple-500/40 bg-space-900/90 p-5 shadow-lg"><div className="mb-4 flex gap-4"><div className="grid h-24 w-20 shrink-0 place-items-center rounded-xl border border-purple-400/30 bg-space-800 text-3xl" aria-label="Illustration placeholder">✦</div><div><h3 className="font-display text-xl font-bold text-gold-400">{item.story.title}</h3><p className="mt-1 text-sm text-ink-200">{item.story.pages.length} pages · {item.story.age_group} · {item.story.art_style}</p><Link to={`/story/${item.story.id}`} className="mt-3 inline-block rounded-xl bg-purple-500 px-4 py-2 font-semibold text-white hover:bg-purple-400">Open story</Link></div></div><p className="text-sm text-ink-200">Want to change something? Ask below and I’ll revise this story.</p></article>)}
              {loading && <div className="w-fit animate-pulse rounded-2xl border border-purple-500/40 bg-space-900/80 px-5 py-3 text-gold-400">✨ Dreaming up your story…</div>}
            </div>
          </section>

          <div className="mx-auto w-full max-w-3xl shrink-0 pb-6 pt-8">
            {error && <p role="alert" className="mb-3 rounded-xl border border-coral-400/40 bg-space-900/80 p-3 text-coral-300">{error}</p>}
            <form onSubmit={sendMessage} className="rounded-3xl border border-purple-500/50 bg-space-900/95 p-3 shadow-2xl backdrop-blur sm:p-4">
              <label htmlFor="story-message" className="sr-only">Your story idea or revision</label>
              <textarea id="story-message" rows="2" maxLength="1000" value={message} onChange={(event) => setMessage(event.target.value)} placeholder={activeStory ? "Ask to revise your story…" : "Tell me the story you want to read…"} className="w-full resize-y bg-transparent p-2 text-white outline-none placeholder:text-ink-200/60" />
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Age group" value={ageGroup} onChange={(event) => setAgeGroup(event.target.value)} className={inputClass}><option value="3-5">Age 3–5</option><option value="6-8">Age 6–8</option><option value="9-12">Age 9–12</option><option value="13-18">Age 13–18</option></select>
                <select aria-label="Art style" value={artStyle} onChange={(event) => setArtStyle(event.target.value)} className={inputClass}><option>storybook watercolor</option><option>soft cartoon</option><option>paper cutout</option><option>pencil and pastel</option></select>
                {activeStory && <button type="button" onClick={startNewStory} className="px-2 text-sm text-ink-200 hover:text-white">New story</button>}
                <button disabled={loading || !message.trim()} className="gradient-btn ml-auto rounded-xl px-5 py-2 font-display font-extrabold text-space-950 disabled:opacity-50">{loading ? "Writing…" : "Send idea"}</button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>

    {inviteOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setInviteOpen(false)}>
        <div className="w-full max-w-md rounded-3xl border border-purple-500/40 bg-space-900/95 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-gold-400">Invite a parent/teacher</h2>
            <button type="button" onClick={() => setInviteOpen(false)} className="text-ink-200 hover:text-white">✕</button>
          </div>
          {inviteError && <p className="mb-3 text-sm text-coral-300">{inviteError}</p>}
          <button
            type="button"
            onClick={generateInviteCode}
            disabled={inviteLoading}
            className="gradient-btn mb-4 w-full rounded-xl px-4 py-2 font-display font-extrabold text-space-950 disabled:opacity-50"
          >
            {inviteLoading ? "Generating…" : "Generate invite code"}
          </button>
          {inviteCode && (
            <div className="mb-4 rounded-xl border border-purple-500/30 bg-space-800/60 p-4 text-center">
              <p className="text-2xl font-bold tracking-widest text-gold-400">{inviteCode.code}</p>
              <p className="mt-1 text-xs text-ink-200/70">Expires: {new Date(inviteCode.expires_at).toLocaleString()}</p>
              <p className="mt-1 text-xs text-ink-200/70">Share this code. It works once.</p>
            </div>
          )}
          <h3 className="mb-2 font-display text-sm font-bold text-gold-300">Linked adults</h3>
          {linkedAdults.length === 0 ? (
            <p className="text-sm text-ink-200/70">No one linked yet.</p>
          ) : (
            <ul className="space-y-2">
              {linkedAdults.map((adult) => (
                <li key={adult.id} className="flex items-center justify-between rounded-xl border border-purple-500/30 bg-space-800/60 px-3 py-2 text-sm text-ink-200">
                  <span>{adult.username}</span>
                  <button type="button" onClick={() => unlinkAdult(adult.id)} className="text-coral-300 hover:text-coral-200">Unlink</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    )}
  </SpaceBackground>;
}
