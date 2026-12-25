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

  const fetchStories = async () => {
    try { const response = await api.get("/stories/"); setStories(response.data); }
    catch { setError("Could not load your stories. Please try again."); }
  };
  useEffect(() => { fetchStories(); }, []);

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
    try { await api.delete(`/stories/${id}/`); setStories((items) => items.filter((story) => story.id !== id)); if (activeStory?.id === id) { setActiveStory(null); setChat([]); } }
    catch { setError("Could not delete this story. Please try again."); }
    finally { setDeletingStoryId(null); }
  };

  return <SpaceBackground><main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6 sm:px-8">
    <header className="mb-8 flex items-center justify-between"><h1 className="font-display text-3xl font-bold text-gold-400">Storybook</h1><button onClick={() => { clearAuth(); navigate("/login"); }} className="text-sm text-coral-400 hover:underline">Log out</button></header>
    {!chat.length && <section className="mb-6 text-center"><h2 className="mb-2 font-display text-2xl font-bold text-gold-400">What story shall we imagine?</h2><p className="mb-5 text-ink-200">Pick an idea or tell me your own.</p><div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2">{examples.map((idea) => <button key={idea} onClick={(event) => sendMessage(event, idea)} className="rounded-2xl border border-purple-500/40 bg-space-900/80 p-4 text-left text-ink-200 transition hover:border-purple-300 hover:text-white">{idea}</button>)}</div></section>}
    <section className="mb-5 flex-1 space-y-4">{chat.map((item, index) => item.role === "student" ? <div key={index} className="ml-auto max-w-xl rounded-2xl rounded-br-sm border border-purple-400/40 bg-purple-900/50 p-4 text-white">{item.text}</div> : <article key={index} className="max-w-2xl rounded-3xl border border-purple-500/40 bg-space-900/90 p-5 shadow-lg"><div className="mb-4 flex gap-4"><div className="grid h-24 w-20 shrink-0 place-items-center rounded-xl border border-purple-400/30 bg-space-800 text-3xl" aria-label="Illustration placeholder">✦</div><div><h3 className="font-display text-xl font-bold text-gold-400">{item.story.title}</h3><p className="mt-1 text-sm text-ink-200">{item.story.pages.length} pages · {item.story.age_group} · {item.story.art_style}</p><Link to={`/story/${item.story.id}`} className="mt-3 inline-block rounded-xl bg-purple-500 px-4 py-2 font-semibold text-white hover:bg-purple-400">Open story</Link></div></div><p className="text-sm text-ink-200">Want to change something? Ask below and I’ll revise this story.</p></article>)}{loading && <div className="w-fit animate-pulse rounded-2xl border border-purple-500/40 bg-space-900/80 px-5 py-3 text-gold-400">✨ Dreaming up your story…</div>}</section>
    {error && <p role="alert" className="mb-3 rounded-xl border border-coral-400/40 bg-space-900/80 p-3 text-coral-300">{error}</p>}
    <form onSubmit={sendMessage} className="sticky bottom-3 rounded-3xl border border-purple-500/50 bg-space-900/95 p-3 shadow-2xl backdrop-blur sm:p-4"><label htmlFor="story-message" className="sr-only">Your story idea or revision</label><textarea id="story-message" rows="2" maxLength="1000" value={message} onChange={(event) => setMessage(event.target.value)} placeholder={activeStory ? "Ask to revise your story…" : "Tell me the story you want to read…"} className="w-full resize-y bg-transparent p-2 text-white outline-none placeholder:text-ink-200/60"/><div className="flex flex-wrap items-center gap-2"><select aria-label="Age group" value={ageGroup} onChange={(event) => setAgeGroup(event.target.value)} className={inputClass}><option value="3-5">Age 3–5</option><option value="6-8">Age 6–8</option><option value="9-12">Age 9–12</option><option value="13-18">Age 13–18</option></select><select aria-label="Art style" value={artStyle} onChange={(event) => setArtStyle(event.target.value)} className={inputClass}><option>storybook watercolor</option><option>soft cartoon</option><option>paper cutout</option><option>pencil and pastel</option></select>{activeStory && <button type="button" onClick={() => { setActiveStory(null); setChat([]); }} className="px-2 text-sm text-ink-200 hover:text-white">New story</button>}<button disabled={loading || !message.trim()} className="gradient-btn ml-auto rounded-xl px-5 py-2 font-display font-extrabold text-space-950 disabled:opacity-50">{loading ? "Writing…" : "Send idea"}</button></div></form>
    <section className="mt-8"><h2 className="mb-3 font-display text-xl font-semibold text-gold-400">Recent stories</h2>{stories.length ? <div className="grid gap-3 sm:grid-cols-2">{stories.slice(0, 6).map((story) => <div key={story.id} className="flex items-center justify-between rounded-2xl border border-purple-500/30 bg-space-900/80 p-4"><Link to={`/story/${story.id}`} className="min-w-0"><span className="block truncate font-semibold text-gold-300">{story.title}</span><span className="text-xs text-ink-200">{story.pages.length} pages</span></Link><button onClick={() => deleteStory(story.id)} disabled={deletingStoryId === story.id} className="ml-3 text-xs text-coral-300 hover:underline disabled:opacity-50">{deletingStoryId === story.id ? "Deleting…" : "Delete"}</button></div>)}</div> : <p className="text-sm text-ink-200">Your stories will appear here.</p>}</section>
  </main></SpaceBackground>;
}
