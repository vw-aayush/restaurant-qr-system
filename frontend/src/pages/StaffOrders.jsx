
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
    ClipboardList,
    RefreshCw,
    Armchair,
    User,
    Check,
    CheckCheck,
    Bike,
    AlertCircle,
    UtensilsCrossed,
    LogOut,
    Clock,
} from "lucide-react";

import api, { errorMessage } from "../services/api";
import useNow from "../hooks/useNow";
import { tableLabel, money, timeAgo, isToday } from "../utils/orders";

import "./css/StaffOrders.css";

const REFRESH_MS = 5000;

const FILTERS = [
    { key: "ready", label: "Staff Orders", icon: ClipboardList },
    { key: "completed", label: "Delivered Today", icon: CheckCheck },
];

function StaffOrders() {
    const navigate = useNavigate();
    const now = useNow(30000);

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState("ready");
    const [busyId, setBusyId] = useState(null);
    const [loggingOut, setLoggingOut] = useState(false);
    const [dismissed, setDismissed] = useState(false);

    // FETCH STAFF ORDERS
    const fetchOrders = useCallback(async (showLoader = false) => {
        try {
            if (showLoader) {
                setLoading(true);
            }

            const response = await api.get("/staff/orders");

            if (response.data?.success) {
                setOrders(response.data.data || []);
                setError("");
                setDismissed(false);
            } else {
                setError(
                    response.data?.message || "Unable to load staff orders."
                );
            }
        } catch (err) {
            console.error("Fetch staff orders error:", err);

            setError(
                errorMessage(err, "Unable to load staff orders.")
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // INITIAL LOAD + AUTO REFRESH
    useEffect(() => {
        fetchOrders(true);

        const interval = setInterval(() => {
            fetchOrders(false);
        }, REFRESH_MS);

        return () => clearInterval(interval);
    }, [fetchOrders]);

    // READY ORDERS
    const readyOrders = useMemo(() => {
        return orders
            .filter((order) => order.status === "ready")
            .sort(
                (a, b) =>
                    new Date(a.created_at) - new Date(b.created_at)
            );
    }, [orders]);

    // DELIVERED ORDERS TODAY
    const doneToday = useMemo(() => {
        return orders
            .filter(
                (order) =>
                    order.status === "completed" &&
                    isToday(
                        order.completed_at ||
                        order.updated_at ||
                        order.created_at
                    )
            )
            .sort(
                (a, b) =>
                    new Date(b.completed_at || b.updated_at) -
                    new Date(a.completed_at || a.updated_at)
            );
    }, [orders]);

    const counts = {
        ready: readyOrders.length,
        completed: doneToday.length,
    };

    const visibleOrders =
        filter === "ready" ? readyOrders : doneToday;

    // MANUAL REFRESH
    const handleRefresh = async () => {
        if (refreshing) return;

        setRefreshing(true);
        await fetchOrders(false);

        toast.success("Orders refreshed successfully!");
    };

    // DELIVER ORDER
    const deliver = async (id) => {
        if (busyId !== null) return;

        try {
            setBusyId(id);

            // IMPORTANT:
            // Use StaffOrderController deliver API.
            // Do NOT use /admin/orders/{id}/status here.
            const response = await api.put(
                `/staff/orders/${id}/deliver`
            );

            if (response.data?.success) {
                toast.success(`Order #${id} delivered successfully!`);

                // Immediately refresh Staff Orders
                await fetchOrders(false);
            } else {
                toast.error(
                    response.data?.message || "Unable to deliver order."
                );
            }
        } catch (err) {
            console.error("Deliver order error:", err);

            toast.error(
                errorMessage(err, "Unable to deliver this order.")
            );
        } finally {
            setBusyId(null);
        }
    };

    // LOGOUT
    const handleLogout = async () => {
        if (loggingOut) return;

        try {
            setLoggingOut(true);

            await api.post("/logout");
        } catch (err) {
            console.error("Logout API error:", err);
        } finally {
            localStorage.removeItem("auth_token");
            localStorage.removeItem("auth_user");

            toast.success("Logged out successfully!");

            navigate("/login", { replace: true });
        }
    };

    // LOADING
    if (loading) {
        return (
            <div className="sod sod-center">
                <div className="sod-loader">
                    <span />
                    <ClipboardList size={26} />
                </div>

                <h2>Loading staff orders</h2>
                <p>Getting the latest ready orders for you.</p>
            </div>
        );
    }

    return (
        <div className="sod">
            {/* HEADER */}
            <header className="sod-header">
                <div className="sod-title">
                    <span className="sod-title-icon">
                        <ClipboardList size={26} />
                    </span>

                    <div>
                        <h1>Staff Orders</h1>
                        <p>Deliver orders that are ready to serve.</p>
                    </div>
                </div>

                <div className="sod-header-actions">
                    <span className="sod-live">
                        <i />
                        Live
                    </span>

                    <button
                        type="button"
                        className="sod-refresh"
                        onClick={handleRefresh}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "sod-spin" : ""}
                        />

                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="sod-logout"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={16} />

                        {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                </div>
            </header>

            {/* ERROR */}
            {error && !dismissed && (
                <div className="sod-error" role="alert">
                    <AlertCircle size={18} />

                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setDismissed(true)}
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* STATS AND FILTERS */}
            <section className="sod-stats" aria-label="Order filters">
                {FILTERS.map((item) => {
                    const Icon = item.icon;

                    return (
                        <button
                            key={item.key}
                            type="button"
                            className={`sod-stat ${item.key} ${
                                filter === item.key ? "active" : ""
                            }`}
                            onClick={() => setFilter(item.key)}
                        >
                            <span className="sod-stat-icon">
                                <Icon size={22} />
                            </span>

                            <span className="sod-stat-copy">
                                <b>{counts[item.key]}</b>
                                <small>{item.label}</small>
                            </span>
                        </button>
                    );
                })}
            </section>

            {/* ORDERS */}
            {visibleOrders.length === 0 ? (
                <div className="sod-empty">
                    <span className="sod-empty-icon">
                        <UtensilsCrossed size={34} />
                    </span>

                    <h3>
                        {filter === "ready"
                            ? "No ready orders right now"
                            : "No delivered orders today"}
                    </h3>

                    <p>
                        {filter === "ready"
                            ? "Orders will appear here when the kitchen marks them Ready."
                            : "Orders you deliver today will appear here."}
                    </p>
                </div>
            ) : (
                <section className="sod-grid">
                    {visibleOrders.map((order) => {
                        const isReady = order.status === "ready";
                        const busy = busyId === order.id;

                        return (
                            <article
                                key={order.id}
                                className={`sod-card ${
                                    isReady ? "ready" : "completed"
                                }`}
                            >
                                {/* CARD HEADER */}
                                <div className="sod-card-top">
                                    <div>
                                        <span className="sod-order-no">
                                            Order #{order.id}
                                        </span>

                                        <div className="sod-meta">
                                            <span className="sod-table">
                                                <Armchair size={14} />
                                                Table {tableLabel(order)}
                                            </span>

                                            <span className="sod-time">
                                                <Clock size={13} />
                                                {timeAgo(order.created_at, now)}
                                            </span>
                                        </div>
                                    </div>

                                    <span
                                        className={`sod-status ${
                                            isReady ? "ready" : "completed"
                                        }`}
                                    >
                                        {isReady ? (
                                            <Check size={14} />
                                        ) : (
                                            <CheckCheck size={14} />
                                        )}

                                        {isReady
                                            ? "Ready to serve"
                                            : "Delivered"}
                                    </span>
                                </div>

                                {/* CUSTOMER */}
                                <div className="sod-customer">
                                    <User size={15} />

                                    <span>
                                        {order.customer_name || "Guest"}
                                    </span>
                                </div>

                                {/* ITEMS */}
                                <ul className="sod-items">
                                    {(order.items || []).map((item, index) => (
                                        <li key={item.id || index}>
                                            <b className="sod-qty">
                                                {item.quantity}×
                                            </b>

                                            <span>
                                                {item.food_item?.name ||
                                                    item.food_name ||
                                                    item.item_name ||
                                                    item.name ||
                                                    "Item"}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                {/* CARD FOOTER */}
                                <div className="sod-card-foot">
                                    <div className="sod-total">
                                        <small>Total</small>

                                        <strong>
                                            {money(order.total_amount)}
                                        </strong>
                                    </div>

                                    {isReady && (
                                        <button
                                            type="button"
                                            className="sod-action"
                                            disabled={busyId !== null}
                                            onClick={() => deliver(order.id)}
                                        >
                                            {busy ? (
                                                <>
                                                    <span className="sod-btn-spinner" />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <Bike size={18} />
                                                    Delivered
                                                </>
                                            )}
                                        </button>
                                    )}

                                    {!isReady && (
                                        <span className="sod-status completed">
                                            <CheckCheck size={14} />
                                            Completed
                                        </span>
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

export default StaffOrders;
