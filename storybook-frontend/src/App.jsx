import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Register from "./pages/Register.jsx";
import ProtectedRoute from "./components/ProtectedRoute";
import Quiz from './pages/Quiz';
import QuizResults from './pages/QuizResults';
import StoryReader from './pages/StoryReader';
import Onboarding from "./pages/Onboarding";
import "./App.css";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/story/:id"
          element={
            <ProtectedRoute>
              <StoryReader />
            </ProtectedRoute>
          }
        />
      <Route path="/quiz/:id" 
      element={
      <ProtectedRoute>
        <Quiz />
        </ProtectedRoute>
      } />
      <Route path="/quiz-results/:id" 
      element={
      <ProtectedRoute>
        <QuizResults />
        </ProtectedRoute>
      } />
      <Route path="/onboarding"
      element={
        <ProtectedRoute>
          <Onboarding />
        </ProtectedRoute>
      }></Route>
      </Routes>
    </>
  );
}
export default App;
