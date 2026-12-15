// Shared order helpers used by Admin, Kitchen and Customer pages.

export const STATUS = {
    pending: { label: "New", long: "New order" },
    preparing: { label: "Preparing", long: "Being prepared" },
    ready: { label: "Ready", long: "Ready to serve" },
    completed: { label: "Completed", long: "Completed" },
    cancelled: { label: "Cancelled", long: "Cancelled" },
};

export const STATUS_KEYS = Object.keys(STATUS);
export const ACTIVE_STATUSES = ["pending", "preparing", "ready"];

// The one-step-forward action for each status
export const NEXT_STATUS = {
    pending: "preparing",
    preparing: "ready",
    ready: "completed",
};

export const NEXT_LABEL = {
    pending: "Start preparing",
    preparing: "Mark ready",
    ready: "Mark served",
};

export const PREP_TIME_OPTIONS = [10, 15, 20, 25, 30, 45];
export const DEFAULT_PREP_MINUTES = 15;

export const isActive = (order) => ACTIVE_STATUSES.includes(order.status);

export const tableLabel = (order) =>
    order?.restaurant_table?.table_name ||
    order?.restaurant_table?.table_number ||
    "N/A";

export const money = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export const itemCount = (order) =>
    (order?.items || []).reduce((sum, i) => sum + Number(i.quantity || 0), 0);

const toDate = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
};

export const formatTime = (value) => {
    const d = toDate(value);
    return d
        ? d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
        : "—";
};

export const formatDateTime = (value, empty = "—") => {
    const d = toDate(value);
    return d
        ? d.toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
          })
        : empty;
};

export const isToday = (value) => {
    const d = toDate(value);
    return !!d && d.toDateString() === new Date().toDateString();
};

// Whole minutes elapsed between a timestamp and "now" (ms)
export const minutesSince = (value, now = Date.now()) => {
    const d = toDate(value);
    return d ? Math.max(0, Math.floor((now - d.getTime()) / 60000)) : 0;
};

export const timeAgo = (value, now = Date.now()) => {
    const d = toDate(value);
    if (!d) return "—";
    const mins = Math.floor((now - d.getTime()) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ${mins % 60}m ago`;
    return formatDateTime(value);
};

// mm:ss style clock for kitchen timers
export const clock = (value, now = Date.now()) => {
    const d = toDate(value);
    if (!d) return "00:00";
    const total = Math.max(0, Math.floor((now - d.getTime()) / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

// When the kitchen promised the order would be ready (Date | null)
export const estimatedReadyAt = (order) => {
    const start = toDate(order?.preparing_at);
    const mins = Number(order?.estimated_preparation_minutes);
    if (!start || !mins) return null;
    return new Date(start.getTime() + mins * 60000);
};

// Minutes left until promised time. Negative = overdue. null = unknown.
export const minutesLeft = (order, now = Date.now()) => {
    const eta = estimatedReadyAt(order);
    if (!eta) return null;
    // never show more than the promised time (guards against small server/browser clock skew)
    return Math.min(Number(order.estimated_preparation_minutes), Math.ceil((eta.getTime() - now) / 60000));
};

// Kitchen urgency based on how long a not-yet-finished order has waited
export const urgency = (order, now = Date.now()) => {
    if (order.status === "preparing") {
        const left = minutesLeft(order, now);
        if (left !== null) return left < 0 ? "late" : left <= 3 ? "warn" : "ok";
    }
    if (order.status === "pending") {
        const waited = minutesSince(order.created_at, now);
        return waited >= 10 ? "late" : waited >= 5 ? "warn" : "ok";
    }
    return "ok";
};
