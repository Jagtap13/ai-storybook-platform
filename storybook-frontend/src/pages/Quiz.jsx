import { useState, useEffect } from "react";
import {useParams, useNavigate, Link} from "react-router-dom"
import api from "../api/axios"

function Quiz() {
    const { id } = useParams(); //this is the story id
    const navigate = useNavigate();

    const [quiz, setQuiz] = useState(null);
    const [answers, setAnswers] = useState({});
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() =>{
        const loadQuiz = async() => {
            try{
                //Try generating a quiz for this story
                const response = await api.post(`/quizzes/generate/${id}/`);
                setQuiz(response.data);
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

        try {
            const response = await api.post(`/quizzes/${quiz.id}/submit/`,{
                answers,
            });
            navigate(`/quiz-results/${quiz.id}`,{ state: response.data });
        } catch (error) {
            setError("Failed to submit Quiz!!!");
        } finally{
            setSubmitting(false);
        }
    };
    if (error) {
        return <p className="p-8 text-red-500">{ error }</p>
    }
    if (!quiz){
        return <p className="p-8">Loading quiz....</p>
    }
    return (
        <div className="min-h-screen bg-slate-100 p-8 flex flex-col items-center">
            <Link to={`/story/${id}`} className="self-start text-blue-600 mb-4">
            ← Back to Story
            </Link>
        <form action="" onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-md p-8 max-w-xl w-full"
        >
            <h1 className="text-2xl font-bold mb-6">Quiz Time!</h1>
        {quiz.questions.map((q, index) => (
            <div className="mb-6" key={q.id}>
                <p className="font-semibold mb-2">
                {index + 1 }. {q.question_text}
                </p>

                {q.options.map((option) => (
                    <label key={option} className="flex items-center gap-2 mb-1">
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
        className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50">
            {submitting ? "Submitting..." : "Submit Quiz"}
        </button>
        </form>
        </div>
    );

}
export default Quiz;