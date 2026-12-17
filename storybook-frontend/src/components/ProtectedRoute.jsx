import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import SpaceBackground from "./SpaceBackground";
import { clearAuth, getCachedCurrentUser, getCurrentUser } from "../auth/currentUser";

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("access");
  const [user, setUser] = useState(() => getCachedCurrentUser());
  const [loading, setLoading] = useState(Boolean(token) && !getCachedCurrentUser());
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setUser(null);
      return undefined;
    }

    const cachedUser = getCachedCurrentUser();
    if (cachedUser) {
      setUser(cachedUser);
      setLoading(false);
      return undefined;
    }

    let active = true;
    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((requestError) => {
        if (!active) return;
        if ([401, 403].includes(requestError.response?.status)) {
          clearAuth();
          setUser(null);
        } else {
          setError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (!token || (!loading && !user)) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return (
      <SpaceBackground>
        <div className="min-h-screen flex items-center justify-center p-8">
          <p className="rounded-3xl border border-purple-500/40 bg-space-900/80 p-8 text-ink-200 backdrop-blur-sm">
            Checking your account...
          </p>
        </div>
      </SpaceBackground>
    );
  }

  if (error) {
    return (
      <SpaceBackground>
        <div className="min-h-screen flex items-center justify-center p-8">
          <p className="rounded-3xl border border-purple-500/40 bg-space-900/80 p-8 text-ink-200 backdrop-blur-sm">
            We couldn't check your account. Please refresh to try again.
          </p>
        </div>
      </SpaceBackground>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === "parent" ? "/parent" : "/dashboard"} replace />;
  }

  return children;
}

export default ProtectedRoute;
