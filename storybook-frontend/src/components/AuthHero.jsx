import { useEffect, useState } from "react";

const storyIdeas = [
  {
    title: "Mira and the Moon Garden",
    topic: "🌙",
    teaser: "A quiet garden blooms on the moon, and Mira discovers that every flower holds a tiny piece of home.",
  },
  {
    title: "The Reef That Lost Its Colors",
    topic: "🐠",
    teaser: "With a curious turtle as her guide, Nia follows a trail of clues to help bring a coral reef back to life.",
  },
  {
    title: "The Library in the Clouds",
    topic: "☁️",
    teaser: "A floating library has misplaced its map. One brave reader searches the sky for the story that can lead it home.",
  },
  {
    title: "A Robot for the Rainy Day",
    topic: "🤖",
    teaser: "When a little robot learns to listen, a rainy afternoon turns into an unexpected friendship.",
  },
];

function AuthHero() {
  const [activeIdea, setActiveIdea] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let intervalId;

    const syncRotation = () => {
      window.clearInterval(intervalId);
      if (!reduceMotion.matches) {
        intervalId = window.setInterval(() => {
          setActiveIdea((current) => (current + 1) % storyIdeas.length);
        }, 4000);
      }
    };

    syncRotation();
    reduceMotion.addEventListener("change", syncRotation);
    return () => {
      window.clearInterval(intervalId);
      reduceMotion.removeEventListener("change", syncRotation);
    };
  }, []);

  const idea = storyIdeas[activeIdea];

  return (
    <section className="hidden lg:block w-full max-w-2xl" aria-labelledby="auth-hero-title">
      <p className="text-sm font-extrabold uppercase tracking-[0.24em] text-ink-200 mb-4">
        A little wonder, one page at a time
      </p>
      <h1 id="auth-hero-title" className="font-display text-5xl xl:text-6xl leading-tight font-extrabold text-gold-400 mb-5">
        Make room for a story that feels like yours.
      </h1>
      <p className="text-lg text-ink-200 leading-relaxed max-w-xl mb-8">
        Children, families, and teachers can turn a favorite idea into a guided reading adventure that grows with each reader.
      </p>

      <div className="rounded-3xl border border-purple-500/40 bg-space-900/80 backdrop-blur-sm p-6 xl:p-8 shadow-[0_0_50px_-20px_rgba(124,92,255,0.55)]">
        <div className="flex items-center gap-4 mb-5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-purple-400/50 bg-space-800 text-3xl" aria-hidden="true">
            {idea.topic}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-200 mb-1">A story idea</p>
            <h2 className="font-display text-2xl text-gold-400">{idea.title}</h2>
          </div>
        </div>
        <p className="min-h-14 text-ink-200 leading-relaxed line-clamp-2" aria-live="polite">
          {idea.teaser}
        </p>
        <div className="flex justify-center gap-3 mt-6" aria-label="Choose a story idea">
          {storyIdeas.map((story, index) => (
            <button
              key={story.title}
              type="button"
              aria-label={`Show story idea: ${story.title}`}
              aria-pressed={activeIdea === index}
              onClick={() => setActiveIdea(index)}
              className={`h-3 w-3 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 focus-visible:ring-offset-2 focus-visible:ring-offset-space-900 ${activeIdea === index ? "bg-gold-400" : "bg-purple-400/50 hover:bg-purple-400"}`}
            />
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-4 mt-7 text-sm text-ink-200">
        <li className="flex gap-2"><span className="text-gold-400" aria-hidden="true">✦</span><span>Read stories page by page</span></li>
        <li className="flex gap-2"><span className="text-gold-400" aria-hidden="true">✦</span><span>Try a quiz after each story</span></li>
        <li className="flex gap-2"><span className="text-gold-400" aria-hidden="true">✦</span><span>Grow reading level over time</span></li>
      </ul>
    </section>
  );
}

export default AuthHero;
