import { useLocation, Link } from "react-router-dom";
import SpaceBackground from "../components/SpaceBackground";

function QuizResults() {
    const location = useLocation();
    const data = location.state
    
    if(!data){
        return (
            <SpaceBackground><div className="min-h-screen p-8">
                <p className="text-coral-400 mb-4">No result to show.</p>
                <Link to ="/dashboard" className="text-ink-200 hover:text-white">
                ← Back to Dashboard
                </Link>
            </div></SpaceBackground>
        )
    }
    return (
        <SpaceBackground>
        <div className="min-h-screen p-8 flex flex-col items-center">
            <Link to = "/dashboard" className="self-start text-ink-200 hover:text-white mb-4">
            ← Back to Dashboard
            </Link>
        <div className="bg-space-900/80 backdrop-blur-sm border border-purple-500/40 rounded-3xl p-8 max-w-xl w-full">
            <h1 className="text-2xl font-bold font-display text-gold-400 mb-2">Quiz Results</h1>
            <p className="text-4xl font-bold text-gold-400 mb-6">
                {data.score}%
            </p>
            <p className="text-ink-200 mb-6">
                You got {data.correct_count} out of {data.total_question} correct.
            </p>
            <div className="space-y-4">
                {data.result.map((r) => (
                    <div 
                    key={r.question_id}
                    className={`p-4 rounded border ${
                        r.is_correct
                        ? "bg-green-500/10 border-green-500/40 text-green-300"
                        : "bg-red-500/10 border-red-500/40 text-red-300"
                        }`}>
                            <p className="font-semibold mb-1">
                                {r.question_text}
                            </p>
                            <p className="text-sm">
                                Your answer: {" "}
                                <span className={r.is_correct ? "text-green-300" : "text-red-300"}>
                                    {r.submitted_answer || "(no answer)"}
                                </span>
                            </p>
                            {!r.is_correct && (
                                <p className="text-sm text-ink-200">
                                    Correct answer: {r.correct_answer}
                                </p>
                            )}
                            {r.explanation && <p className="mt-2 text-sm text-ink-200">{r.explanation}</p>}
                 </div>
                ))}
            </div>
        </div>
        </div>
        </SpaceBackground>
    )
}
export default QuizResults
