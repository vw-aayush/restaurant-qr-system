import { useEffect, useRef, useState } from "react";
import {
    IndianRupee,
    ShoppingBag,
    TrendingUp,
    CheckCircle,
    RefreshCw,
    CalendarDays,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";
import "./css/Analytics.css";
import PageLoader from "../components/PageLoader";

/* ---------- Helpers ---------- */

const getTodayDate = () => {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const formatDisplayDate = (date) => {
    if (!date) return "";

    const [year, month, day] = date.split("-");

    return `${day}/${month}/${year}`;
};

/* ---------- Date Field ---------- */

function DateField({ label, value, onChange, min, max }) {
    const pickerRef = useRef(null);

    const openPicker = () => {
        const picker = pickerRef.current;

        if (!picker) return;

        try {
            picker.showPicker();
        } catch {
            picker.focus();
        }
    };

    return (
        <div className="filter-field">
            <label>{label} (DD/MM/YYYY)</label>

            <div style={{ position: "relative" }}>
                <input
                    type="text"
                    value={formatDisplayDate(value)}
                    readOnly
                    placeholder="DD/MM/YYYY"
                    style={{ paddingRight: "40px" }}
                />

                <CalendarDays
                    size={18}
                    style={{
                        position: "absolute",
                        right: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "#6b7280",
                        pointerEvents: "none",
                    }}
                />

                <input
                    ref={pickerRef}
                    type="date"
                    value={value}
                    min={min}
                    max={max}
                    onChange={onChange}
                    onClick={openPicker}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "100%",
                        opacity: 0,
                        cursor: "pointer",
                        zIndex: 1,
                    }}
                />
            </div>
        </div>
    );
}

/* ---------- Main Component ---------- */

