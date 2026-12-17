// Tiny localStorage wrapper that never throws (private mode, quota, SSR...)
export const store = {
    get(key, fallback = null) {
        try {
            const raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch {
            return fallback;
        }
    },
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch {
            /* ignore */
        }
    },
};

export const KEYS = {
    table: "restroqr:table-token",
    customer: "restroqr:customer",
    orders: "restroqr:orders",
};

// Remember an order id so the customer can find tracking again
export const rememberOrder = (id, token, trackingToken) => {
    const list = store.get(KEYS.orders, []).filter((o) => o.id !== id);
    list.unshift({ id, token, trackingToken, at: Date.now() });
    store.set(KEYS.orders, list.slice(0, 10));
};
