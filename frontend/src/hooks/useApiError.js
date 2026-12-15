
import { useState, useCallback } from "react";
import { errorMessage } from "../services/api";

function useApiError() {
    const [error, setError] = useState("");

    const handleError = useCallback((err, fallback) => {
        const message = errorMessage(err, fallback);
        setError(message);
        return message;
    }, []);

    const clearError = useCallback(() => {
        setError("");
    }, []);

    return {
        error,
        setError,
        handleError,
        clearError,
    };
}

export default useApiError;
