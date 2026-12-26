import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import SpaceBackground from "../components/SpaceBackground";
import { clearAuth, getCachedCurrentUser } from "../auth/currentUser";

function ParentHome() {
  const navigate = useNavigate();
  const user = getCachedCurrentUser();
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [stories, setStories] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [code, setCode] = useState("");
  const [linkError, setLinkError] = useState("");
  const [linkLoading, setLinkLoading] = useState(false);
  const fetchStudents = async () => {

    try {

      const response = await api.get("/supervision/linked-students/");
      setStudents(response.data);
    } catch {
      setError("Could not load linked students.");
    }
  };



  useEffect(() => { fetchStudents(); }, []);



  const selectStudent = async (student) => {

    setSelectedStudent(student);

    setLoading(true);

    setError("");

    try {

      const [storiesRes, attemptsRes] = await Promise.all([

        api.get(`/supervision/linked-students/${student.id}/stories/`),

        api.get(`/supervision/linked-students/${student.id}/quiz-attempts/`),

      ]);

      setStories(storiesRes.data);

      setAttempts(attemptsRes.data);

    } catch {

      setError("Could not load student progress.");

    } finally {

      setLoading(false);

    }

  };



  const unlinkStudent = async (studentId) => {

    if (!window.confirm("Unlink this student?")) return;

    try {

      await api.delete(`/supervision/linked-students/${studentId}/`);

      setStudents((items) => items.filter((s) => s.id !== studentId));

      if (selectedStudent?.id === studentId) {

        setSelectedStudent(null);

        setStories([]);

        setAttempts([]);

      }

    } catch {

      setError("Could not unlink student.");

    }

  };



  const handleLogout = () => {

    clearAuth();

    navigate("/login");

  };



  const linkStudent = async () => {

    setLinkLoading(true);

    setLinkError("");

    try {

      await api.post("/supervision/link/", { code });

      setLinkOpen(false);

      setCode("");

      fetchStudents();

    } catch (err) {

      setLinkError(err.response?.data?.detail || "Invalid or expired invite code.");

    } finally {

      setLinkLoading(false);

    }

  };



  return (

    <SpaceBackground>

      <main className="min-h-screen p-6">

        <section className="mx-auto w-full max-w-5xl">

          <div className="mb-6 flex items-center justify-between">

            <h1 className="font-display text-3xl font-extrabold text-gold-400">

              Welcome, {user?.username || "story friend"}!

            </h1>

                        <button
              type="button"
              onClick={() => { setLinkOpen(true); setCode(""); setLinkError(""); }}
              className="gradient-btn rounded-xl px-3 py-2 font-display font-extrabold text-space-950"
            >
              Link a student
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="gradient-btn rounded-xl px-4 py-2 font-display font-extrabold text-space-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Log out
            </button>
          </div>



          {error && (

            <p role="alert" className="mb-4 rounded-xl border border-coral-400/40 bg-space-900/80 p-3 text-coral-300">

              {error}

            </p>

          )}



          <div className="grid gap-6 md:grid-cols-[260px_1fr]">

            <aside className="rounded-3xl border border-purple-500/40 bg-space-900/80 p-4">

              <h2 className="mb-3 font-display text-lg font-bold text-gold-400">Linked students</h2>

              {students.length === 0 ? (

                <p className="text-sm text-ink-200/70">No students linked yet.</p>

              ) : (

                <ul className="space-y-2">

                  {students.map((student) => (

                    <li key={student.id} className="flex items-center justify-between gap-2">

                      <button

                        type="button"

                        onClick={() => selectStudent(student)}

                        className={`flex-1 rounded-xl px-3 py-2 text-left text-sm transition ${

                          selectedStudent?.id === student.id

                            ? "border border-purple-400/50 bg-purple-900/35 font-semibold text-gold-300"

                            : "border border-transparent text-ink-200 hover:bg-space-800 hover:text-white"

                        }`}

                      >

                        {student.username}

                      </button>

                      <button

                        type="button"

                        onClick={() => unlinkStudent(student.id)}

                        aria-label={`Unlink ${student.username}`}

                        className="rounded-lg p-1.5 text-ink-200/55 hover:bg-space-800 hover:text-coral-300"

                      >

                        ✕

                      </button>

                    </li>

                  ))}

                </ul>

              )}

            </aside>



            <section className="rounded-3xl border border-purple-500/40 bg-space-900/80 p-6">

              {!selectedStudent ? (

                <p className="text-ink-200">Select a student to view their stories and quiz scores.</p>

              ) : loading ? (

                <p className="text-ink-200">Loading…</p>

              ) : (

                <>

                  <h2 className="mb-4 font-display text-2xl font-bold text-gold-400">

                    {selectedStudent.username}

                  </h2>



                  <h3 className="mb-2 font-display text-lg font-bold text-gold-300">Stories</h3>

                  {stories.length === 0 ? (

                    <p className="mb-6 text-sm text-ink-200/70">No stories yet.</p>

                  ) : (

                    <ul className="mb-6 space-y-3">

                      {stories.map((story) => (

                        <li key={story.id} className="rounded-2xl border border-purple-500/30 bg-space-800/60 p-4">

                          <p className="font-semibold text-white">{story.title}</p>

                          <p className="text-sm text-ink-200">

                            {story.pages?.length ?? 0} pages · {story.age_group} · {story.art_style}

                          </p>

                          {story.pages?.length ? (

                            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">

                              {story.pages.map((page) => (

                                <div key={page.id} className="overflow-hidden rounded-xl border border-purple-500/20 bg-space-900/60">

                                  {page.image ? (

                                    <img src={page.image} alt={`Page ${page.page_number}`} className="h-24 w-full object-cover" />

                                  ) : (

                                    <div className="flex h-24 items-center justify-center text-2xl text-ink-200/40">✦</div>

                                  )}

                                </div>

                              ))}

                            </div>

                          ) : null}

                        </li>

                      ))}

                    </ul>

                  )}



                  <h3 className="mb-2 font-display text-lg font-bold text-gold-300">Quiz scores</h3>

                  {attempts.length === 0 ? (

                    <p className="text-sm text-ink-200/70">No quiz attempts yet.</p>

                  ) : (

                    <ul className="space-y-2">

                      {attempts.map((attempt) => (

                        <li key={attempt.id} className="flex items-center justify-between rounded-xl border border-purple-500/30 bg-space-800/60 px-4 py-2 text-sm text-ink-200">

                          <span>Score: {attempt.score}%</span>

                          <span>Time: {attempt.time_taken_sec}s</span>

                          <span>{new Date(attempt.submitted_at).toLocaleString()}</span>

                        </li>

                      ))}

                    </ul>

                  )}

                </>

              )}

            </section>

          </div>

        </section>

            </main>

      {linkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setLinkOpen(false)}>
          <div className="w-full max-w-md rounded-3xl border border-purple-500/40 bg-space-900/95 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-gold-400">Link a student</h2>
              <button type="button" onClick={() => setLinkOpen(false)} className="text-ink-200 hover:text-white">✕</button>
            </div>
            {linkError && <p className="mb-3 text-sm text-coral-300">{linkError}</p>}
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter invite code"
              className="mb-4 w-full rounded-xl border border-purple-500/30 bg-space-800 px-3 py-2 text-white focus:outline-none focus:border-purple-400"
            />
            <button
              type="button"
              onClick={linkStudent}
              disabled={linkLoading || !code.trim()}
              className="gradient-btn w-full rounded-xl px-4 py-2 font-display font-extrabold text-space-950 disabled:opacity-50"
            >
              {linkLoading ? "Linking…" : "Link student"}
            </button>
          </div>
        </div>
      )}
    </SpaceBackground>
  );
}

export default ParentHome;

