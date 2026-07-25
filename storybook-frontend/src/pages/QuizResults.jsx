import { useLocation, useParams, Link } from "react-router-dom";

function QuizResults() {
    const location = useLocation();
    const { id } = useParams();
    const data = location.state
    
    if(!data){
        return (
            <div className="p-8">
                <p className="text-red-500 mb-4">No result to show.</p>
                <Link to ="/dashboard" className="text-blue-600">
                ← Back to Dashboard
                </Link>
            </div>
        )
    }
    return (
        <div className="min-h-screen bg-slate-100 p-8 flex flex-col items-center">
            <Link to = "/dashboard" className="self-start text-blue-600 mb-4">
            ← Back to Dashboard
            </Link>
        <div className="bg-white rounded-lg shadow-md p-8 max-w-xl w-full">
            <h1 className="text-2xl font-bold mb-2">Quiz Results</h1>
            <p className="text-4xl font-bold text-blue-600 mb-6">
                {data.score}%
            </p>
            <p className="text-gray-600 mb-6">
                You got {data.correct_count} out of {data.total_question} correct.
            </p>
            <div className="space-y-4">
                {data.result.map((r) => (
                    <div 
                    key={r.question_id}
                    className={`p-4 rounded border ${
                        r.is_correct
                        ? "bg-green-50 border-green-300"
                        : "bg-red-50 border-red-300"
                        }`}>
                            <p className="font-semibold mb-1">
                                {r.question_text}
                            </p>
                            <p className="text-sm">
                                Your answer: {" "}
                                <span className={r.is_correct ? "text-green-700" : "text-red-700"}>
                                    {r.submitted_answer || "(no answer)"}
                                </span>
                            </p>
                            {!r.is_correct && (
                                <p className="text-sm text-grey-600">
                                    Correct answer: {r.correct_answer}
                                </p>
                            )}
                 </div>
                ))}
            </div>
        </div>
        </div>
    )
}
export default QuizResults
    