import { useNavigate } from "react-router-dom";
import SpaceBackground from "../components/SpaceBackground";
import { clearAuth, getCachedCurrentUser } from "../auth/currentUser";

function ParentHome() {
  const navigate = useNavigate();
  const user = getCachedCurrentUser();

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  return (
    <SpaceBackground>
      <main className="min-h-screen flex items-center justify-center p-6">
        <section className="w-full max-w-xl rounded-3xl border border-purple-500/40 bg-space-900/80 p-8 text-center shadow-[0_0_60px_-15px_rgba(124,92,255,0.5)] backdrop-blur-sm">
          <div className="mb-5 text-5xl" aria-hidden="true">📚</div>
          <h1 className="mb-4 font-display text-3xl font-extrabold text-gold-400 sm:text-4xl">
            Welcome, {user?.username || "story friend"}!
          </h1>
          <p className="mb-8 text-lg leading-relaxed text-ink-200">
            This is your parent and teacher space. Learner progress and linking student accounts are coming soon.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="gradient-btn rounded-xl px-8 py-3 font-display font-extrabold text-space-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Log out
          </button>
        </section>
      </main>
    </SpaceBackground>
  );
}

export default ParentHome;
