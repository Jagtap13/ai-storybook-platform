import { useState, useEffect, useRef } from "react";
import {useParams, useNavigate, Link} from "react-router-dom"
import api from "../api/axios"
import SpaceBackground from "../components/SpaceBackground";

function Quiz() {
    const { id } = useParams(); //this is the story id
    const navigate = useNavigate();

    const [quiz, setQuiz] = useState(null);
    const [answers, setAnswers] = useState({});
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const startTimeRef = useRef(null);

    useEffect(() =>{
        const loadQuiz = async() => {
            try{
                //Try generating a quiz for this story
                const response = await api.post(`/quizzes/generate/${id}/`);
                setQuiz(response.data);
                startTimeRef.current = Date.now();
            }
            catch(err){
                setError("Could not load and the generate quiz for this story");
            }
        };
        loadQuiz();
    }, [id]);
    const handleAnswerChange = (questionId, value) => {
        setAnswers((prev) => ({ ...prev, [questionId]:value }));

    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        const elapsedSeconds = startTimeRef.current === null
            ? 0
            : Math.round((Date.now() - startTimeRef.current) / 1000);
        const timeTaken = Math.min(10800, Math.max(0, elapsedSeconds));

        try {
            const response = await api.post(`/quizzes/${quiz.id}/submit/`,{
                answers,
                time_taken_sec: timeTaken,
            });
            navigate(`/quiz-results/${quiz.id}`,{ state: response.data });
        } catch (error) {
            setError("Failed to submit Quiz!!!");
        } finally{
            setSubmitting(false);
        }
    };
    if (error) {
        return <SpaceBackground decorations={false} starCount={30}><p className="p-8 text-coral-400">{ error }</p></SpaceBackground>
    }
    if (!quiz){
        return <SpaceBackground decorations={false} starCount={30}><p className="p-8 text-ink-200">Loading quiz....</p></SpaceBackground>
    }
    return (
        <SpaceBackground decorations={false} starCount={30}>
        <div className="min-h-screen p-8 flex flex-col items-center">
            <Link to={`/story/${id}`} className="self-start text-ink-200 hover:text-white mb-4">
            ← Back to Story
            </Link>
        <form action="" onSubmit={handleSubmit}
        className="bg-space-900/80 backdrop-blur-sm border border-purple-500/40 rounded-3xl p-8 max-w-xl w-full"
        >
            <h1 className="text-2xl font-bold font-display text-gold-400 mb-6">Quiz Time!</h1>
        {quiz.questions.map((q, index) => (
            <div className="mb-6" key={q.id}>
                <p className="font-semibold text-white mb-2">
                {index + 1 }. {q.question_text}
                </p>

                {q.options.map((option) => (
                    <label key={option} className={`flex items-center gap-2 mb-2 p-3 rounded-xl border cursor-pointer ${answers[q.id] === option ? "border-purple-400 bg-purple-500/20 text-white" : "border-purple-500/30 bg-space-800 text-ink-200"}`}>
                        <input 
                        type="radio"
                        name = {`question-${q.id}`}
                        value={option}
                        checked={answers[q.id] === option}
                        onChange={() => handleAnswerChange(q.id,option)} 
                        />
                        {option}
                    </label>
                ))}
            </div>
        ))}
        <button
        type="submit"
        disabled={submitting}
        className="w-full gradient-btn text-space-950 font-display font-extrabold py-2 rounded-xl disabled:opacity-50">
            {submitting ? "Submitting..." : "Submit Quiz"}
        </button>
        </form>
        </div>
        </SpaceBackground>
    );

}
export default Quiz;
