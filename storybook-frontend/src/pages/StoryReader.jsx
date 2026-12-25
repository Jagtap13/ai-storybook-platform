import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import SpaceBackground from "../components/SpaceBackground";

function StoryReader() {
  const { id } = useParams();
  const [story, setStory] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [error, setError] = useState("");
  const [imageState, setImageState] = useState({});

  useEffect(() => {
    let active = true;
    api.get(`/stories/${id}/`)
      .then(({ data }) => { if (active) setStory(data); })
      .catch(() => { if (active) setError("Could not load this story!"); });
    return () => { active = false; };
  }, [id]);

  const requestImage = async (page) => {
    if (!page || imageState[page.id]?.status === "loading") return;
    if (page.image && page.image_status === "ready") {
      setImageState((state) => ({ ...state, [page.id]: { status: "ready", url: page.image } }));
      return;
    }
    setImageState((state) => ({ ...state, [page.id]: { status: "loading" } }));
    try {
      const { data } = await api.post(`/stories/pages/${page.id}/generate-image/`);
      setImageState((state) => ({ ...state, [page.id]: { status: "ready", url: data.image } }));
      setStory((current) => ({
        ...current,
        pages: current.pages.map((item) => item.id === page.id ? data : item),
      }));
    } catch (requestError) {
      setImageState((state) => ({
        ...state,
        [page.id]: { status: "failed", message: requestError.response?.data?.detail || "Illustration could not be made." },
      }));
    }
  };

  useEffect(() => {
    if (!story) return;
    const page = story.pages[currentPage];
    if (page && (page.image_status !== "ready" || !page.image)) requestImage(page);
  }, [story, currentPage]); // one image request is started for the visible page

  if (error) return <SpaceBackground><p className="p-8 text-coral-400">{error}</p></SpaceBackground>;
  if (!story) return <SpaceBackground><p className="p-8 text-ink-200">Loading...</p></SpaceBackground>;

  const page = story.pages[currentPage];
  const image = imageState[page.id] || (page.image && page.image_status === "ready" ? { status: "ready", url: page.image } : { status: "idle" });
  const isFirstPage = currentPage === 0;
  const isLastPage = currentPage === story.pages.length - 1;

  return <SpaceBackground><div className="min-h-screen p-8 flex flex-col items-center">
    <Link to="/dashboard" className="self-start text-ink-200 hover:text-white mb-4">← Back to Dashboard</Link>
    <article className="bg-space-900/90 backdrop-blur-sm border border-purple-500/40 rounded-3xl p-8 max-w-xl w-full">
      <h1 className="text-2xl font-bold font-display text-gold-400 mb-6">{story.title}</h1>
      <p className="text-white text-lg leading-relaxed mb-6">{page.text}</p>
      <div className="mb-6 grid min-h-56 place-items-center overflow-hidden rounded-2xl border border-purple-500/30 bg-space-800/80 text-center text-ink-200">
        {image.status === "ready" && image.url ? <img src={image.url} alt={`Illustration for page ${page.page_number}`} className="h-full max-h-96 w-full object-contain" /> : image.status === "loading" ? <p className="animate-pulse text-gold-300">Painting this page…</p> : image.status === "failed" ? <div className="p-5"><p className="mb-3 text-coral-300">{image.message}</p><button onClick={() => requestImage(page)} className="rounded-xl border border-purple-400 px-4 py-2 text-white hover:bg-purple-900">Retry illustration</button></div> : <button onClick={() => requestImage(page)} className="p-5 text-ink-200 hover:text-white">Make this page’s illustration</button>}
      </div>
      <div className="flex justify-between items-center">
        <button onClick={() => setCurrentPage((value) => value - 1)} disabled={isFirstPage} className="px-4 py-2 bg-space-800 border border-purple-500/30 text-ink-200 rounded-xl hover:text-white disabled:opacity-40">Previous</button>
        <span className="text-sm text-ink-200">Page {currentPage + 1} of {story.pages.length}</span>
        <button onClick={() => setCurrentPage((value) => value + 1)} disabled={isLastPage} className="px-4 py-2 gradient-btn text-space-950 font-display font-extrabold rounded-xl disabled:opacity-40">Next</button>
      </div>
      {isLastPage && <Link to={`/quiz/${story.id}`} className="block text-center mt-6 gradient-btn text-space-950 font-display font-extrabold py-2 rounded-xl">Take the Quiz →</Link>}
    </article>
  </div></SpaceBackground>;
}

export default StoryReader;
