import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";

const TOPICS = ["animals", "space", "friendship", "adventure", "magic", "ocean"];

function Onboarding(){
    const [step, setStep] = useState(1);
    const [age, setAge] = useState("");
    const [learningLevel, setLearningLevel] = useState("beginner");
    const [selectedTopics, setSelectedTopics] = useState([]);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();
    
    const toggleTopic = (topic) => {
        setSelectedTopics((prev) => 
            prev.includes(topic)
            ? prev.filter((t) => t !== topic)
            : [...prev, topic]
        );
    };

    const handleNext = () => {
        setError("");
        if (step === 1 && (!age || age < 3 || age > 18)){
            setError("please enter a valid age between 3 and 18");
            return;
        }
        setStep((s) => s + 1);
    };

    const handleBack = () => {
        setError("");
        setStep((s) => s - 1);
    };

    const handleFinish = async () => {
        setError("");

        if (selectedTopics.length === 0){
            setError("Please select at least one topic.")
            return;
        };
        setSubmitting(true);

        try {
            await api.patch("/auth/me/",{
                age: Number(age),
                learning_level: learningLevel,
                favourite_topics: selectedTopics
            });
            navigate("/dashboard");
        } catch (error) {
            setError("Something went wrong saving your profile.");
        }finally{
            setSubmitting(false)
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-8">
            <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full">
                <h1 className="text-2xl font-bold mb-6">
                    Let's get to know you!
                </h1>
                {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
                {step == 1 && (
                    <div>
                        <label className="block font-semibold mb-2">
                            How old are you?
                        </label>
                        <input type="number" 
                        value={age}
                        onChange={(e) => setAge(e.target.value)} 
                        className="w-full border rounded px-3 py-2 mb-6"
                        placeholder="Enter your age" />
                    <button
                    onClick={handleNext}
                    className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
                    >
                        Next
                        </button>
                    </div>

                )}
                {step == 2 && (
                    <div>
                        <label className="block font-semibold mb-2">What's your reading level?</label>
                        <div className="flex flex-col gap-2 mb-6">
                            {["beginner", "intermediate", "advanced"].map((level) => (
                                <label key={level} className="flex item-center gap-2"
                                >
                                <input type="radio"
                                 name="learningLevel" 
                                 value={level}
                                 checked={learningLevel === level}
                                 onChange={(e) => setLearningLevel(e.target.value)} />
                                 <span className="capitalize">{level}</span>
                                </label>
                            ))}
                        </div>
                        <div className="flex gap-2">
              <button
                onClick={handleBack}
                className="w-full bg-slate-200 py-2 rounded hover:bg-slate-300"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
              >
                Next
              </button>
            </div>
                    </div>
                )}
            {step === 3 && (
                <div>
                    <label className="block font-semibold mb-2">
                        Pick your favourite topics
                    </label>
                    <div className="grid gird-cols-2 gap-2 mb-6">
                        {TOPICS.map((topic) => (
                            <button
                            key={topic}
                            type="button"
                            onClick={() => toggleTopic(topic)}
                            className={`px-3 py-2 rounded border capitalize ${
                    selectedTopics.includes(topic)
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-700 border-gray-300"}`}
                            >
                                {topic}

                            </button>
                        ))}
                    </div>
                        <div className="flex gap-2">
              <button
                onClick={handleBack}
                className="w-full bg-slate-200 py-2 rounded hover:bg-slate-300"
              >
                Back
              </button>
              <button
                onClick={handleFinish}
                disabled={submitting}
                className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Finish"}
              </button>
            </div>
                </div>
            )}
            </div>
        </div>
    )
}

export default Onboarding;