import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
    CreditCard,
    Banknote,
    Clock,
    RefreshCw,
    Search,
    Receipt,
    Wallet,
    Armchair,
    CalendarDays,
    FileText,
    Eye,
    Printer,
    Download,
    CheckCircle2,
    X,
} from "lucide-react";

import api, { errorMessage } from "../services/api";
import PaymentDocumentModal from "../components/PaymentDocumentModal";
import {
    normalizeBill,
    normalizeReceipt,
    printDocument,
    downloadDocumentPdf,
} from "../utils/paymentDocument";
import { formatMoney, formatDateTime } from "../utils/paymentFormat";

import "./css/Payments.css";
import PageLoader from "../components/PageLoader";

const AUTO_REFRESH_MS = 10000;

function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

const EMPTY_SUMMARY = {
    total_payments: 0,
    total_sales: 0,
    total_cash_received: 0,
    total_staff_tips: 0,
    total_change_returned: 0,
};

function Payments() {
    const [payments, setPayments] = useState([]);
    const [pendingSessions, setPendingSessions] = useState([]);
    const [summary, setSummary] = useState(EMPTY_SUMMARY);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [firstLoadDone, setFirstLoadDone] = useState(false);

    const [search, setSearch] = useState("");
    const [date, setDate] = useState(getToday());

    // PENDING PAYMENTS POPUP
    const [pendingOpen, setPendingOpen] = useState(false);
    const [busyKey, setBusyKey] = useState(null);

    // BILL / RECEIPT DOCUMENT POPUP
    const [documentModal, setDocumentModal] = useState(null);

    // FETCH PAYMENT HISTORY (all pages of the selected date, no pagination UI)
    const fetchPayments = useCallback(async () => {
        const fetchPage = (page) =>
            api.get("/admin/payments/history", {
                params: {
                    date_from: date,
                    date_to: date,
                    page,
                },
            });

        const firstResponse = await fetchPage(1);
        const firstPaginator = firstResponse.data?.data;

        let rows = Array.isArray(firstPaginator?.data)
            ? firstPaginator.data
            : [];

        const totalPages = firstPaginator?.last_page || 1;

        if (totalPages > 1) {
            const otherPages = await Promise.all(
                Array.from({ length: totalPages - 1 }, (_, index) =>
                    fetchPage(index + 2)
                )
            );

            otherPages.forEach((response) => {
                const pageRows = response.data?.data?.data;

                if (Array.isArray(pageRows)) {
                    rows = rows.concat(pageRows);
                }
            });
        }

        setPayments(rows);
    }, [date]);

    // FETCH DAILY SUMMARY
    const fetchSummary = useCallback(async () => {
        const response = await api.get("/admin/payments/summary", {
            params: { date },
        });

        setSummary(response.data?.data?.summary || EMPTY_SUMMARY);
    }, [date]);

    // FETCH ACTIVE PENDING SESSIONS
    const fetchPendingSessions = useCallback(async () => {
        const response = await api.get("/admin/payments/active-sessions");

        setPendingSessions(response.data?.data || []);
    }, []);

    // FETCH ALL PAYMENT DATA
    const fetchAllData = useCallback(async () => {
        try {
            setLoading(true);

            await Promise.all([
                fetchPayments(),
                fetchSummary(),
                fetchPendingSessions(),
            ]);
        } catch (error) {
            console.error("Payment fetch error:", error);

            toast.error(
                errorMessage(error, "Unable to load payment information.")
            );
        } finally {
            setLoading(false);
            setFirstLoadDone(true);
        }
    }, [fetchPayments, fetchSummary, fetchPendingSessions]);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    // AUTO REFRESH (admin sees staff payments without pressing refresh)
    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                await Promise.all([
                    fetchPayments(),
                    fetchSummary(),
                    fetchPendingSessions(),
                ]);
            } catch (error) {
                console.error("Auto refresh error:", error);
            }
        }, AUTO_REFRESH_MS);

        return () => clearInterval(interval);
    }, [fetchPayments, fetchSummary, fetchPendingSessions]);

    // SEARCH FILTER
    const filteredPayments = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        if (!keyword) return payments;

        return payments.filter((payment) => {
            return (
                String(payment.payment_id || "")
                    .toLowerCase()
                    .includes(keyword) ||
                (payment.receipt_number || "")
                    .toLowerCase()
                    .includes(keyword) ||
                (payment.table?.table_number || "")
                    .toLowerCase()
                    .includes(keyword) ||
                (payment.session?.session_number || "")
                    .toLowerCase()
                    .includes(keyword) ||
                (payment.received_by?.name || "")
                    .toLowerCase()
                    .includes(keyword)
            );
        });
    }, [payments, search]);

    // PENDING AMOUNT + BILL COUNTS
    const pendingAmount = pendingSessions.reduce(
        (total, session) => total + Number(session.pending_bill_amount || 0),
        0
    );

    const billedCount = pendingSessions.filter(
        (session) => session.bill_generated
    ).length;

    // REFRESH
    const handleRefresh = async () => {
        if (refreshing) return;

        try {
            setRefreshing(true);
            await fetchAllData();
            toast.success("Payment information refreshed.");
        } finally {
            setRefreshing(false);
        }
    };

    // DATE CHANGE
    const handleDateChange = (value) => {
        setDate(value);
    };

    /* ---------------------------------------------
       DOCUMENT ACTIONS (view / print / download)
    --------------------------------------------- */

    const runDocumentAction = (doc, action) => {
        if (action === "print") {
            if (!printDocument(doc)) {
                toast.error("Please allow pop-ups to print.");
            }

            return Promise.resolve();
        }

        if (action === "download") {
            return downloadDocumentPdf(doc).then(() =>
                toast.success("PDF downloaded successfully!")
            );
        }

        return Promise.resolve();
    };

    // BILL of a pending session
    const handleBill = async (session, action = "view") => {
        const key = `bill-${session.session_id}-${action}`;

        if (busyKey) return;

        try {
            setBusyKey(key);

            const response = await api.get(
                `/admin/payments/session/${session.session_id}/bill`
            );

            const doc = normalizeBill(response.data?.data);

            if (action === "view") {
                setDocumentModal({
                    title: "Combined Bill",
                    subtitle: `${session.table?.table_number || "Table"} · ${session.session_number}`,
                    doc,
                });
            } else {
                await runDocumentAction(doc, action);
            }
        } catch (error) {
            console.error("Bill error:", error);

            toast.error(errorMessage(error, "Unable to load the bill."));
        } finally {
            setBusyKey(null);
        }
    };

    // ADMIN GENERATES BILL -> goes to staff for payment collection
    const handleGenerateBill = async (session) => {
        const key = `generate-${session.session_id}`;

        if (busyKey) return;

        try {
            setBusyKey(key);

            const response = await api.post(
                `/admin/payments/session/${session.session_id}/generate-bill`
            );

            toast.success(
                response.data?.message ||
                    "Bill generated and sent to staff for payment."
            );

            await fetchPendingSessions();

            setDocumentModal({
                title: "Combined Bill",
                subtitle: `${session.table?.table_number || "Table"} · ${session.session_number}`,
                doc: normalizeBill(response.data?.data),
            });
        } catch (error) {
            console.error("Generate bill error:", error);

            toast.error(errorMessage(error, "Unable to generate the bill."));

            await fetchPendingSessions();
        } finally {
            setBusyKey(null);
        }
    };

    // RECEIPT of a paid payment
    const handleReceipt = async (payment, action = "view") => {
        const key = `receipt-${payment.payment_id}-${action}`;

        if (busyKey) return;

        try {
            setBusyKey(key);

            const response = await api.get(
                `/admin/payments/${payment.payment_id}/receipt`
            );

            const doc = normalizeReceipt(response.data?.data);

            if (action === "view") {
                setDocumentModal({
                    title: "Payment Receipt",
                    subtitle: payment.receipt_number,
                    doc,
                });
            } else {
                await runDocumentAction(doc, action);
            }
        } catch (error) {
            console.error("Receipt error:", error);

            toast.error(errorMessage(error, "Unable to load the receipt."));
        } finally {
            setBusyKey(null);
        }
    };

    if (!firstLoadDone) {
        return <PageLoader text="Loading payments..." />;
    }

    return (
        <div className="payments-page">

            {/* HEADER */}
            <div className="payments-header">
                <div>
                    <h2>Payment Overview</h2>
                    <p>
                        Monitor collected payments, pending bills and receipts.
                    </p>
                </div>

                <div className="payments-header-actions">
                    <button
                        type="button"
                        className="pending-payments-button"
                        onClick={() => setPendingOpen(true)}
                    >
                        <Wallet size={16} />
                        Pending Payments
                        <span>{pendingSessions.length}</span>
                    </button>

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
            </div>

            {/* DATE FILTER */}
            <div className="payments-date-filter">
                <CalendarDays size={18} />

                <label htmlFor="payment-date">Report Date</label>

                <input
                    id="payment-date"
                    type="date"
                    value={date}
                    onChange={(e) => handleDateChange(e.target.value)}
                />
            </div>

            {/* SUMMARY */}
            <div className="payment-summary-grid">

                <div className="payment-summary-card">
                    <div className="payment-summary-icon purple">
                        <CreditCard size={22} />
                    </div>

                    <span>Total Collected</span>

                    <h3>{formatMoney(summary.total_sales)}</h3>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon green">
                        <Banknote size={22} />
                    </div>

                    <span>Cash Received</span>

                    <h3>{formatMoney(summary.total_cash_received)}</h3>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon blue">
                        <Wallet size={22} />
                    </div>

                    <span>Staff Tips</span>

                    <h3>{formatMoney(summary.total_staff_tips)}</h3>
                </div>

                <div
                    className="payment-summary-card clickable"
                    onClick={() => setPendingOpen(true)}
                >
                    <div className="payment-summary-icon orange">
                        <Clock size={22} />
                    </div>

                    <span>Pending Amount</span>

                    <h3>{formatMoney(pendingAmount)}</h3>
                </div>

            </div>

            {/* PAYMENT HISTORY */}
            <div className="payments-table-card">

                <div className="payments-table-header">
                    <div>
                        <h3>Payment History</h3>
                        <p>Successful combined session payments.</p>
                    </div>

                    <div className="payment-search">
                        <Search size={17} />

                        <input
                            type="text"
                            placeholder="Search receipt, table, session..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="payments-table-wrapper">
                    <table className="payments-table">
                        <thead>
                            <tr>
                                <th>Receipt</th>
                                <th>Table</th>
                                <th>Session</th>
                                <th>Method</th>
                                <th>Bill Amount</th>
                                <th>Tip</th>
                                <th>Change</th>
                                <th>Received By</th>
                                <th>Paid At</th>
                                <th>Status</th>
                                <th>Receipt Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="11" className="payment-empty">
                                        Loading payment history...
                                    </td>
                                </tr>
                            ) : filteredPayments.length === 0 ? (
                                <tr>
                                    <td colSpan="11" className="payment-empty">
                                        <Receipt size={30} />
                                        <span>No payment records found.</span>
                                    </td>
                                </tr>
                            ) : (
                                filteredPayments.map((payment) => (
                                    <tr key={payment.payment_id}>
                                        <td>
                                            <strong>
                                                {payment.receipt_number}
                                            </strong>
                                        </td>

                                        <td>
                                            {payment.table?.table_number || "-"}
                                        </td>

                                        <td>
                                            {payment.session?.session_number || "-"}
                                        </td>

                                        <td>
                                            <span className="payment-method cash">
                                                {payment.payment_method}
                                            </span>
                                        </td>

                                        <td>
                                            <strong>
                                                {formatMoney(payment.bill_amount)}
                                            </strong>
                                        </td>

                                        <td>{formatMoney(payment.tip_amount)}</td>

                                        <td>
                                            {formatMoney(payment.change_returned)}
                                        </td>

                                        <td>
                                            {payment.received_by?.name || "-"}
                                        </td>

                                        <td>{formatDateTime(payment.paid_at)}</td>

                                        <td>
                                            <span className="payment-status paid">
                                                Paid
                                            </span>
                                        </td>

                                        <td>
                                            <div className="payment-row-actions">
                                                <button
                                                    type="button"
                                                    title="View Receipt"
                                                    disabled={busyKey !== null}
                                                    onClick={() =>
                                                        handleReceipt(payment, "view")
                                                    }
                                                >
                                                    <Eye size={15} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Print Receipt"
                                                    disabled={busyKey !== null}
                                                    onClick={() =>
                                                        handleReceipt(payment, "print")
                                                    }
                                                >
                                                    <Printer size={15} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Download Receipt PDF"
                                                    disabled={busyKey !== null}
                                                    onClick={() =>
                                                        handleReceipt(
                                                            payment,
                                                            "download"
                                                        )
                                                    }
                                                >
                                                    <Download size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

            </div>

            {/* PENDING TABLE PAYMENTS POPUP */}
            {pendingOpen && (
                <div
                    className="pending-modal-overlay"
                    onClick={() => setPendingOpen(false)}
                >
                    <div
                        className="pending-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="pending-modal-header">
                            <div>
                                <h3>Pending Table Payments</h3>
                                <p>
                                    Generate the bill, then staff collects the
                                    cash. {billedCount} of{" "}
                                    {pendingSessions.length} bills generated.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setPendingOpen(false)}
                                aria-label="Close"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="pending-modal-body">
                            {pendingSessions.length === 0 ? (
                                <div className="payment-empty pending-empty">
                                    <Wallet size={30} />
                                    <span>No pending table payments.</span>
                                </div>
                            ) : (
                                <div className="payments-pending-grid">
                                    {pendingSessions.map((session) => {
                                        const generated = Boolean(
                                            session.bill_generated
                                        );

                                        return (
                                            <div
                                                className="payments-pending-card"
                                                key={session.session_id}
                                            >
                                                <div className="payments-pending-top">
                                                    <strong>
                                                        <Armchair size={17} />
                                                        {session.table?.table_number ||
                                                            "-"}
                                                    </strong>

                                                    <span
                                                        className={`bill-status ${
                                                            generated
                                                                ? "generated"
                                                                : "waiting"
                                                        }`}
                                                    >
                                                        {generated
                                                            ? "Bill Generated"
                                                            : "Bill Not Generated"}
                                                    </span>
                                                </div>

                                                <p>{session.session_number}</p>

                                                <div>
                                                    <span>Orders</span>
                                                    <strong>
                                                        {session.total_orders}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Pending Bill</span>
                                                    <strong>
                                                        {formatMoney(
                                                            session.pending_bill_amount
                                                        )}
                                                    </strong>
                                                </div>

                                                <div className="payments-pending-orders">
                                                    {(session.orders || []).map(
                                                        (order) => (
                                                            <div key={order.order_id}>
                                                                <span>
                                                                    Order #
                                                                    {order.order_id}
                                                                </span>

                                                                <strong>
                                                                    {formatMoney(
                                                                        order.total_amount
                                                                    )}
                                                                </strong>
                                                            </div>
                                                        )
                                                    )}
                                                </div>

                                                {generated ? (
                                                    <>
                                                        <small className="bill-sent-note">
                                                            <CheckCircle2 size={14} />
                                                            Sent to staff
                                                            {session.bill_generated_at
                                                                ? ` · ${formatDateTime(
                                                                      session.bill_generated_at
                                                                  )}`
                                                                : ""}
                                                            . Waiting for payment.
                                                        </small>

                                                        <div className="pending-session-actions">
                                                            <button
                                                                type="button"
                                                                className="view-receipt-button"
                                                                disabled={busyKey !== null}
                                                                onClick={() =>
                                                                    handleBill(session, "view")
                                                                }
                                                            >
                                                                <Eye size={15} />
                                                                View Bill
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="bill-icon-button"
                                                                disabled={busyKey !== null}
                                                                onClick={() =>
                                                                    handleBill(session, "print")
                                                                }
                                                            >
                                                                <Printer size={15} />
                                                                Print
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="bill-icon-button"
                                                                disabled={busyKey !== null}
                                                                onClick={() =>
                                                                    handleBill(
                                                                        session,
                                                                        "download"
                                                                    )
                                                                }
                                                            >
                                                                <Download size={15} />
                                                                Download
                                                            </button>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <div className="pending-session-actions">
                                                        <button
                                                            type="button"
                                                            className="generate-bill-button"
                                                            disabled={busyKey !== null}
                                                            onClick={() =>
                                                                handleGenerateBill(session)
                                                            }
                                                        >
                                                            <FileText size={15} />
                                                            {busyKey ===
                                                            `generate-${session.session_id}`
                                                                ? "Generating..."
                                                                : "Generate Bill"}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* BILL / RECEIPT DOCUMENT POPUP */}
            {documentModal && (
                <PaymentDocumentModal
                    title={documentModal.title}
                    subtitle={documentModal.subtitle}
                    doc={documentModal.doc}
                    onClose={() => setDocumentModal(null)}
                />
            )}
        </div>
    );
}

export default Payments;