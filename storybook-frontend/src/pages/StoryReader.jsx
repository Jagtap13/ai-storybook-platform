import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";
import SpaceBackground from "../components/SpaceBackground";

function StoryReader() {
  const { id } = useParams();
  const [story, setStory] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStory = async () => {
      try {
        const response = await api.get(`/stories/${id}/`);
        setStory(response.data);
      } catch (err) {
        setError("Could not load this story!");
      }
    };
    fetchStory();
  }, [id]);
  if (error) {
    return <SpaceBackground><p className="p-8 text-coral-400">{error}</p></SpaceBackground>;

  }
  if (!story) {
  return <SpaceBackground><p className="p-8 text-ink-200">Loading...</p></SpaceBackground>;
}
  const page = story.pages[currentPage];
  const isFirstPage = currentPage == 0;
  const isLastPage = currentPage === story.pages.length - 1;
  return (
    <SpaceBackground>
      <div className="min-h-screen p-8 flex flex-col items-center">
        <Link to="/dashboard" className="self-start text-ink-200 hover:text-white mb-4">
          ← Back to Dashboard
        </Link>

        <div className="bg-space-900/90 backdrop-blur-sm border border-purple-500/40 rounded-3xl p-8 max-w-xl w-full">
          <h1 className="text-2xl font-bold font-display text-gold-400 mb-6">{story.title}</h1>

          <p className="text-white text-lg leading-relaxed mb-8">{page.text}</p>

          <div className="flex justify-between items-center">
            <button
              onClick={() => setCurrentPage((p) => p - 1)}
              disabled={isFirstPage}
              className="px-4 py-2 bg-space-800 border border-purple-500/30 text-ink-200 rounded-xl hover:text-white disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-ink-200">
              Page {currentPage + 1} of {story.pages.length}
            </span>

            <button
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={isLastPage}
              className="px-4 py-2 gradient-btn text-space-950 font-display font-extrabold rounded-xl disabled:opacity-40"
            >
              Next
            </button>
          </div>
          {isLastPage && (
            <Link 
            to = {`/quiz/${story.id}`}
            className="block text-center mt-6 gradient-btn text-space-950 font-display font-extrabold py-2 rounded-xl">
              Take the Quiz →
            </Link>
          )}
        </div>
      </div>
    </SpaceBackground>
  );
}

export default StoryReader
