
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
    Check,
    Clock,
    ChefHat,
    PackageCheck,
    Utensils,
    ShoppingBag,
    ArrowLeft,
    RefreshCw,
    AlertCircle,
    Receipt,
    MessageSquareText,
    Sparkles,
} from "lucide-react";

import api, { errorMessage } from "../services/api";
import "./css/CustomerOrderTracking.css";

const STEPS = [
    {
        key: "pending",
        title: "Order placed",
        description: "We've received your order.",
        icon: ShoppingBag,
    },
    {
        key: "preparing",
        title: "Preparing",
        description: "Our chefs are cooking your food.",
        icon: ChefHat,
    },
    {
        key: "ready",
        title: "Ready",
        description: "Your food is ready to be served.",
        icon: PackageCheck,
    },
    {
        key: "completed",
        title: "Completed",
        description: "Your order has been served. Enjoy your meal!",
        icon: Utensils,
    },
];

const STATUS_ORDER = {
    pending: 0,
    preparing: 1,
    ready: 2,
    completed: 3,
};

const formatDateTime = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return parsedDate.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatMoney = (amount) => {
    return `₹${Number(amount || 0).toFixed(2)}`;
};

const getRemainingTime = (readyAt, currentTime) => {
    if (!readyAt) return null;

    const difference = new Date(readyAt).getTime() - currentTime;

    if (Number.isNaN(difference)) return null;

    if (difference <= 0) {
        return {
            minutes: 0,
            seconds: 0,
            finished: true,
        };
    }

    const totalSeconds = Math.floor(difference / 1000);

    return {
        minutes: Math.floor(totalSeconds / 60),
        seconds: totalSeconds % 60,
        finished: false,
    };
};

