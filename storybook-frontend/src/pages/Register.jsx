import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import StarField from "../components/StarField";
import FloatingBooks from "../components/FloatingBooks";
import ShootingStar from "../components/ShootingStar";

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
      setError("That name might be taken — try another adventurer name!");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      <StarField count={70} />
      <ShootingStar style={{ top: "18%", left: "5%", opacity: 0.9 }} />
      <ShootingStar
        style={{
          top: "60%",
          right: "10%",
          opacity: 0.6,
          animationDelay: "1.8s",
        }}
      />
      <ShootingStar
        style={{
          top: "38%",
          left: "20%",
          opacity: 0.4,
          animationDelay: "3.2s",
        }}
      />

      <FloatingBooks
        style={{ top: "8%", left: "4%", opacity: 0.55 }}
        delay={0}
        scale={1.1}
      />
      <FloatingBooks
        style={{ top: "15%", right: "5%", opacity: 0.45 }}
        delay={1.4}
        scale={0.85}
      />
      <FloatingBooks
        style={{ bottom: "14%", left: "5%", opacity: 0.4 }}
        delay={2.5}
        scale={0.75}
      />
      <FloatingBooks
        style={{ bottom: "20%", right: "4%", opacity: 0.5 }}
        delay={0.8}
        scale={1}
      />
      <div className="relative w-full max-w-md rounded-3xl border border-purple-500/40 bg-space-900/80 backdrop-blur-sm p-8 shadow-[0_0_60px_-15px_rgba(124,92,255,0.5)]">
        {/* Logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-purple-600 border border-purple-400 shadow-[0_0_25px_-5px_rgba(124,92,255,0.8)] flex items-center justify-center text-3xl mb-3">
            📖
          </div>
          <h1 className="font-heading text-4xl font-extrabold text-gold-400 tracking-wide">
            StoryBook
          </h1>
          <p className="text-ink-200 text-xs font-bold tracking-widest mt-1">
            ✨ AI STORIES FOR YOUNG ADVENTURERS ✨
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-space-800 rounded-xl p-1 mb-6">
          <Link
            to="/login"
            className="flex-1 py-2 rounded-lg text-center text-ink-200 font-bold text-sm hover:text-white transition"
          >
            🔑 Sign In
          </Link>
          <button
            type="button"
            className="flex-1 py-2 rounded-lg bg-purple-500 text-white font-bold text-sm"
          >
            🚀 Join Now
          </button>
        </div>

        {error && (
          <p className="text-coral-400 text-sm mb-4 text-center bg-red-500/10 border border-red-500/30 rounded-lg py-2">
            {error}
          </p>
        )}

        <form onSubmit={handlesubmit}>
          <label className="block text-ink-200 text-xs font-bold tracking-widest mb-2">
            YOUR NAME 🧙
          </label>
          <input
            type="text"
            placeholder="What do they call you, adventurer?"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full bg-space-800 border border-purple-500/30 rounded-xl px-4 py-3 mb-4 text-white placeholder-ink-200/50 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/30"
          />

          <label className="block text-ink-200 text-xs font-bold tracking-widest mb-2">
            YOUR EMAIL 📧
          </label>
          <input
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-space-800 border border-purple-500/30 rounded-xl px-4 py-3 mb-4 text-white placeholder-ink-200/50 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/30"
          />

          <label className="block text-ink-200 text-xs font-bold tracking-widest mb-2">
            SECRET PASSWORD 🔒
          </label>
          <div className="relative mb-4">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Your secret spell..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-space-800 border border-purple-500/30 rounded-xl px-4 py-3 pr-12 text-white placeholder-ink-200/50 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-lg"
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>

          <label className="block text-ink-200 text-xs font-bold tracking-widest mb-2">
            I AM A... 🎭
          </label>
          <div className="flex bg-space-800 rounded-xl p-1 mb-6">
            <button
              type="button"
              onClick={() => setRole("student")}
              className={`flex-1 py-2 rounded-lg font-bold text-sm transition ${
                role === "student"
                  ? "bg-purple-500 text-white"
                  : "text-ink-200 hover:text-white"
              }`}
            >
              🧒 Student
            </button>
            <button
              type="button"
              onClick={() => setRole("parent")}
              className={`flex-1 py-2 rounded-lg font-bold text-sm transition ${
                role === "parent"
                  ? "bg-purple-500 text-white"
                  : "text-ink-200 hover:text-white"
              }`}
            >
              👨‍👩‍👧 Parent/Teacher
            </button>
          </div>

          <button
            type="submit"
            className="gradient-btn animate-pulse-glow w-full mt-4 text-space-950 font-heading font-extrabold text-lg py-3 rounded-xl hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300"
          >
            🚀 Start My Adventure!
          </button>
        </form>

        <p className="text-center text-ink-200 text-sm mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-gold-400 font-bold underline">
            Sign in here!
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
