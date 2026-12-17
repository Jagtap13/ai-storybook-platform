import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Register from "./pages/Register.jsx";
import ProtectedRoute from "./components/ProtectedRoute";
import Quiz from './pages/Quiz';
import QuizResults from './pages/QuizResults';
import StoryReader from './pages/StoryReader';
import Onboarding from "./pages/Onboarding";
import ParentHome from "./pages/ParentHome";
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
            <ProtectedRoute allowedRoles={["student"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/story/:id"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <StoryReader />
            </ProtectedRoute>
          }
        />
      <Route path="/quiz/:id" 
      element={
      <ProtectedRoute allowedRoles={["student"]}>
        <Quiz />
        </ProtectedRoute>
      } />
      <Route path="/quiz-results/:id" 
      element={
      <ProtectedRoute allowedRoles={["student"]}>
        <QuizResults />
        </ProtectedRoute>
      } />
      <Route path="/onboarding"
      element={
        <ProtectedRoute allowedRoles={["student"]}>
          <Onboarding />
        </ProtectedRoute>
      }></Route>
      <Route
        path="/parent"
        element={
          <ProtectedRoute allowedRoles={["parent"]}>
            <ParentHome />
          </ProtectedRoute>
        }
      />
      </Routes>
    </>
  );
}
export default App;
