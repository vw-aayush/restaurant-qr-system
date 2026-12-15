
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
    ChefHat,
    RefreshCw,
    Armchair,
    User,
    Flame,
    BellRing,
    ClipboardList,
    ArrowRight,
    AlertCircle,
    Check,
    CheckCheck,
    UtensilsCrossed,
    LogOut,
} from "lucide-react";

import api from "../services/api";
import "./css/KitchenDisplay.css";

const REFRESH_MS = 5000;

const STATUS_FLOW = {
    pending: {
        label: "New order",
        next: "preparing",
        action: "Start Preparing",
        icon: BellRing,
    },
    preparing: {
        label: "Preparing",
        next: "ready",
        action: "Mark Ready",
        icon: Flame,
    },
    ready: {
        label: "Ready to serve",
        icon: Check,
    },
    completed: {
        label: "Completed",
        next: null,
        action: null,
        icon: CheckCheck,
    },
};

const FILTERS = [
    { key: "all", label: "Active Orders", icon: ClipboardList },
    { key: "pending", label: "Pending", icon: BellRing },
    { key: "preparing", label: "Preparing", icon: Flame },
    { key: "ready", label: "Ready", icon: Check },
    { key: "completed", label: "Completed", icon: CheckCheck },
];

const HIDDEN_STATUSES = [
    "cancelled",
    "canceled",
    "rejected",
    "delivered",
    "served",
    "refunded",
];

const STATUS_ALIASES = {
    new: "pending",
    placed: "pending",
    confirmed: "pending",
    accepted: "pending",
    received: "pending",
    cooking: "preparing",
    in_progress: "preparing",
    processing: "preparing",
    prepared: "ready",
    done: "ready",
};