function Analytics() {
    const today = getTodayDate();

    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [period, setPeriod] = useState("daily");

    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState(today);

    const [filterApplied, setFilterApplied] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    /* ---------- Fetch Analytics ---------- */

    const fetchAnalytics = async (
        applyDateFilter = false,
        selectedPeriod = period
    ) => {
        try {
            setLoading(true);
            setError("");

            const params = {
                period: selectedPeriod,
            };

            if (applyDateFilter) {
                if (startDate) params.start_date = startDate;
                if (endDate) params.end_date = endDate;
            }

            const response = await api.get("/admin/analytics", {
                params,
            });

            setAnalytics(response.data);

            if (!applyDateFilter && response.data.filters) {
                // Weekly / monthly can end in the future, so keep dates <= today
                const usedStart = response.data.filters.start_date;
                const usedEnd = response.data.filters.end_date;

                if (usedStart) {
                    setStartDate(usedStart > today ? today : usedStart);
                }

                if (usedEnd) {
                    setEndDate(usedEnd > today ? today : usedEnd);
                }
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load analytics data."
            );
        } finally {
            setLoading(false);
        }
    };

    /* ---------- Manual Refresh ---------- */

    const handleRefresh = async () => {
        if (refreshing) return;

        setRefreshing(true);
        await fetchAnalytics(filterApplied, period);
        setRefreshing(false);
        toast.success("Analytics refreshed successfully!");
    };

    /* ---------- Initial Load ---------- */

    useEffect(() => {
        fetchAnalytics(false, "daily");

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* ---------- Period Change ---------- */

    const handlePeriodChange = (value) => {
        setPeriod(value);

        // If a date filter is applied, keep those dates for the new period
        fetchAnalytics(filterApplied, value);
    };

    /* ---------- Apply Date Filter ---------- */

    const handleApplyFilter = () => {
        setError("");

        if (!startDate || !endDate) {
            setError("Please select both start date and end date.");
            return;
        }

        if (startDate > endDate) {
            setError("Start date cannot be greater than end date.");
            return;
        }

        if (startDate > today || endDate > today) {
            setError("Future dates are not allowed.");
            return;
        }

        setFilterApplied(true);
        fetchAnalytics(true, period);
    };

    /* ---------- Date Change ---------- */

    const handleStartDateChange = (e) => {
        const value = e.target.value;

        setStartDate(value);

        if (value && endDate && value > endDate) {
            setEndDate(value);
        }
    };

    const handleEndDateChange = (e) => {
        setEndDate(e.target.value);
    };

    /* ---------- Analytics Data ---------- */

    const summary = analytics?.summary;

    const cards = [
        {
            title: "Total Revenue",
            value: `₹${Number(
                summary?.total_revenue || 0
            ).toLocaleString("en-IN")}`,
            icon: IndianRupee,
            color: "purple",
        },
        {
            title: "Total Orders",
            value: summary?.total_orders || 0,
            icon: ShoppingBag,
            color: "blue",
        },
        {
            title: "Average Order Value",
            value: `₹${Number(
                summary?.average_order_value || 0
            ).toLocaleString("en-IN")}`,
            icon: TrendingUp,
            color: "orange",
        },
        {
            title: "Completed Orders",
            value: summary?.completed_orders || 0,
            icon: CheckCircle,
            color: "green",
        },
    ];

    const revenue = analytics?.revenue_chart || [];

    // Only hours containing orders are returned by the controller.
    const peakHours = analytics?.peak_hours || [];

    const maxRevenue = Math.max(
        ...revenue.map((item) => Number(item.revenue)),
        1
    );

    const maxPeakOrders = Math.max(
        ...peakHours.map((hour) => Number(hour.total_orders)),
        1
    );

    const periodLabel = {
        daily: "Daily paid revenue",
        weekly: "Weekly paid revenue",
        monthly: "Monthly paid revenue",
    };

    /* ---------- Loading ---------- */

    if (loading && !analytics) {
        return (
            <PageLoader text="Loading analytics..." />
        );
    }

    /* ---------- UI ---------- */

    return (
        <div className="analytics-page">

            {/* Header */}

            <div className="analytics-header">
                <div>
                    <h2>Analytics Overview</h2>
                    <p>
                        Track your restaurant performance and sales.
                    </p>
                </div>

                <button
                    type="button"
                    className="secondary-button"
                    onClick={handleRefresh}
                    disabled={refreshing || loading}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "refresh-spin" : ""}
                    />
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Error */}

            {error && (
                <div className="analytics-error">
                    {error}

                    <button
                        onClick={() => fetchAnalytics(filterApplied, period)}
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Period Filter */}

            <div className="analytics-period-filter">
                <div>
                    <h3>Revenue Period</h3>
                    <p>Select a period to view analytics.</p>
                </div>

                <div className="period-options">
                    {["daily", "weekly", "monthly"].map((item) => (
                        <button
                            key={item}
                            className={period === item ? "active" : ""}
                            onClick={() => handlePeriodChange(item)}
                            disabled={loading}
                        >
                            {item.charAt(0).toUpperCase() + item.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Date Filters */}

            <div className="analytics-filters">

                <DateField
                    label="Start Date"
                    value={startDate}
                    onChange={handleStartDateChange}
                    max={today}
                />

                <DateField
                    label="End Date"
                    value={endDate}
                    onChange={handleEndDateChange}
                    min={startDate || undefined}
                    max={today}
                />

                <button
                    onClick={handleApplyFilter}
                    disabled={loading}
                >
                    <CalendarDays size={16} />
                    Apply Filter
                </button>

            </div>

            {/* Analytics Content */}

            {analytics && (
                <>
                    {/* Summary Cards */}

                    <div className="analytics-stats">
                        {cards.map((card) => {
                            const Icon = card.icon;

                            return (
                                <div
                                    className="analytics-card"
                                    key={card.title}
                                >
                                    <div className={`analytics-icon ${card.color}`}>
                                        <Icon size={22} />
                                    </div>

                                    <div>
                                        <p>{card.title}</p>
                                        <h3>{card.value}</h3>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="analytics-grid">

                        {/* Revenue Overview */}

                        <div className="analytics-panel revenue-panel">
                            <div className="panel-heading">
                                <div>
                                    <h3>Revenue Overview</h3>
                                    <p>{periodLabel[period]}</p>
                                </div>
                            </div>

                            <div className="revenue-chart">
                                {revenue.length > 0 ? (
                                    revenue.map((item) => (
                                        <div
                                            className="revenue-column"
                                            key={item.date}
                                        >
                                            <span className="revenue-value">
                                                ₹{Number(
                                                    item.revenue
                                                ).toLocaleString("en-IN")}
                                            </span>

                                            <div className="revenue-bar-area">
                                                <div
                                                    className="revenue-bar"
                                                    style={{
                                                        height: `${Math.max(
                                                            (Number(item.revenue) / maxRevenue) * 100,
                                                            2
                                                        )}%`,
                                                    }}
                                                />
                                            </div>

                                            <span className="revenue-label">
                                                {item.label}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="analytics-empty">
                                        No revenue data available.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Order Status */}

                        <div className="analytics-panel">
                            <div className="panel-heading">
                                <div>
                                    <h3>Order Status</h3>
                                    <p>Orders by current status</p>
                                </div>
                            </div>

                            <div className="status-list">
                                {(analytics.order_status || []).map((item) => (
                                    <div
                                        className="status-row"
                                        key={item.status}
                                    >
                                        <span>{item.status}</span>
                                        <strong>{item.total}</strong>
                                    </div>
                                ))}

                                {!analytics.order_status?.length && (
                                    <p className="analytics-empty">
                                        No order data available.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Top Selling Items */}

                        <div className="analytics-panel">
                            <div className="panel-heading">
                                <div>
                                    <h3>Top Selling Items</h3>
                                    <p>Popular food items</p>
                                </div>
                            </div>

                            <div className="top-items-list">
                                {(analytics.top_items || []).map((item, index) => (
                                    <div
                                        className="top-item-row"
                                        key={`${item.item_name}-${index}`}
                                    >
                                        <span className="item-rank">
                                            {index + 1}
                                        </span>

                                        <div className="item-info">
                                            <strong>{item.item_name}</strong>
                                            <small>
                                                {item.total_quantity} sold
                                            </small>
                                        </div>

                                        <strong>
                                            ₹{Number(
                                                item.total_revenue
                                            ).toLocaleString("en-IN")}
                                        </strong>
                                    </div>
                                ))}

                                {!analytics.top_items?.length && (
                                    <p className="analytics-empty">
                                        No items available.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Peak Order Hours */}

                        <div className="analytics-panel peak-orders-panel">
                            <div className="panel-heading">
                                <div>
                                    <h3>Peak Order Hours</h3>
                                    <p>
                                        Busiest hours based on order volume
                                    </p>
                                </div>
                            </div>

                            <div className="peak-hours-list">
                                {peakHours.length > 0 ? (
                                    peakHours.map((item, index) => (
                                        <div
                                            className="peak-hour-row"
                                            key={item.hour}
                                        >
                                            <span>{item.label}</span>

                                            <div className="peak-hour-track">
                                                <div
                                                    className="peak-hour-fill"
                                                    style={{
                                                        width: `${(
                                                            Number(item.total_orders) /
                                                            maxPeakOrders
                                                        ) * 100}%`,
                                                    }}
                                                />
                                            </div>

                                            <strong>
                                                {item.total_orders} orders
                                            </strong>
                                        </div>
                                    ))
                                ) : (
                                    <p className="analytics-empty">
                                        No orders found for the selected period.
                                    </p>
                                )}
                            </div>
                        </div>

                    </div>
                </>
            )}
        </div>
    );
}

export default Analytics;