const CustomerOrderTracking = () => {
    const { trackingToken } = useParams();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);
    const [currentTime, setCurrentTime] = useState(Date.now());

    // Fetch latest order from Laravel
    const fetchOrder = useCallback(async (showLoading = false) => {
        try {
            if (showLoading) setLoading(true);

            const response = await api.get(`/customer/orders/${trackingToken}`);

            if (response.data?.success) {
                setOrder(response.data.data);
                setError("");
                setLastUpdated(new Date());
            } else {
                setError("Unable to load your order.");
            }
        } catch (err) {
            setError(errorMessage(err, "Unable to load your order."));
        } finally {
            setLoading(false);
        }
    }, [trackingToken]);

    // Load once; customer can press Refresh to update
    useEffect(() => {
        fetchOrder(true);
    }, [fetchOrder]);

    // Update countdown every second
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    if (loading) {
        return (
            <div className="tracking-loading">
                <div className="tracking-spinner"></div>
                <h3>Loading your order...</h3>
                <p>Please wait while we get your order details.</p>
            </div>
        );
    }

    if (error && !order) {
        return (
            <div className="tracking-page">
                <div className="tracking-error">
                    <AlertCircle size={42} />
                    <h2>Order not found</h2>

                    <button onClick={() => fetchOrder(true)}>
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (!order) return null;

    const status = String(order.status || "pending").toLowerCase();
    const currentStep = STATUS_ORDER[status] ?? -1;

    const items = order.items || [];
    const extraItems = order.extra_items || order.extraItems || [];

    const table = order.restaurant_table || order.restaurantTable || {};

    const orderToken = table.qr_token || order.table_token || "";

    const estimatedMinutes = Number(
        order.estimated_preparation_minutes || 20
    );

    const preparingAt = order.preparing_at
        ? new Date(order.preparing_at)
        : null;

    const estimatedReadyAt = preparingAt
        ? new Date(
            preparingAt.getTime() + estimatedMinutes * 60 * 1000
        )
        : null;

    const remainingTime = getRemainingTime(
        estimatedReadyAt,
        currentTime
    );

    const statusMessages = {
        pending: {
            title: "Order received!",
            message: "Waiting for the kitchen to pick it up.",
        },
        preparing: {
            title: "Your food is being prepared!",
            message: "Our chefs are preparing your delicious meal.",
        },
        ready: {
            title: "Your order is ready!",
            message: "Your food is ready to be served.",
        },
        completed: {
            title: "Order completed!",
            message: "Thank you for dining with us. Enjoy your day!",
        },
        cancelled: {
            title: "Order cancelled",
            message: "This order has been cancelled.",
        },
    };

    const currentMessage =
        statusMessages[status] || statusMessages.pending;

    const foodQuantity = items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    const extraQuantity = extraItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    const totalQuantity = foodQuantity + extraQuantity;

    const foodTotal = items.reduce(
        (total, item) =>
            total + Number(
                item.subtotal ??
                Number(item.price || 0) * Number(item.quantity || 0)
            ),
        0
    );

    const extraTotal = extraItems.reduce(
        (total, item) =>
            total + Number(
                item.subtotal ??
                Number(item.price || 0) * Number(item.quantity || 0)
            ),
        0
    );

    const orderDate = order.created_at;

    return (
        <div className="tracking-page">

            {/* Header */}
            <header className="tracking-header">
                <Link to="/" className="tracking-brand">
                    <span className="tracking-brand-icon">
                        <Utensils size={21} />
                    </span>

                    <span>
                        Restro<span>QR</span>
                    </span>
                </Link>

                <div className="tracking-live">
                    <span className="live-dot"></span>
                    Live Order
                </div>
            </header>

            <main className="tracking-container">

                {/* Order Status */}
                <section className="tracking-hero-card">

                    <div className="tracking-hero-top">
                        <span className="tracking-order-label">
                            ORDER #{order.id}
                        </span>

                        <span className={`tracking-status-badge ${status}`}>
                            <span className="status-dot"></span>

                            {status === "completed"
                                ? "Completed"
                                : status.charAt(0).toUpperCase() + status.slice(1)}
                        </span>
                    </div>

                    <div className="tracking-hero-content">

                        <div className={`tracking-hero-icon ${status}`}>
                            {status === "completed" ? (
                                <Check size={35} />
                            ) : status === "ready" ? (
                                <PackageCheck size={35} />
                            ) : status === "preparing" ? (
                                <ChefHat size={35} />
                            ) : status === "cancelled" ? (
                                <AlertCircle size={35} />
                            ) : (
                                <ShoppingBag size={35} />
                            )}
                        </div>

                        <div>
                            <h1>{currentMessage.title}</h1>
                            <p>{currentMessage.message}</p>
                        </div>

                    </div>

                    {status === "cancelled" ? (
                        <div className="cancelled-message">
                            Your order is no longer being processed.
                        </div>
                    ) : (
                        <div className="tracking-live-note">
                            <span className="live-dot"></span>
                            Your order status updates automatically.
                        </div>
                    )}

                </section>

                {/* Estimated Time */}
                {status !== "cancelled" && (
                    <section className="tracking-estimate-section">

                        <div className="tracking-section-heading">
                            <div className="tracking-heading-icon">
                                <Clock size={19} />
                            </div>

                            <div>
                                <h2>Estimated Time</h2>
                                <p>See how long your order may take</p>
                            </div>
                        </div>

                        <div className="estimated-time-card">

                            <div className="estimate-box">
                                <span>Estimated Preparation Time</span>

                                <h2>{estimatedMinutes} Minutes</h2>

                                <small>
                                    {status === "completed"
                                        ? "Order completed"
                                        : status === "ready"
                                            ? "Your food is ready"
                                            : "Estimated time after preparation starts"}
                                </small>
                            </div>

                            <div className="estimate-box">
                                <span>Time Remaining</span>

                                <h2 className="estimate-ready-time">
                                    {status === "completed"
                                        ? "Completed"
                                        : status === "ready"
                                            ? "Ready to serve"
                                            : status === "pending"
                                                ? "Waiting for kitchen"
                                                : !remainingTime
                                                    ? "Calculating..."
                                                    : remainingTime.finished
                                                        ? "Any moment now"
                                                        : `${remainingTime.minutes}m ${String(remainingTime.seconds).padStart(2, "0")}s`}
                                </h2>

                                <small>
                                    {status === "pending"
                                        ? "Countdown starts when the kitchen begins preparing."
                                        : status === "ready"
                                            ? `Ready at ${formatDateTime(order.ready_at)}`
                                            : status === "completed"
                                                ? "Thank you for your order."
                                                : remainingTime?.finished
                                                    ? "Estimated time has passed. Please check with restaurant staff."
                                                    : estimatedReadyAt
                                                        ? `Expected by ${formatDateTime(estimatedReadyAt)}`
                                                        : "Waiting for preparation start time"}
                                </small>
                            </div>

                        </div>
                    </section>
                )}

                {/* Order Progress */}
                {status !== "cancelled" && (
                    <section className="tracking-section tracking-progress-section">

                        <div className="tracking-section-heading">
                            <div className="tracking-heading-icon">
                                <PackageCheck size={19} />
                            </div>

                            <div>
                                <h2>Order Progress</h2>
                                <p>Follow your order from kitchen to table</p>
                            </div>
                        </div>

                        <div className="tracking-steps">

                            {STEPS.map((step, index) => {
                                const Icon = step.icon;

                                const isCompleted = currentStep > index;
                                const isActive = currentStep === index;

                                let stepTime = null;

                                if (index === 0) stepTime = order.created_at;
                                if (index === 1) stepTime = order.preparing_at;
                                if (index === 2) stepTime = order.ready_at;
                                if (index === 3) stepTime = order.completed_at;

                                return (
                                    <div
                                        key={step.key}
                                        className={`tracking-step
                                            ${isCompleted ? "completed" : ""}
                                            ${isActive ? "active" : ""}
                                        `}
                                    >

                                        <div className="tracking-step-indicator">
                                            <div className="tracking-circle">
                                                {isCompleted ? (
                                                    <Check size={18} />
                                                ) : (
                                                    <Icon size={18} />
                                                )}
                                            </div>

                                            {index !== STEPS.length - 1 && (
                                                <div className="tracking-step-line"></div>
                                            )}
                                        </div>

                                        <div className="tracking-step-content">

                                            <div className="tracking-step-title">
                                                <strong>{step.title}</strong>

                                                {isActive && (
                                                    <span className="step-current-badge">
                                                        Current
                                                    </span>
                                                )}

                                                {isCompleted && (
                                                    <span className="step-done-badge">
                                                        Completed
                                                    </span>
                                                )}
                                            </div>

                                            <p>{step.description}</p>

                                            {stepTime && (
                                                <small>
                                                    {formatDateTime(stepTime)}
                                                </small>
                                            )}

                                        </div>
                                    </div>
                                );
                            })}

                        </div>
                    </section>
                )}

                {/* Order Summary */}
                <section className="tracking-section tracking-summary-section">

                    <div className="tracking-section-heading">
                        <div className="tracking-heading-icon">
                            <Receipt size={19} />
                        </div>

                        <div>
                            <h2>Order Summary</h2>
                            <p>
                                Table {table.table_number || "N/A"}
                            </p>
                        </div>
                    </div>

                    <div className="tracking-items">

                        {/* Food Items */}
                        {items.length > 0 && (
                            <>
                                <div className="tracking-subheading">
                                    <Utensils size={16} />
                                    Food Items
                                </div>

                                {items.map((item) => (
                                    <div
                                        className="tracking-item"
                                        key={`food-${item.id}`}
                                    >

                                        <div className="tracking-item-details">
                                            <span className="tracking-item-quantity">
                                                {item.quantity}×
                                            </span>

                                            <div>
                                                <strong>
                                                    {item.item_name ||
                                                        item.food_item?.name ||
                                                        "Food Item"}
                                                </strong>

                                                <small>
                                                    {formatMoney(item.price)} each
                                                </small>
                                            </div>
                                        </div>

                                        <strong className="tracking-item-price">
                                            {formatMoney(
                                                item.subtotal ??
                                                Number(item.price || 0) *
                                                Number(item.quantity || 0)
                                            )}
                                        </strong>

                                    </div>
                                ))}
                            </>
                        )}

                        {/* Extra Items */}
                        {extraItems.length > 0 && (
                            <>
                                <div className="tracking-subheading extra">
                                    <Sparkles size={16} />
                                    Extra Items
                                </div>

                                {extraItems.map((item) => (
                                    <div
                                        className="tracking-item tracking-extra-item"
                                        key={`extra-${item.id}`}
                                    >

                                        <div className="tracking-item-details">
                                            <span className="tracking-item-quantity">
                                                {item.quantity}×
                                            </span>

                                            <div>
                                                <strong>
                                                    {item.item_name ||
                                                        item.extra_item?.name ||
                                                        "Extra Item"}
                                                </strong>

                                                <small>
                                                    {formatMoney(item.price)} each
                                                </small>
                                            </div>
                                        </div>

                                        <strong className="tracking-item-price">
                                            {formatMoney(
                                                item.subtotal ??
                                                Number(item.price || 0) *
                                                Number(item.quantity || 0)
                                            )}
                                        </strong>

                                    </div>
                                ))}
                            </>
                        )}

                        {items.length === 0 && extraItems.length === 0 && (
                            <p>No order items found.</p>
                        )}

                    </div>

                    {/* Special Instructions */}
                    {order.special_instructions && (
                        <div className="tracking-special-instructions">
                            <div className="tracking-instruction-heading">
                                <MessageSquareText size={18} />
                                <strong>Special Instructions</strong>
                            </div>

                            <p>{order.special_instructions}</p>
                        </div>
                    )}

                    {/* Total */}
                    <div className="tracking-summary-total">

                        {extraItems.length > 0 && (
                            <>
                                <div className="tracking-total-row">
                                    <span>Food subtotal</span>
                                    <strong>{formatMoney(foodTotal)}</strong>
                                </div>

                                <div className="tracking-total-row">
                                    <span>Extra items subtotal</span>
                                    <strong>{formatMoney(extraTotal)}</strong>
                                </div>
                            </>
                        )}

                        <div>
                            <span>Total ({totalQuantity} items)</span>
                            <strong>{formatMoney(order.total_amount)}</strong>
                        </div>

                    </div>

                </section>

                {/* Customer Information */}
                <section className="tracking-section tracking-info-section">

                    <div className="tracking-section-heading">
                        <div className="tracking-heading-icon">
                            <Receipt size={19} />
                        </div>

                        <div>
                            <h2>Order Information</h2>
                            <p>Your order details</p>
                        </div>
                    </div>

                    <div className="tracking-info-grid">

                        <div className="tracking-info-item">
                            <span>Order ID</span>
                            <strong>#{order.id}</strong>
                        </div>

                        <div className="tracking-info-item">
                            <span>Customer</span>
                            <strong>{order.customer_name || "Guest"}</strong>
                        </div>

                        <div className="tracking-info-item">
                            <span>Phone</span>
                            <strong>{order.customer_phone || "N/A"}</strong>
                        </div>

                        <div className="tracking-info-item">
                            <span>Table</span>
                            <strong>
                                {table.table_name || table.table_number || "N/A"}
                            </strong>
                        </div>

                        <div className="tracking-info-item full-width">
                            <span>Order Date</span>
                            <strong>{formatDateTime(orderDate)}</strong>
                        </div>

                    </div>
                </section>

                {/* Add More Items */}
                {orderToken &&
                    status !== "cancelled" &&
                    order.payment_status !== "paid" && (
                    <div className="tracking-footer-action">
                        <Link
                            to={`/menu/${orderToken}`}
                            className="tracking-add-button"
                        >
                            <ArrowLeft size={18} />
                            Add More Items
                        </Link>
                    </div>
                )}

                <div className="tracking-footer-note">
                    <button
                        type="button"
                        className="tracking-add-button"
                        onClick={() => fetchOrder(false)}
                    >
                        <RefreshCw size={14} />
                        Refresh order status
                    </button>
                </div>

                {lastUpdated && (
                    <div className="tracking-last-updated">
                        Last updated: {lastUpdated.toLocaleTimeString("en-IN")}
                    </div>
                )}

            </main>
        </div>
    );
};

export default CustomerOrderTracking;
