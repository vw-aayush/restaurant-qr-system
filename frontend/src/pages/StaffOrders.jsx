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
    CreditCard,
    Receipt,
    Wallet,
    Printer,
    Download,
    X,
} from "lucide-react";

import api, { errorMessage } from "../services/api";
import useNow from "../hooks/useNow";
import { tableLabel, money, timeAgo, isToday } from "../utils/orders";
import {
    normalizeBill,
    normalizeReceipt,
    printDocument,
    downloadDocumentPdf,
} from "../utils/paymentDocument";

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

    // PAYMENT STATES
    const [activeTab, setActiveTab] = useState("orders");
    const [sessions, setSessions] = useState([]);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentError, setPaymentError] = useState("");

    const [selectedBill, setSelectedBill] = useState(null);
    const [billLoading, setBillLoading] = useState(false);

    const [cashReceived, setCashReceived] = useState("");
    const [tipAmount, setTipAmount] = useState("0");

    const [confirmingPayment, setConfirmingPayment] = useState(false);
    const [receiptData, setReceiptData] = useState(null);
    const [receiptLoading, setReceiptLoading] = useState(false);
    const [downloading, setDownloading] = useState(false);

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

    // FETCH PENDING PAYMENT SESSIONS
    const fetchPaymentSessions = useCallback(async () => {
        try {
            setPaymentLoading(true);

            const response = await api.get(
                "/admin/payments/active-sessions"
            );

            if (response.data?.success) {
                setSessions(response.data.data || []);
                setPaymentError("");
            } else {
                setPaymentError(
                    response.data?.message ||
                    "Unable to load pending payments."
                );
            }
        } catch (err) {
            console.error("Fetch payment sessions error:", err);

            setPaymentError(
                errorMessage(err, "Unable to load pending payments.")
            );
        } finally {
            setPaymentLoading(false);
        }
    }, []);

    // INITIAL LOAD + AUTO REFRESH
    useEffect(() => {
        fetchOrders(true);
        fetchPaymentSessions();

        const interval = setInterval(() => {
            fetchOrders(false);
            fetchPaymentSessions();
        }, REFRESH_MS);

        return () => clearInterval(interval);
    }, [fetchOrders, fetchPaymentSessions]);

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

    // ONLY BILLS GENERATED BY ADMIN ARE SHOWN TO STAFF
    const billedSessions = useMemo(
        () => sessions.filter((session) => session.bill_generated),
        [sessions]
    );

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

        await Promise.all([
            fetchOrders(false),
            fetchPaymentSessions(),
        ]);

        toast.success("Data refreshed successfully!");
    };

    // DELIVER ORDER
    const deliver = async (id) => {
        if (busyId !== null) return;

        try {
            setBusyId(id);

            const response = await api.put(
                `/staff/orders/${id}/deliver`
            );

            if (response.data?.success) {
                toast.success(`Order #${id} delivered successfully!`);

                await fetchOrders(false);
                await fetchPaymentSessions();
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

    // OPEN COMBINED BILL (generated by admin)
    const openBill = async (sessionId) => {
        try {
            setBillLoading(true);
            setSelectedBill(null);
            setReceiptData(null);
            setCashReceived("");
            setTipAmount("0");

            const response = await api.get(
                `/admin/payments/session/${sessionId}/bill`
            );

            if (response.data?.success) {
                setSelectedBill(response.data.data);
            } else {
                toast.error(
                    response.data?.message || "Unable to load bill."
                );
            }
        } catch (err) {
            console.error("Load bill error:", err);

            toast.error(
                errorMessage(err, "Unable to load combined bill.")
            );

            await fetchPaymentSessions();
        } finally {
            setBillLoading(false);
        }
    };

    // BILL CALCULATIONS
    const billAmount = Number(selectedBill?.bill_amount || 0);
    const cashValue = Number(cashReceived || 0);
    const tipValue = Number(tipAmount || 0);

    const changeAmount = cashValue - billAmount - tipValue;

    const validCash =
        cashReceived.trim() !== "" &&
        Number.isFinite(cashValue) &&
        cashValue >= billAmount + tipValue;

    const validTip =
        tipAmount.trim() !== "" &&
        Number.isFinite(tipValue) &&
        tipValue >= 0;

    // CONFIRM CASH PAYMENT
    const confirmPayment = async () => {
        if (!selectedBill || confirmingPayment) return;

        if (!validCash || !validTip) {
            toast.error(
                "Cash received must cover the bill and tip."
            );
            return;
        }

        const sessionId = selectedBill.session?.id;

        if (!sessionId) {
            toast.error("Invalid session.");
            return;
        }

        try {
            setConfirmingPayment(true);

            const response = await api.post(
                `/admin/payments/session/${sessionId}/confirm`,
                {
                    cash_received: cashValue,
                    tip_amount: tipValue,
                }
            );

            if (response.data?.success) {
                toast.success("Cash payment completed successfully!");

                setSelectedBill(null);

                await fetchPaymentSessions();

                const paymentId = response.data.data?.payment?.id;

                if (paymentId) {
                    await openReceipt(paymentId);
                }
            } else {
                toast.error(
                    response.data?.message || "Payment confirmation failed."
                );
            }
        } catch (err) {
            console.error("Confirm payment error:", err);

            toast.error(
                errorMessage(err, "Unable to confirm payment.")
            );

            await fetchPaymentSessions();
        } finally {
            setConfirmingPayment(false);
        }
    };

    // LOAD RECEIPT
    const openReceipt = async (paymentId) => {
        try {
            setReceiptLoading(true);

            const response = await api.get(
                `/admin/payments/${paymentId}/receipt`
            );

            if (response.data?.success) {
                setReceiptData(response.data.data);
            } else {
                toast.error(
                    response.data?.message || "Unable to load receipt."
                );
            }
        } catch (err) {
            console.error("Receipt error:", err);

            toast.error(
                errorMessage(err, "Unable to load receipt.")
            );
        } finally {
            setReceiptLoading(false);
        }
    };

    // PRINT / DOWNLOAD (bill or receipt)
    const handlePrint = (doc) => {
        if (!printDocument(doc)) {
            toast.error("Please allow pop-ups to print.");
        }
    };

    const handleDownload = async (doc) => {
        if (downloading) return;

        try {
            setDownloading(true);
            await downloadDocumentPdf(doc);
            toast.success("PDF downloaded successfully!");
        } catch (err) {
            console.error("PDF download error:", err);
            toast.error("Unable to download PDF.");
        } finally {
            setDownloading(false);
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
                <p>Getting the latest orders for you.</p>
            </div>
        );
    }

    return (
        <div className="sod">

            {/* HEADER */}
            <header className="sod-header">
                <div className="sod-title">
                    <span className="sod-title-icon">
                        {activeTab === "orders" ? (
                            <ClipboardList size={26} />
                        ) : (
                            <Receipt size={26} />
                        )}
                    </span>

                    <div>
                        <h1>
                            {activeTab === "orders"
                                ? "Staff Orders"
                                : "Payment Collection"}
                        </h1>

                        <p>
                            {activeTab === "orders"
                                ? "Deliver orders that are ready to serve."
                                : "Collect cash for the bills generated by the admin."}
                        </p>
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

            {/* MAIN TABS */}
            <div className="sod-main-tabs">
                <button
                    type="button"
                    className={activeTab === "orders" ? "active" : ""}
                    onClick={() => setActiveTab("orders")}
                >
                    <ClipboardList size={18} />
                    Staff Orders
                </button>

                <button
                    type="button"
                    className={activeTab === "payments" ? "active" : ""}
                    onClick={() => {
                        setActiveTab("payments");
                        fetchPaymentSessions();
                    }}
                >
                    <CreditCard size={18} />
                    Payments
                    <span>{billedSessions.length}</span>
                </button>
            </div>

            {/* ORDERS SECTION */}
            {activeTab === "orders" && (
                <>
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

                                        <div className="sod-customer">
                                            <User size={15} />
                                            <span>
                                                {order.customer_name || "Guest"}
                                            </span>
                                        </div>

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
                </>
            )}

            {/* PAYMENT SECTION */}
            {activeTab === "payments" && (
                <section className="sod-payments">

                    <div className="sod-payment-heading">
                        <div>
                            <h2>Bills Ready for Payment</h2>
                            <p>
                                Bills generated by the admin appear here. Collect
                                the cash and confirm the payment.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="sod-refresh"
                            onClick={fetchPaymentSessions}
                            disabled={paymentLoading}
                        >
                            <RefreshCw
                                size={16}
                                className={paymentLoading ? "sod-spin" : ""}
                            />
                            Refresh
                        </button>
                    </div>

                    {paymentError && (
                        <div className="sod-error" role="alert">
                            <AlertCircle size={18} />
                            <span>{paymentError}</span>
                        </div>
                    )}

                    {paymentLoading && billedSessions.length === 0 ? (
                        <div className="sod-empty">
                            <p>Loading pending payments...</p>
                        </div>
                    ) : billedSessions.length === 0 ? (
                        <div className="sod-empty">
                            <span className="sod-empty-icon">
                                <Wallet size={34} />
                            </span>

                            <h3>No bills waiting for payment</h3>

                            <p>
                                When the admin generates a bill for a table, it
                                will appear here for payment collection.
                            </p>
                        </div>
                    ) : (
                        <div className="sod-payment-grid">
                            {billedSessions.map((session) => (
                                <article
                                    className="sod-payment-card"
                                    key={session.session_id}
                                >
                                    <div className="sod-payment-card-top">
                                        <span className="sod-payment-table">
                                            <Armchair size={20} />
                                            {session.table?.table_number ||
                                                `Session ${session.session_id}`}
                                        </span>

                                        <span className="sod-payment-status">
                                            Bill Generated
                                        </span>
                                    </div>

                                    <div className="sod-payment-info">
                                        <div>
                                            <small>Session</small>
                                            <strong>
                                                {session.session_number}
                                            </strong>
                                        </div>

                                        <div>
                                            <small>Orders</small>
                                            <strong>
                                                {session.total_orders}
                                            </strong>
                                        </div>

                                        <div>
                                            <small>Pending Bill</small>
                                            <strong>
                                                {money(session.pending_bill_amount)}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="sod-payment-orders">
                                        {(session.orders || []).map((order) => (
                                            <div key={order.order_id}>
                                                <span>
                                                    Order #{order.order_id}
                                                    {" — "}
                                                    {order.customer_name || "Guest"}
                                                </span>

                                                <strong>
                                                    {money(order.total_amount)}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        className="sod-view-bill"
                                        onClick={() => openBill(session.session_id)}
                                        disabled={billLoading}
                                    >
                                        <Wallet size={17} />
                                        Collect Payment
                                    </button>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* BILL MODAL */}
            {selectedBill && (
                <div className="sod-modal-overlay">
                    <div className="sod-payment-modal">
                        <div className="sod-modal-header">
                            <div>
                                <h2>Combined Bill</h2>
                                <p>
                                    {selectedBill.table?.table_number ||
                                        `Session #${selectedBill.session?.id}`}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedBill(null)}
                                disabled={confirmingPayment}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="sod-doc-actions">
                            <button
                                type="button"
                                onClick={() =>
                                    handlePrint(normalizeBill(selectedBill))
                                }
                            >
                                <Printer size={16} />
                                Print Bill
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    handleDownload(normalizeBill(selectedBill))
                                }
                                disabled={downloading}
                            >
                                <Download size={16} />
                                {downloading ? "Preparing..." : "Download Bill"}
                            </button>
                        </div>

                        <div className="sod-bill-details">
                            <div>
                                <span>Session Number</span>
                                <strong>
                                    {selectedBill.session?.session_number}
                                </strong>
                            </div>

                            <div>
                                <span>Total Orders</span>
                                <strong>{selectedBill.total_orders}</strong>
                            </div>
                        </div>

                        <div className="sod-bill-orders">
                            <h3>Order Details</h3>

                            {(selectedBill.orders || []).map((order) => (
                                <div key={order.id}>
                                    <span>
                                        Order #{order.id}
                                        {" — "}
                                        {order.customer_name || "Guest"}
                                    </span>

                                    <strong>
                                        {money(order.total_amount)}
                                    </strong>
                                </div>
                            ))}
                        </div>

                        <div className="sod-bill-total">
                            <span>Restaurant Bill</span>
                            <strong>{money(billAmount)}</strong>
                        </div>

                        <div className="sod-cash-fields">
                            <label>
                                Cash Received (₹)
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={cashReceived}
                                    onChange={(e) =>
                                        setCashReceived(e.target.value)
                                    }
                                    placeholder="Enter cash received"
                                    disabled={confirmingPayment}
                                />
                            </label>

                            <label>
                                Staff Tip (₹) — Optional
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={tipAmount}
                                    onChange={(e) =>
                                        setTipAmount(e.target.value)
                                    }
                                    disabled={confirmingPayment}
                                />
                            </label>
                        </div>

                        <div className="sod-cash-summary">
                            <div>
                                <span>Bill Amount</span>
                                <strong>{money(billAmount)}</strong>
                            </div>

                            <div>
                                <span>Staff Tip</span>
                                <strong>{money(tipValue)}</strong>
                            </div>

                            <div>
                                <span>Total to Collect</span>
                                <strong>
                                    {money(billAmount + tipValue)}
                                </strong>
                            </div>

                            <div className="sod-change-row">
                                <span>Change to Return</span>
                                <strong>
                                    {money(
                                        validCash && validTip
                                            ? changeAmount
                                            : 0
                                    )}
                                </strong>
                            </div>
                        </div>

                        <div className="sod-payment-warning">
                            <AlertCircle size={17} />
                            Return the calculated change to the customer
                            before confirming payment.
                        </div>

                        <button
                            type="button"
                            className="sod-confirm-payment"
                            onClick={confirmPayment}
                            disabled={
                                confirmingPayment ||
                                !validCash ||
                                !validTip
                            }
                        >
                            <CheckCheck size={18} />

                            {confirmingPayment
                                ? "Confirming Payment..."
                                : "Payment Completed / Confirm"}
                        </button>
                    </div>
                </div>
            )}

            {/* RECEIPT MODAL */}
            {(receiptData || receiptLoading) && (
                <div className="sod-modal-overlay">
                    <div className="sod-payment-modal sod-receipt-modal">
                        <div className="sod-modal-header">
                            <div>
                                <h2>Payment Receipt</h2>
                                <p>Cash payment completed successfully.</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setReceiptData(null)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {receiptLoading ? (
                            <p>Loading receipt...</p>
                        ) : (
                            <>
                                <div className="sod-receipt-success">
                                    <CheckCheck size={30} />
                                    <strong>Payment Successful</strong>
                                </div>

                                <div className="sod-receipt-details">
                                    <div>
                                        <span>Receipt Number</span>
                                        <strong>
                                            {receiptData?.receipt?.receipt_number ||
                                                "Generated"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Bill Amount</span>
                                        <strong>
                                            {money(receiptData?.summary?.bill_amount)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Cash Received</span>
                                        <strong>
                                            {money(receiptData?.summary?.cash_received)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Staff Tip</span>
                                        <strong>
                                            {money(receiptData?.summary?.tip_amount)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Change Returned</span>
                                        <strong>
                                            {money(receiptData?.summary?.change_returned)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Received By</span>
                                        <strong>
                                            {receiptData?.received_by?.name || "Staff"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Table</span>
                                        <strong>
                                            {receiptData?.table?.table_number || "-"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="sod-doc-actions">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handlePrint(normalizeReceipt(receiptData))
                                        }
                                    >
                                        <Printer size={16} />
                                        Print Receipt
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDownload(normalizeReceipt(receiptData))
                                        }
                                        disabled={downloading}
                                    >
                                        <Download size={16} />
                                        {downloading
                                            ? "Preparing..."
                                            : "Download Receipt"}
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    className="sod-confirm-payment"
                                    onClick={() => setReceiptData(null)}
                                >
                                    Done
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {billLoading && (
                <div className="sod-loading-overlay">
                    <div>Loading combined bill...</div>
                </div>
            )}
        </div>
    );
}

export default StaffOrders;