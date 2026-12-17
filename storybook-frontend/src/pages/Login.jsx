import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import SpaceBackground from "../components/SpaceBackground";
import FloatingBooks from "../components/FloatingBooks.jsx";
import ShootingStar from "../components/ShootingStar.jsx";
import AuthHero from "../components/AuthHero";
import { cacheCurrentUser, clearAuth } from "../auth/currentUser";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handlesubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await api.post("/auth/login/", {
        username,
        password,
      });
      clearAuth();
      localStorage.setItem("access", response.data.access);
      localStorage.setItem("refresh", response.data.refresh);

      const meResponse = await api.get("/auth/me/");
      cacheCurrentUser(meResponse.data);
      if (meResponse.data.role === "parent") {
        navigate("/parent");
      } else if (!meResponse.data.age) {
        navigate("/onboarding");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError("That username or spell didn't match. Try again!");
    }
  };

  return (
    <SpaceBackground decorations={false} starCount={70}>
      <div className="motion-reduce:[&_*]:!animate-none min-h-screen relative flex items-center justify-center px-4 py-8 sm:p-6">
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <ShootingStar style={{ top: "18%", left: "5%", opacity: 0.35 }} />
          <FloatingBooks style={{ top: "12%", right: "5%", opacity: 0.2 }} delay={1.4} scale={0.75} />
          <FloatingBooks style={{ bottom: "12%", left: "4%", opacity: 0.18 }} delay={2.5} scale={0.7} />
        </div>

        <main className="relative z-10 grid w-full max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12 xl:gap-20">
          <AuthHero />
          <section className="order-first mx-auto w-full max-w-md lg:order-last" aria-label="Sign in">
            <div className="rounded-3xl border border-purple-500/40 bg-space-900/90 p-6 shadow-[0_0_60px_-15px_rgba(124,92,255,0.5)] backdrop-blur-sm sm:p-8">
              <div className="mb-6 flex flex-col items-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-400 bg-purple-600 text-3xl shadow-[0_0_25px_-5px_rgba(124,92,255,0.8)]" aria-hidden="true">
                  📖
                </div>
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-gold-400">StoryBook</h2>
                <p className="mt-1 text-center text-xs font-bold tracking-widest text-ink-200">
                  ✨ STORIES FOR YOUNG ADVENTURERS ✨
                </p>
              </div>

              <div className="mb-6 flex rounded-xl bg-space-800 p-1">
                <button type="button" className="flex-1 rounded-lg bg-purple-500 py-2 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
                  🔑 Sign In
                </button>
                <Link to="/register" className="flex-1 rounded-lg py-2 text-center text-sm font-bold text-ink-200 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
                  🚀 Join Now
                </Link>
              </div>

              {error && (
                <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 py-2 text-center text-sm text-coral-400" role="alert">
                  {error}
                </p>
              )}

              <form onSubmit={handlesubmit}>
                <label htmlFor="login-username" className="mb-2 block text-xs font-bold tracking-widest text-ink-200">USERNAME</label>
                <input
                  id="login-username"
                  type="text"
                  placeholder="Your magical address..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mb-4 w-full rounded-xl border border-purple-500/30 bg-space-800 px-4 py-3 text-white placeholder-ink-200/50 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/30"
                />

                <label htmlFor="login-password" className="mb-2 block text-xs font-bold tracking-widest text-ink-200">SECRET PASSWORD 🔒</label>
                <div className="relative mb-2">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Your secret spell..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-purple-500/30 bg-space-800 px-4 py-3 pr-12 text-white placeholder-ink-200/50 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded px-1 text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                  >
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>

                <button type="submit" className="gradient-btn animate-pulse-glow mt-4 w-full rounded-xl py-3 text-lg font-display font-extrabold text-space-950 transition-all duration-300 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  🌟 Enter the Story World
                </button>
              </form>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-purple-500/30" />
                <span className="text-xs font-bold tracking-widest text-ink-200">OR</span>
                <div className="h-px flex-1 bg-purple-500/30" />
              </div>

              <button type="button" disabled title="Coming soon!" className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-space-800 py-3 font-bold text-ink-200 opacity-50">
                <span className="text-lg" aria-hidden="true">🔵</span> Continue with Google
              </button>

              <p className="mt-6 text-center text-sm text-ink-200">
                New to StoryBook?{" "}
                <Link to="/register" className="font-bold text-gold-400 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">Create your account!</Link>
              </p>
            </div>
          </section>
        </main>
      </div>
    </SpaceBackground>
  );
}

export default Login;
