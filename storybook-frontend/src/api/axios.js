import axios from "axios";

const PUBLIC_PATHS = ["/auth/login/", "/auth/register/", "/auth/refresh/"];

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

export default api
