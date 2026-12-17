import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import api from "../api/axios";
import SpaceBackground from "../components/SpaceBackground";
import { clearAuth } from "../auth/currentUser";

function Dashboard() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("easy");
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  const fetchStories = async () => {
    try {
      const response = await api.get("/stories/");
      setStories(response.data);
    } catch (err) {
      setError("Could not load stories!!");
    }
  };

  useEffect(() => {
    fetchStories();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/stories/generate/", {
        topic,
        difficulty,
      });
      setTopic("");
      setError("");
      fetchStories();
    } catch (err) {
      setError("Failed to generate a story!!!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SpaceBackground>
      <div className="min-h-screen p-8">
        <h1 className="text-3xl font-bold font-display text-gold-400 mb-6">Dashboard</h1>
        <button
          onClick={handleLogout}
          className="text-sm text-coral-400 hover:underline"
        >
          Logout
        </button>
        <form
          action=""
          onSubmit={handleGenerate}
          className="bg-space-900/80 backdrop-blur-sm border border-purple-500/40 rounded-3xl p-6 mb-8 max-w-md"
        >
          <h2 className="text-xl font-semibold font-display text-gold-400 mb-4">Generate a new story</h2>
          {error && <p className="text-coral-400 text-sm mb-4">{error}</p>}

          <input
            type="text"
            placeholder="Topic (e.g. space, animals )"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full bg-space-800 border border-purple-500/30 rounded-xl px-3 py-2 mb-4 text-white placeholder-ink-200/50 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/30"
          />

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full bg-space-800 border border-purple-500/30 rounded-xl px-3 py-2 mb-4 text-white focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/30"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="gradient-btn w-full text-space-950 font-display font-extrabold py-2 rounded-xl disabled:opacity-50"
          >
            {loading ? "Generating..." : "Generate Story"}
          </button>
        </form>
        <h2 className="text-xl font-semibold font-display text-gold-400 mb-4">My Stories</h2>
        <div className="grid gap-4 max-w-md">
          {stories.map((story) => (
            <Link
              key={story.id}
              to={`/story/${story.id}`}
              className="bg-space-900/80 backdrop-blur-sm border border-purple-500/40 rounded-3xl p-4 hover:border-purple-400 transition"
            >
              <h3 className="font-bold font-display text-gold-400">{story.title}</h3>
              <p className="text-sm text-ink-200">
                {story.topic} · {story.difficulty}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </SpaceBackground>
  );
}
export default Dashboard;
