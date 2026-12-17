import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import SpaceBackground from "../components/SpaceBackground";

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
        <SpaceBackground>
        <div className="min-h-screen flex items-center justify-center p-8">
            <div className="bg-space-900/80 backdrop-blur-sm border border-purple-500/40 rounded-3xl p-8 max-w-md w-full">
                <h1 className="text-2xl font-bold font-display text-gold-400 mb-6">
                    Let's get to know you!
                </h1>
                {error && <p className="text-coral-400 text-sm mb-4">{error}</p>}
                {step == 1 && (
                    <div>
                        <label className="block text-ink-200 font-semibold mb-2">
                            How old are you?
                        </label>
                        <input type="number" 
                        value={age}
                        onChange={(e) => setAge(e.target.value)} 
                        className="w-full bg-space-800 border border-purple-500/30 rounded-xl px-3 py-2 mb-6 text-white placeholder-ink-200/50 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/30"
                        placeholder="Enter your age" />
                    <button
                    onClick={handleNext}
                    className="w-full gradient-btn text-space-950 font-display font-extrabold py-2 rounded-xl"
                    >
                        Next
                        </button>
                    </div>

                )}
                {step == 2 && (
                    <div>
                        <label className="block text-ink-200 font-semibold mb-2">What's your reading level?</label>
                        <div className="flex flex-col gap-2 mb-6">
                            {["beginner", "intermediate", "advanced"].map((level) => (
                                <label key={level} className="flex items-center gap-2 text-ink-200"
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
                className="w-full bg-space-800 border border-purple-500/30 text-ink-200 py-2 rounded-xl hover:text-white"
              >
                Back
              </button>
              <button
                onClick={handleNext}
                className="w-full gradient-btn text-space-950 font-display font-extrabold py-2 rounded-xl"
              >
                Next
              </button>
            </div>
                    </div>
                )}
            {step === 3 && (
                <div>
                    <label className="block text-ink-200 font-semibold mb-2">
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
                      ? "border-purple-400 bg-purple-500/20 text-white"
                      : "bg-space-800 border-purple-500/30 text-ink-200"}`}
                            >
                                {topic}

                            </button>
                        ))}
                    </div>
                        <div className="flex gap-2">
              <button
                onClick={handleBack}
                className="w-full bg-space-800 border border-purple-500/30 text-ink-200 py-2 rounded-xl hover:text-white"
              >
                Back
              </button>
              <button
                onClick={handleFinish}
                disabled={submitting}
                className="w-full gradient-btn text-space-950 font-display font-extrabold py-2 rounded-xl disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Finish"}
              </button>
            </div>
                </div>
            )}
            </div>
        </div>
        </SpaceBackground>
    )
}

export default Onboarding;
