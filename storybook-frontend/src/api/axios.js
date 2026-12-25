import axios from "axios";
import { clearAuth } from "../auth/currentUser";

const PUBLIC_PATHS = ["/auth/login/", "/auth/register/", "/auth/refresh/"];
let refreshPromise = null;
let loginRedirectStarted = false;

function isPublicPath(url = "") {
    try {
        const pathname = new URL(url, "http://localhost").pathname.replace(/\/+$/, "");
        const normalizedPath = pathname.replace(/^\/api(?=\/)/, "");
        return PUBLIC_PATHS.some((path) => normalizedPath === path.replace(/\/$/, ""));
    } catch {
        return false;
    }
}

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"
})

api.interceptors.request.use((config) => {
    if (isPublicPath(config.url)) {
        if (typeof config.headers.delete === "function") {
            config.headers.delete("Authorization");
        } else {
            delete config.headers.Authorization;
            delete config.headers.authorization;
        }
        return config;
    }

    const token = localStorage.getItem('access')
    if (token){
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

function refreshAccessToken() {
    if (refreshPromise) return refreshPromise;

    const refresh = localStorage.getItem("refresh");
    if (!refresh) {
        return Promise.reject(new Error("No refresh token is available."));
    }

    const baseURL = api.defaults.baseURL.replace(/\/+$/, "");
    refreshPromise = axios.post(`${baseURL}/auth/refresh/`, { refresh })
        .then((response) => {
            const { access, refresh: rotatedRefresh } = response.data;
            if (!access) throw new Error("The refresh response did not include an access token.");

            localStorage.setItem("access", access);
            if (rotatedRefresh) localStorage.setItem("refresh", rotatedRefresh);
            return access;
        })
        .finally(() => {
            refreshPromise = null;
        });

    return refreshPromise;
}

function redirectToLogin() {
    if (loginRedirectStarted) return;

    loginRedirectStarted = true;
    clearAuth();
    window.location.assign("/login");
}

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (
            error.response?.status !== 401
            || !originalRequest
            || isPublicPath(originalRequest.url)
            || originalRequest._retry
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            const access = await refreshAccessToken();
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${access}`;
            return api(originalRequest);
        } catch {
            redirectToLogin();
            return Promise.reject(error);
        }
    },
);

export default api
