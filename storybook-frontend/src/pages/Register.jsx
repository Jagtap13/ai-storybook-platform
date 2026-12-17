import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import SpaceBackground from "../components/SpaceBackground";
import FloatingBooks from "../components/FloatingBooks";
import ShootingStar from "../components/ShootingStar";
import AuthHero from "../components/AuthHero";

function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handlesubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await api.post("/auth/register/", {
        username,
        email,
        password,
        role,
      });
      navigate("/login");
    } catch (err) {
      if (!err.response) {
        setError("Could not reach the server. Please try again.");
      } else {
        const responseData = err.response.data;
        const fieldMessage = responseData && typeof responseData === "object"
          ? Object.entries(responseData)
              .filter(([field]) => field !== "detail")
              .flatMap(([, messages]) => Array.isArray(messages) ? messages : [messages])
              .find((message) => typeof message === "string")
          : null;
        const detailMessage = Array.isArray(responseData?.detail)
          ? responseData.detail[0]
          : responseData?.detail;

        setError(
          fieldMessage || detailMessage || "That name might be taken — try another adventurer name!",
        );
      }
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
          <section className="order-first mx-auto w-full max-w-md lg:order-last" aria-label="Create an account">
            <div className="rounded-3xl border border-purple-500/40 bg-space-900/90 p-6 shadow-[0_0_60px_-15px_rgba(124,92,255,0.5)] backdrop-blur-sm sm:p-8">
              <div className="mb-6 flex flex-col items-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-400 bg-purple-600 text-3xl shadow-[0_0_25px_-5px_rgba(124,92,255,0.8)]" aria-hidden="true">📖</div>
                <h2 className="font-display text-4xl font-extrabold tracking-wide text-gold-400">StoryBook</h2>
                <p className="mt-1 text-center text-xs font-bold tracking-widest text-ink-200">✨ STORIES FOR YOUNG ADVENTURERS ✨</p>
              </div>

              <div className="mb-6 flex rounded-xl bg-space-800 p-1">
                <Link to="/login" className="flex-1 rounded-lg py-2 text-center text-sm font-bold text-ink-200 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">🔑 Sign In</Link>
                <button type="button" className="flex-1 rounded-lg bg-purple-500 py-2 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">🚀 Join Now</button>
              </div>

              {error && <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 py-2 text-center text-sm text-coral-400" role="alert">{error}</p>}

              <form onSubmit={handlesubmit}>
                <label htmlFor="register-username" className="mb-2 block text-xs font-bold tracking-widest text-ink-200">YOUR NAME 🧙</label>
                <input id="register-username" type="text" placeholder="What do they call you, adventurer?" value={username} onChange={(e) => setUsername(e.target.value)} className="mb-4 w-full rounded-xl border border-purple-500/30 bg-space-800 px-4 py-3 text-white placeholder-ink-200/50 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/30" />

                <label htmlFor="register-email" className="mb-2 block text-xs font-bold tracking-widest text-ink-200">YOUR EMAIL 📧</label>
                <input id="register-email" type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className="mb-4 w-full rounded-xl border border-purple-500/30 bg-space-800 px-4 py-3 text-white placeholder-ink-200/50 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/30" />

                <label htmlFor="register-password" className="mb-2 block text-xs font-bold tracking-widest text-ink-200">SECRET PASSWORD 🔒</label>
                <div className="relative mb-4">
                  <input id="register-password" type={showPassword ? "text" : "password"} placeholder="Your secret spell..." value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-purple-500/30 bg-space-800 px-4 py-3 pr-12 text-white placeholder-ink-200/50 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/30" />
                  <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded px-1 text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">{showPassword ? "🙈" : "👁️"}</button>
                </div>

                <p className="mb-2 block text-xs font-bold tracking-widest text-ink-200">I AM A... 🎭</p>
                <div className="mb-6 flex rounded-xl bg-space-800 p-1" role="group" aria-label="Choose your role">
                  <button type="button" onClick={() => setRole("student")} aria-pressed={role === "student"} className={`flex-1 rounded-lg py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${role === "student" ? "bg-purple-500 text-white" : "text-ink-200 hover:text-white"}`}>🧒 Student</button>
                  <button type="button" onClick={() => setRole("parent")} aria-pressed={role === "parent"} className={`flex-1 rounded-lg py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${role === "parent" ? "bg-purple-500 text-white" : "text-ink-200 hover:text-white"}`}>👨‍👩‍👧 Parent/Teacher</button>
                </div>

                <button type="submit" className="gradient-btn animate-pulse-glow mt-4 w-full rounded-xl py-3 text-lg font-display font-extrabold text-space-950 transition-all duration-300 hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">🚀 Start My Adventure!</button>
              </form>

              <p className="mt-6 text-center text-sm text-ink-200">Already have an account?{" "}<Link to="/login" className="font-bold text-gold-400 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">Sign in here!</Link></p>
            </div>
          </section>
        </main>
      </div>
    </SpaceBackground>
  );
}

export default Register;
