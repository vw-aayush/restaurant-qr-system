
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
    CreditCard,
    Banknote,
    Clock,
    CheckCircle,
    RefreshCw,
    Search,
    Receipt,
} from "lucide-react";

import api, { errorMessage } from "../services/api";
import "./css/Payments.css";

function Payments() {
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [methodFilter, setMethodFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [refreshing, setRefreshing] = useState(false);

    const fetchPayments = useCallback(async () => {
        try {
            setLoading(true);

            const response = await api.get("/admin/payments");

            const data = response.data?.data ?? response.data ?? [];

            setPayments(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Payment fetch error:", error);
            toast.error(errorMessage(error, "Unable to load payments."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    const filteredPayments = useMemo(() => {
        return payments.filter((payment) => {
            const matchesSearch =
                String(payment.id).includes(search) ||
                (payment.customer_name || "")
                    .toLowerCase()
                    .includes(search.toLowerCase()) ||
                (payment.transaction_id || "")
                    .toLowerCase()
                    .includes(search.toLowerCase());

            const matchesMethod =
                methodFilter === "all" ||
                payment.payment_method === methodFilter;

            const matchesStatus =
                statusFilter === "all" ||
                payment.payment_status === statusFilter;

            return matchesSearch && matchesMethod && matchesStatus;
        });
    }, [payments, search, methodFilter, statusFilter]);

    const summary = useMemo(() => {
        const paid = payments.filter(
            (payment) => payment.payment_status === "paid"
        );

        const pending = payments.filter(
            (payment) => payment.payment_status === "pending"
        );

        const cash = paid
            .filter((payment) => payment.payment_method === "cash")
            .reduce((total, payment) => total + Number(payment.total_amount || 0), 0);

        const online = paid
            .filter((payment) => payment.payment_method === "online")
            .reduce((total, payment) => total + Number(payment.total_amount || 0), 0);

        return {
            total: paid.reduce(
                (total, payment) => total + Number(payment.total_amount || 0),
                0
            ),
            cash,
            online,
            pending: pending.reduce(
                (total, payment) => total + Number(payment.total_amount || 0),
                0
            ),
        };
    }, [payments]);

    const formatCurrency = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(amount || 0));

    const handleRefresh = async () => {
        if (refreshing) return;

        setRefreshing(true);
        await fetchPayments();
        setRefreshing(false);
        toast.success("Payments refreshed successfully!");
    };

    const updatePayment = async (payment) => {
        const nextStatus =
            payment.payment_status === "paid" ? "pending" : "paid";

        try {
            await api.put(`/admin/payments/${payment.id}`, {
                payment_method: payment.payment_method || "cash",
                payment_status: nextStatus,
                transaction_id: payment.transaction_id || null,
            });

            toast.success(`Payment marked as ${nextStatus}.`);
            fetchPayments();
        } catch (error) {
            console.error(error);
            toast.error(errorMessage(error, "Unable to update payment."));
        }
    };

    return (
        <div className="payments-page">

            <div className="payments-header">
                <div>
                    <h2>Payment Overview</h2>
                    <p>Monitor payments and transaction history.</p>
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

            <div className="payment-summary-grid">

                <div className="payment-summary-card">
                    <div className="payment-summary-icon purple">
                        <CreditCard size={22} />
                    </div>
                    <span>Total Collected</span>
                    <h3>{formatCurrency(summary.total)}</h3>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon green">
                        <Banknote size={22} />
                    </div>
                    <span>Cash Payments</span>
                    <h3>{formatCurrency(summary.cash)}</h3>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon blue">
                        <CreditCard size={22} />
                    </div>
                    <span>Online Payments</span>
                    <h3>{formatCurrency(summary.online)}</h3>
                </div>

                <div className="payment-summary-card">
                    <div className="payment-summary-icon orange">
                        <Clock size={22} />
                    </div>
                    <span>Pending Amount</span>
                    <h3>{formatCurrency(summary.pending)}</h3>
                </div>

            </div>

            <div className="payments-table-card">

                <div className="payments-table-header">
                    <div>
                        <h3>Payment History</h3>
                        <p>View and manage all order payments.</p>
                    </div>

                    <div className="payments-filters">

                        <div className="payment-search">
                            <Search size={17} />
                            <input
                                type="text"
                                placeholder="Search order, customer..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <select
                            value={methodFilter}
                            onChange={(e) => setMethodFilter(e.target.value)}
                        >
                            <option value="all">All Methods</option>
                            <option value="cash">Cash</option>
                            <option value="online">Online</option>
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="failed">Failed</option>
                        </select>

                    </div>
                </div>

                <div className="payments-table-wrapper">
                    <table className="payments-table">
                        <thead>
                            <tr>
                                <th>Order</th>
                                <th>Customer</th>
                                <th>Table</th>
                                <th>Method</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Date</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="payment-empty">
                                        Loading payments...
                                    </td>
                                </tr>
                            ) : filteredPayments.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="payment-empty">
                                        <Receipt size={30} />
                                        <span>No payments found.</span>
                                    </td>
                                </tr>
                            ) : (
                                filteredPayments.map((payment) => (
                                    <tr key={payment.id}>
                                        <td>
                                            <strong>#{payment.id}</strong>
                                        </td>

                                        <td>
                                            {payment.customer_name || "Guest"}
                                        </td>

                                        <td>
                                            {payment.restaurant_table?.table_number || "-"}
                                        </td>

                                        <td>
                                            <span className={`payment-method ${payment.payment_method}`}>
                                                {payment.payment_method || "cash"}
                                            </span>
                                        </td>

                                        <td>
                                            <strong>
                                                {formatCurrency(payment.total_amount)}
                                            </strong>
                                        </td>

                                        <td>
                                            <span className={`payment-status ${payment.payment_status}`}>
                                                {payment.payment_status}
                                            </span>
                                        </td>

                                        <td>
                                            {payment.paid_at
                                                ? new Date(payment.paid_at).toLocaleDateString("en-IN")
                                                : new Date(payment.created_at).toLocaleDateString("en-IN")}
                                        </td>

                                        <td>
                                            {payment.payment_status === "paid" ? (
                                                <span className="payment-completed">
                                                    <CheckCircle size={15} />
                                                    Paid
                                                </span>
                                            ) : (
                                                <button
                                                    className="payment-mark-button"
                                                    onClick={() => updatePayment(payment)}
                                                >
                                                    Mark Paid
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="payments-table-footer">
                    Showing {filteredPayments.length} of {payments.length} payments
                </div>

            </div>
        </div>
    );
}

export default Payments;
