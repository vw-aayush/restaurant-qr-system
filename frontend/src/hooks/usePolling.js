import { useEffect, useRef } from "react";

// Calls `callback` immediately and then every `intervalMs`.
// Pauses while the tab is hidden and refreshes as soon as it becomes visible.
export default function usePolling(callback, intervalMs = 10000, enabled = true) {
    const saved = useRef(callback);

    useEffect(() => {
        saved.current = callback;
    }, [callback]);

    useEffect(() => {
        if (!enabled) return undefined;

        const run = () => saved.current?.();
        run();

        const id = setInterval(() => {
            if (!document.hidden) run();
        }, intervalMs);

        const onVisible = () => {
            if (!document.hidden) run();
        };
        document.addEventListener("visibilitychange", onVisible);

        return () => {
            clearInterval(id);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [intervalMs, enabled]);
}
