import axios from "axios";

export const API_URL = (
    import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const api = axios.create({
    baseURL: `${API_URL}/api`,
    headers: {
        Accept: "application/json",
    },
    timeout: 15000,
});

// Common API Error Message Helper
export const errorMessage = (
    error,
    fallback = "Something went wrong."
) => {
    const data = error?.response?.data;

    if (data?.message) {
        return data.message;
    }

    if (data?.errors) {
        const firstError = Object.values(data.errors).flat()[0];

        if (firstError) {
            return firstError;
        }
    }

    if (error?.request && !error?.response) {
        return "Unable to connect to the server. Please check your connection.";
    }

    return fallback;
};

// Automatically Send Login Token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("auth_token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Global API Error Handler
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;

        // Ignore 401 here; authentication handling is managed separately.
        if (status === 401) {
            return Promise.reject(error);
        }

        if (status) {
            window.dispatchEvent(
                new CustomEvent("global-api-error", {
                    detail: {
                        status,
                        message: errorMessage(error),
                    },
                })
            );
        } else if (error.request) {
            window.dispatchEvent(
                new CustomEvent("global-api-error", {
                    detail: {
                        status: "NETWORK",
                        message: errorMessage(error),
                    },
                })
            );
        }

        return Promise.reject(error);
    }
);

// Laravel Storage Image URL Helper
export const imageUrl = (path) => {
    if (!path) return null;

    const imagePath = String(path).trim();

    if (!imagePath) return null;

    if (/^https?:\/\//i.test(imagePath)) {
        return imagePath;
    }

    const cleanPath = imagePath
        .replace(/^\/+/, "")
        .replace(/^storage\//i, "");

    return `${API_URL}/storage/${cleanPath}`;
};

export default api;
