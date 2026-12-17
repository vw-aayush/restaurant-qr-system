import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import { ShoppingBag, IndianRupee, Flame, TrendingUp, ArrowRight, ChefHat, Users, ClipboardList, RefreshCw } from "lucide-react";

import StatusBadge from "../components/StatusBadge";
import useNow from "../hooks/useNow";
import { money, isToday, timeAgo, tableLabel, ACTIVE_STATUSES } from "../utils/orders";
import "./css/Dashboard.css";
import PageLoader from "../components/PageLoader";

const DAY = 864e5;


function Dashboard() {
    const { orders, loading, refresh } = useOutletContext();
    const [refreshing, setRefreshing] = useState(false);

    // Logged-in user role (Staff Orders button is only for staff login)
    let role = "";
    try {
        role = JSON.parse(localStorage.getItem("auth_user"))?.role || "";
    } catch {
        role = "";
    }

    const handleRefresh = async () => {
        if (refreshing) return;
        setRefreshing(true);
        try {
            await refresh?.();
            toast.success("Dashboard refreshed successfully!");
        } finally {
            setRefreshing(false);
        }
    };
    const now = useNow(30000);

    const stats = useMemo(() => {
        const valid = orders.filter((o) => o.status !== "cancelled");
        const today = valid.filter((o) => isToday(o.created_at));
        const revenue = today.reduce((s, o) => s + Number(o.total_amount || 0), 0);

        // last 7 days sales
        const days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            d.setTime(d.getTime() - (6 - i) * DAY);
            return { date: d, total: 0, count: 0 };
        });
        valid.forEach((o) => {
            const t = new Date(o.created_at);
            t.setHours(0, 0, 0, 0);
            const slot = days.find((d) => d.date.getTime() === t.getTime());
            if (slot) {
                slot.total += Number(o.total_amount || 0);
                slot.count += 1;
            }
        });

        // best sellers (all time in loaded data)
        const sold = {};
        valid.forEach((o) =>
            (o.items || []).forEach((i) => {
                sold[i.item_name] = (sold[i.item_name] || 0) + Number(i.quantity || 0);
            })
        );
        const top = Object.entries(sold)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        return {
            todayCount: today.length,
            revenue,
            avg: today.length ? revenue / today.length : 0,
            active: orders.filter((o) => ACTIVE_STATUSES.includes(o.status)).length,
            days,
            top,
            recent: orders.slice(0, 6),
        };
    }, [orders]);

    if (loading) return <PageLoader text="Loading dashboard..." />;

    const maxDay = Math.max(1, ...stats.days.map((d) => d.total));
    const maxSold = Math.max(1, ...stats.top.map((t) => t[1]));

    return (
        <div className="db">
            <div className="page-heading">
                <div>
                    {/* <span className="eyebrow">RESTAURANT OVERVIEW</span> */}
                    <h1>Dashboard</h1>
                    <p>Today at a glance — updates automatically.</p>
                </div>
                <div className="page-heading-actions">
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                    >
                        <RefreshCw size={16} className={refreshing ? "refresh-spin" : ""} />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                    <a className="primary-button" href="/kitchen" target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                        <ChefHat size={16} /> Kitchen Display
                    </a>
                    <Link className="primary-button" to="/staff-orders" style={{ textDecoration: "none" }}>
                        <Users size={16} /> Staff Orders
                    </Link>
                    {role === "staff" && (
                        <Link className="primary-button" to="/staff-orders" style={{ textDecoration: "none" }}>
                            <ClipboardList size={16} /> Staff Orders
                        </Link>
                    )}
                </div>
            </div>

            <div className="db-stats">
                <div className="stat-card">
                    <div className="stat-icon stat-icon-purple"><ShoppingBag size={22} /></div>
                    <div><span>Orders today</span><h2>{stats.todayCount}</h2></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon stat-icon-green"><IndianRupee size={22} /></div>
                    <div><span>Sales today</span><h2>{money(stats.revenue)}</h2></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: "#e6efff", color: "#2457d6" }}><Flame size={22} /></div>
                    <div><span>Active orders</span><h2>{stats.active}</h2></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: "#fff4de", color: "#b86e00" }}><TrendingUp size={22} /></div>
                    <div><span>Avg. order value</span><h2>{money(stats.avg)}</h2></div>
                </div>
            </div>

            <div className="db-grid">
                <section className="table-card">
                    <div className="section-heading">
                        <div><h2>Sales — last 7 days</h2><p>Excludes cancelled orders.</p></div>
                    </div>
                    <div className="db-bars">
                        {stats.days.map((d) => (
                            <div className="db-bar" key={d.date.getTime()} title={`${money(d.total)} · ${d.count} orders`}>
                                <span className="db-bar-val">{d.total ? `₹${Math.round(d.total)}` : ""}</span>
                                <div className="db-bar-track">
                                    <div className="db-bar-fill" style={{ height: `${(d.total / maxDay) * 100}%` }} />
                                </div>
                                <small>{d.date.toLocaleDateString("en-IN", { weekday: "short" })}</small>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="table-card">
                    <div className="section-heading">
                        <div><h2>Best sellers</h2><p>Most ordered dishes.</p></div>
                    </div>
                    {stats.top.length === 0 ? (
                        <p className="loading-text">No orders yet.</p>
                    ) : (
                        <ol className="db-top">
                            {stats.top.map(([name, qty], i) => (
                                <li key={name}>
                                    <span className="db-rank">{i + 1}</span>
                                    <div>
                                        <strong>{name}</strong>
                                        <div className="db-meter"><i style={{ width: `${(qty / maxSold) * 100}%` }} /></div>
                                    </div>
                                    <b>{qty}</b>
                                </li>
                            ))}
                        </ol>
                    )}
                </section>
            </div>

            <section className="table-card">
                <div className="section-heading">
                    <div><h2>Recent orders</h2><p>Latest activity from your tables.</p></div>
                    <Link to="/admin/orders" className="db-link">View all <ArrowRight size={14} /></Link>
                </div>
                {stats.recent.length === 0 ? (
                    <p className="loading-text">No orders yet. They'll appear here as customers order.</p>
                ) : (
                    <div className="table-wrapper">
                        <table className="data-table">
                            <thead>
                                <tr><th>ORDER</th><th>CUSTOMER</th><th>TABLE</th><th>TOTAL</th><th>PLACED</th><th>STATUS</th></tr>
                            </thead>
                            <tbody>
                                {stats.recent.map((o) => (
                                    <tr key={o.id}>
                                        <td><strong>#{o.id}</strong></td>
                                        <td>{o.customer_name || "Guest"}</td>
                                        <td>{tableLabel(o)}</td>
                                        <td><strong>{money(o.total_amount)}</strong></td>
                                        <td>{timeAgo(o.created_at, now)}</td>
                                        <td><StatusBadge status={o.status} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default Dashboard;