const getKitchenStatus = (rawStatus) => {
    const status = String(rawStatus || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    if (STATUS_FLOW[status]) return status;
    if (STATUS_ALIASES[status]) return STATUS_ALIASES[status];
    if (HIDDEN_STATUSES.includes(status)) return null;

    return "pending";
};

function KitchenDisplay() {
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshing, setRefreshing] = useState(false);
    const [updatingId, setUpdatingId] = useState(null);
    const [loggingOut, setLoggingOut] = useState(false);
    const [filter, setFilter] = useState("all");
    const [lastUpdated, setLastUpdated] = useState(null);

    // FETCH ORDERS
    const fetchOrders = useCallback(async (manual = false) => {
        try {
            if (manual) setRefreshing(true);

            const response = await api.get("/admin/orders", {
                params: { kitchen: 1 },
            });

            let data = response?.data;

            while (data && !Array.isArray(data) && data.data !== undefined) {
                data = data.data;
            }

            setOrders(Array.isArray(data) ? data : []);
            setLastUpdated(new Date());
            setError("");
        } catch (err) {
            console.error("Error fetching kitchen orders:", err);

            setError(
                err.response?.data?.message ||
                "Unable to refresh orders. Retrying automatically."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // UPDATE ORDER STATUS
    const updateStatus = async (id, status) => {
        if (updatingId !== null) return;

        try {
            setUpdatingId(id);

            await api.put(`/admin/orders/${id}/status`, {
                status,
            });

            await fetchOrders();

            toast.success(
                status === "preparing"
                    ? "Order preparation started!"
                    : "Order marked as ready!"
            );

            setError("");
        } catch (err) {
            console.error("Kitchen status update error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update order status. Please try again."
            );

            await fetchOrders();
        } finally {
            setUpdatingId(null);
        }
    };

    // LOGOUT
    const handleLogout = async () => {
        if (loggingOut) return;

        try {
            setLoggingOut(true);

            await api.post("/logout");
        } catch (error) {
            console.error("Logout API error:", error);
        } finally {
            localStorage.removeItem("auth_token");
            localStorage.removeItem("auth_user");

            toast.success("Logged out successfully!");

            navigate("/login", { replace: true });
        }
    };

    // AUTO REFRESH
    useEffect(() => {
        fetchOrders();

        const interval = setInterval(() => {
            fetchOrders();
        }, REFRESH_MS);

        return () => clearInterval(interval);
    }, [fetchOrders]);

    // NORMALIZE ORDERS
    const activeOrders = useMemo(
        () =>
            orders
                .map((order) => ({
                    ...order,
                    kitchenStatus: getKitchenStatus(order.status),
                }))
                .filter((order) => order.kitchenStatus)
                .sort(
                    (a, b) =>
                        new Date(a.created_at || 0) -
                        new Date(b.created_at || 0)
                ),
        [orders]
    );

    // COUNTS
    const counts = useMemo(
        () => ({
            all: activeOrders.filter(
                (order) => order.kitchenStatus !== "completed"
            ).length,

            pending: activeOrders.filter(
                (order) => order.kitchenStatus === "pending"
            ).length,

            preparing: activeOrders.filter(
                (order) => order.kitchenStatus === "preparing"
            ).length,

            ready: activeOrders.filter(
                (order) => order.kitchenStatus === "ready"
            ).length,

            completed: activeOrders.filter(
                (order) => order.kitchenStatus === "completed"
            ).length,
        }),
        [activeOrders]
    );

    // FILTER ORDERS
    const visibleOrders = useMemo(() => {
        if (filter === "completed") {
            return activeOrders
                .filter((order) => order.kitchenStatus === "completed")
                .reverse();
        }

        if (filter === "all") {
            return activeOrders.filter(
                (order) => order.kitchenStatus !== "completed"
            );
        }

        return activeOrders.filter(
            (order) => order.kitchenStatus === filter
        );
    }, [activeOrders, filter]);

    // LOADING
    if (loading) {
        return (
            <div className="kds kds-center">
                <div className="kds-loader">
                    <span />
                    <ChefHat size={26} />
                </div>

                <h2>Loading kitchen orders</h2>
                <p>Getting the latest tickets ready for you.</p>
            </div>
        );
    }

    return (
        <div className="kds">

            {/* HEADER */}
            <header className="kds-header">

                <div className="kds-title">
                    <span className="kds-title-icon">
                        <ChefHat size={26} />
                    </span>

                    <div>
                        <h1>Kitchen Display</h1>
                        <p>Prepare orders in the order they arrive.</p>
                    </div>
                </div>

                <div className="kds-header-actions">

                    <span className="kds-live">
                        <i />
                        Live

                        {lastUpdated && (
                            <small>
                                Updated{" "}
                                {lastUpdated.toLocaleTimeString("en-IN", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                })}
                            </small>
                        )}
                    </span>

                    <button
                        type="button"
                        className="kds-refresh"
                        onClick={() => fetchOrders(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "kds-spin" : ""}
                        />
                        Refresh
                    </button>

                    {/* LOGOUT */}
                    <button
                        type="button"
                        className="kds-logout"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={16} />
                        {loggingOut ? "Logging out..." : "Logout"}
                    </button>

                </div>

            </header>

            {/* ERROR */}
            {error && (
                <div className="kds-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* STATS AND FILTERS */}
            <section
                className="kds-stats"
                aria-label="Order filters"
            >
                {FILTERS.map((item) => {
                    const Icon = item.icon;

                    return (
                        <button
                            key={item.key}
                            type="button"
                            className={`kds-stat ${item.key} ${
                                filter === item.key ? "active" : ""
                            }`}
                            onClick={() => setFilter(item.key)}
                        >
                            <span className="kds-stat-icon">
                                <Icon size={22} />
                            </span>

                            <span className="kds-stat-copy">
                                <b>{counts[item.key]}</b>
                                <small>{item.label}</small>
                            </span>
                        </button>
                    );
                })}
            </section>

            {/* ORDERS */}
            {visibleOrders.length === 0 ? (
                <div className="kds-empty">
                    <span className="kds-empty-icon">
                        <UtensilsCrossed size={34} />
                    </span>

                    <h3>
                        {filter === "all"
                            ? "No active orders right now"
                            : `No ${filter} orders`}
                    </h3>

                    <p>
                        {filter === "completed"
                            ? "The latest completed orders will appear here."
                            : "New orders will appear here automatically. Time to keep the kitchen ready."}
                    </p>
                </div>
            ) : (
                <section className="kds-grid">

                    {visibleOrders.map((order) => {
                        const flow = STATUS_FLOW[order.kitchenStatus];
                        const StatusIcon = flow.icon;

                        const tableName =
                            order.restaurant_table?.table_name ||
                            order.restaurant_table?.table_number ||
                            "-";

                        const busy = updatingId === order.id;

                        return (
                            <article
                                key={order.id}
                                className={`kds-card ${order.kitchenStatus}`}
                            >

                                {/* CARD HEADER */}
                                <div className="kds-card-top">
                                    <div>
                                        <span className="kds-order-no">
                                            Order #{order.id}
                                        </span>

                                        <div className="kds-meta">
                                            <span className="kds-table">
                                                <Armchair size={14} />
                                                Table {tableName}
                                            </span>
                                        </div>
                                    </div>

                                    <span
                                        className={`kds-status ${order.kitchenStatus}`}
                                    >
                                        <StatusIcon size={14} />
                                        {flow.label}
                                    </span>
                                </div>

                                {/* CUSTOMER */}
                                <div className="kds-customer">
                                    <User size={15} />
                                    <span>
                                        {order.customer_name || "Guest"}
                                    </span>
                                </div>

                                {/* ITEMS */}
                                <ul className="kds-items">
                                    {order.items?.map((item) => (
                                        <li key={item.id}>
                                            <b className="kds-qty">
                                                {item.quantity}×
                                            </b>

                                            <span>{item.item_name}</span>
                                        </li>
                                    ))}
                                </ul>

                                {/* FOOTER */}
                                <div className="kds-card-foot">

                                    <div className="kds-total">
                                        <small>Total</small>

                                        <strong>
                                            ₹
                                            {Number(
                                                order.total_amount || 0
                                            ).toFixed(2)}
                                        </strong>
                                    </div>

                                    {flow.next && (
                                        <button
                                            type="button"
                                            className={`kds-action ${order.kitchenStatus}`}
                                            disabled={
                                                busy || updatingId !== null
                                            }
                                            onClick={() =>
                                                updateStatus(
                                                    order.id,
                                                    flow.next
                                                )
                                            }
                                        >
                                            {busy ? (
                                                <>
                                                    <span className="kds-btn-spinner" />
                                                    Updating...
                                                </>
                                            ) : (
                                                <>
                                                    {flow.action}
                                                    <ArrowRight size={17} />
                                                </>
                                            )}
                                        </button>
                                    )}

                                </div>

                            </article>
                        );
                    })}

                </section>
            )}

        </div>
    );
}

export default KitchenDisplay;
