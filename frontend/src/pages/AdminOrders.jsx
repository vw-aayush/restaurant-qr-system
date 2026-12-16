
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
    ChevronDown,
    Eye,
    Pencil,
    Trash2,
    X,
    Plus,
    Minus,
    Save,
    LoaderCircle,
    RefreshCw,
    Utensils,
    ShoppingBag,
    Clock,
    CreditCard,
    User,
    Phone,
    MapPin,
    MessageSquare,
} from "lucide-react";

import api from "../services/api";
import "./css/AdminOrders.css";

const REFRESH_MS = 5000;

const STATUS_FILTERS = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "preparing", label: "Preparing" },
    { key: "ready", label: "Ready" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
];

const NON_CANCELLABLE = ["preparing", "ready", "completed"];

const getCollection = (response) => {
    let data = response?.data;

    while (data && !Array.isArray(data) && data.data !== undefined) {
        data = data.data;
    }

    return Array.isArray(data) ? data : [];
};

const isPaid = (order) =>
    String(order?.payment_status || "").toLowerCase() === "paid";

const canCancel = (order) =>
    !NON_CANCELLABLE.includes(order?.status);

const formatPrice = (amount) =>
    `₹${Number(amount || 0).toFixed(2)}`;

const formatDateTime = (date) => {
    if (!date) return "Not updated yet";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
};

const getTableName = (order) =>
    order.restaurant_table?.table_name ||
    order.restaurant_table?.table_number ||
    "N/A";

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [counts, setCounts] = useState(null);
    const [statusFilter, setStatusFilter] = useState("all");

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [expandedOrderId, setExpandedOrderId] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [editingOrder, setEditingOrder] = useState(null);

    const [tables, setTables] = useState([]);
    const [foodItems, setFoodItems] = useState([]);

    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [loadingEditData, setLoadingEditData] = useState(false);
    const [updatingStatusId, setUpdatingStatusId] = useState(null);

    const [lastUpdated, setLastUpdated] = useState(null);

    const [editForm, setEditForm] = useState({
        customer_name: "",
        customer_phone: "",
        table_id: "",
        items: [],
    });

    // Fetch orders
    const fetchOrders = useCallback(async (manual = false) => {
        try {
            if (manual) setRefreshing(true);

            const response = await api.get("/admin/orders", {
                params:
                    statusFilter === "all"
                        ? {}
                        : { status: statusFilter },
            });

            const data = getCollection(response);

            setOrders(data);
            setCounts(response?.data?.counts || null);
            setLastUpdated(new Date());

            setSelectedOrder((previous) => {
                if (!previous) return null;

                return (
                    data.find(
                        (order) => Number(order.id) === Number(previous.id)
                    ) || previous
                );
            });

            setEditingOrder((previous) => {
                if (!previous) return null;

                return (
                    data.find(
                        (order) => Number(order.id) === Number(previous.id)
                    ) || previous
                );
            });
        } catch (error) {
            console.error("Fetch orders error:", error);

            if (manual) {
                toast.error("Failed to refresh orders.");
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [statusFilter]);

    // Expand / collapse order
    const toggleOrderDetails = (orderId) => {
        setExpandedOrderId((previous) =>
            previous === orderId ? null : orderId
        );
    };

    // Update order status
    const updateStatus = async (order, status) => {
        if (updatingStatusId !== null) return;

        if (status === "cancelled" && !canCancel(order)) {
            toast.error(
                order.status === "completed"
                    ? "Completed orders cannot be cancelled."
                    : "Orders being prepared cannot be cancelled."
            );
            return;
        }

        setUpdatingStatusId(order.id);

        try {
            await api.put(`/admin/orders/${order.id}/status`, {
                status,
            });

            toast.success("Order status updated successfully!");
            await fetchOrders();
        } catch (error) {
            console.error("Update status error:", error);

            toast.error(
                error.response?.data?.message ||
                "Failed to update order status."
            );

            await fetchOrders();
        } finally {
            setUpdatingStatusId(null);
        }
    };

    // Auto refresh
    useEffect(() => {
        fetchOrders();

        const interval = setInterval(() => {
            fetchOrders();
        }, REFRESH_MS);

        return () => clearInterval(interval);
    }, [fetchOrders]);

    const visibleOrders =
        statusFilter === "all"
            ? orders
            : orders.filter((order) => order.status === statusFilter);

    const getCount = (key) => {
        if (counts && counts[key] !== undefined) {
            return counts[key];
        }

        if (key === "all") return orders.length;

        return orders.filter((order) => order.status === key).length;
    };

    // Open edit modal
    const openEditModal = async (order) => {
        if (isPaid(order)) {
            toast.error("Paid orders cannot be edited.");
            return;
        }

        setLoadingEditData(true);

        try {
            const [tableResponse, foodResponse] = await Promise.all([
                api.get("/tables"),
                api.get("/food-items"),
            ]);

            setTables(getCollection(tableResponse));
            setFoodItems(getCollection(foodResponse));

            setEditForm({
                customer_name: order.customer_name || "",
                customer_phone: order.customer_phone || "",
                table_id: String(order.table_id || ""),
                items: (order.items || []).map((item) => ({
                    food_item_id: String(item.food_item_id || ""),
                    quantity: Number(item.quantity) || 1,
                })),
            });

            setEditingOrder(order);
        } catch (error) {
            console.error("Edit data loading error:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to load tables or food items."
            );
        } finally {
            setLoadingEditData(false);
        }
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setEditForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const addItem = () => {
        setEditForm((previous) => ({
            ...previous,
            items: [
                ...previous.items,
                { food_item_id: "", quantity: 1 },
            ],
        }));
    };

    const removeItem = (index) => {
        setEditForm((previous) => ({
            ...previous,
            items: previous.items.filter(
                (_, itemIndex) => itemIndex !== index
            ),
        }));
    };

    const updateItem = (index, field, value) => {
        setEditForm((previous) => ({
            ...previous,
            items: previous.items.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, [field]: value }
                    : item
            ),
        }));
    };

    const calculateTotal = () => {
        return editForm.items.reduce((total, item) => {
            const food = foodItems.find(
                (foodItem) =>
                    String(foodItem.id) === String(item.food_item_id)
            );

            if (!food) return total;

            return (
                total +
                Number(food.price) * Number(item.quantity || 0)
            );
        }, 0);
    };

    // Save edited order
    const saveOrder = async (e) => {
        e.preventDefault();

        if (!editingOrder) return;

        if (isPaid(editingOrder)) {
            toast.error("Paid orders cannot be edited.");
            return;
        }

        if (!editForm.customer_name.trim()) {
            toast.error("Customer name is required.");
            return;
        }

        if (!editForm.customer_phone.trim()) {
            toast.error("Customer phone is required.");
            return;
        }

        if (!editForm.table_id) {
            toast.error("Please select a table.");
            return;
        }

        if (editForm.items.length === 0) {
            toast.error("Please add at least one food item.");
            return;
        }

        const invalidItem = editForm.items.some(
            (item) =>
                !item.food_item_id ||
                Number(item.quantity) < 1 ||
                Number(item.quantity) > 100
        );

        if (invalidItem) {
            toast.error("Please select valid food items and quantities.");
            return;
        }

        const selectedIds = editForm.items.map(
            (item) => String(item.food_item_id)
        );

        if (new Set(selectedIds).size !== selectedIds.length) {
            toast.error("Duplicate food items are not allowed.");
            return;
        }

        setSaving(true);

        try {
            await api.put(`/admin/orders/${editingOrder.id}`, {
                customer_name: editForm.customer_name.trim(),
                customer_phone: editForm.customer_phone.trim(),
                table_id: Number(editForm.table_id),
                items: editForm.items.map((item) => ({
                    food_item_id: Number(item.food_item_id),
                    quantity: Number(item.quantity),
                })),
            });

            toast.success("Order updated successfully!");
            setEditingOrder(null);
            await fetchOrders();
        } catch (error) {
            console.error("Update order error:", error);

            const validationErrors = error.response?.data?.errors;

            if (validationErrors) {
                toast.error(Object.values(validationErrors).flat()[0]);
            } else {
                toast.error(
                    error.response?.data?.message ||
                    "Failed to update order."
                );
            }
        } finally {
            setSaving(false);
        }
    };

    // Delete order
    const deleteOrder = async (order) => {
        if (isPaid(order)) {
            toast.error("Paid orders cannot be deleted.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete Order #${order.id}?`
        );

        if (!confirmed) return;

        setDeletingId(order.id);

        try {
            await api.delete(`/admin/orders/${order.id}`);

            toast.success("Order deleted successfully!");

            if (selectedOrder?.id === order.id) {
                setSelectedOrder(null);
            }

            if (expandedOrderId === order.id) {
                setExpandedOrderId(null);
            }

            await fetchOrders();
        } catch (error) {
            console.error("Delete order error:", error);

            toast.error(
                error.response?.data?.message ||
                "Failed to delete order."
            );
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) {
        return (
            <div className="admin-orders-loading">
                <LoaderCircle size={30} className="orders-spinner" />
                <p>Loading orders...</p>
            </div>
        );
    }

    return (
        <div className="admin-orders">

            {/* PAGE HEADER */}
            <div className="orders-page-header">
                <div>
                    <h2>Order Management</h2>
                    <p>Manage and track all restaurant customer orders.</p>

                    {lastUpdated && (
                        <small>
                            Last synced:{" "}
                            {lastUpdated.toLocaleTimeString("en-IN")}
                        </small>
                    )}
                </div>

                <div className="orders-header-actions">
                    <div className="orders-total-count">
                        Total Orders: {getCount("all")}
                    </div>

                    <button
                        type="button"
                        className="orders-refresh-btn"
                        onClick={() => fetchOrders(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "orders-spinner" : ""}
                        />
                        Refresh
                    </button>
                </div>
            </div>

            {/* STATUS FILTERS */}
            <div className="orders-filters">
                {STATUS_FILTERS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        className={`orders-filter ${item.key} ${
                            statusFilter === item.key ? "active" : ""
                        }`}
                        onClick={() => setStatusFilter(item.key)}
                    >
                        {item.label}
                        <span>{getCount(item.key)}</span>
                    </button>
                ))}
            </div>

            {/* ORDER ACCORDION LIST */}
            <div className="orders-accordion-list">
                {visibleOrders.length === 0 ? (
                    <div className="orders-empty-state">
                        <ShoppingBag size={38} />
                        <h3>No Orders Found</h3>
                        <p>
                            {statusFilter === "all"
                                ? "Customer orders will appear here."
                                : `No ${statusFilter} orders found.`}
                        </p>
                    </div>
                ) : (
                    visibleOrders.map((order) => {
                        const isExpanded =
                            expandedOrderId === order.id;

                        const extraItems =
                            order.extra_items || order.extraItems || [];

                        return (
                            <div
                                className={`order-accordion-card ${
                                    isExpanded ? "expanded" : ""
                                }`}
                                key={order.id}
                            >
                                {/* CLICKABLE ORDER HEADER */}
                                <div
                                    className="order-accordion-header"
                                    role="button"
                                    tabIndex={0}
                                    aria-expanded={isExpanded}
                                    onClick={() =>
                                        toggleOrderDetails(order.id)
                                    }
                                    onKeyDown={(e) => {
                                        if (
                                            e.key === "Enter" ||
                                            e.key === " "
                                        ) {
                                            e.preventDefault();
                                            toggleOrderDetails(order.id);
                                        }
                                    }}
                                >
                                    <div className="order-card-main">
                                        <div className="order-card-id">
                                            <span>ORDER</span>
                                            <strong>#{order.id}</strong>
                                        </div>

                                        <div className="order-card-customer">
                                            <div className="order-card-icon">
                                                <User size={17} />
                                            </div>
                                            <div>
                                                <strong>
                                                    {order.customer_name || "N/A"}
                                                </strong>
                                                <small>
                                                    {order.customer_phone || "N/A"}
                                                </small>
                                            </div>
                                        </div>

                                        <div className="order-card-table">
                                            <MapPin size={16} />
                                            <span>{getTableName(order)}</span>
                                        </div>

                                        <div className="order-card-items-count">
                                            <ShoppingBag size={16} />
                                            <span>
                                                {(order.items?.length || 0) +
                                                    extraItems.length} items
                                            </span>
                                        </div>

                                        <div className="order-card-total">
                                            <small>ORDER TOTAL</small>
                                            <strong>
                                                {formatPrice(order.total_amount)}
                                            </strong>
                                        </div>

                                        <span
                                            className={`order-status ${order.status}`}
                                        >
                                            {order.status}
                                        </span>

                                        <div
                                            className={`order-expand-icon ${
                                                isExpanded ? "active" : ""
                                            }`}
                                        >
                                            <ChevronDown size={20} />
                                        </div>
                                    </div>
                                </div>

                                {/* EXPANDED DETAILS */}
                                {isExpanded && (
                                    <div className="order-accordion-body">

                                        <div className="order-details-top">
                                            <div>
                                                <h3>
                                                    Order Details #{order.id}
                                                </h3>
                                                <p>
                                                    Complete customer order
                                                    information
                                                </p>
                                            </div>

                                            <div className="order-detail-actions">
                                                <button
                                                    type="button"
                                                    className="order-view-btn"
                                                    onClick={() =>
                                                        setSelectedOrder(order)
                                                    }
                                                >
                                                    <Eye size={15} />
                                                    View
                                                </button>

                                                <button
                                                    type="button"
                                                    className="order-edit-btn"
                                                    disabled={isPaid(order)}
                                                    onClick={() =>
                                                        openEditModal(order)
                                                    }
                                                >
                                                    <Pencil size={15} />
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="order-delete-btn"
                                                    disabled={
                                                        isPaid(order) ||
                                                        deletingId === order.id
                                                    }
                                                    onClick={() =>
                                                        deleteOrder(order)
                                                    }
                                                >
                                                    {deletingId === order.id ? (
                                                        <LoaderCircle
                                                            size={15}
                                                            className="orders-spinner"
                                                        />
                                                    ) : (
                                                        <Trash2 size={15} />
                                                    )}
                                                    Delete
                                                </button>
                                            </div>
                                        </div>

                                        <div className="order-detail-grid">

                                            {/* CUSTOMER */}
                                            <div className="order-detail-box">
                                                <h4>
                                                    <User size={16} />
                                                    Customer Information
                                                </h4>

                                                <div className="order-info-row">
                                                    <span>Name</span>
                                                    <strong>
                                                        {order.customer_name || "N/A"}
                                                    </strong>
                                                </div>

                                                <div className="order-info-row">
                                                    <span>Phone</span>
                                                    <strong>
                                                        {order.customer_phone || "N/A"}
                                                    </strong>
                                                </div>

                                                <div className="order-info-row">
                                                    <span>Table</span>
                                                    <strong>
                                                        {getTableName(order)}
                                                    </strong>
                                                </div>
                                            </div>

                                            {/* FOOD ITEMS */}
                                            <div className="order-detail-box">
                                                <h4>
                                                    <Utensils size={16} />
                                                    Food Items
                                                </h4>

                                                {order.items?.length ? (
                                                    order.items.map((item) => (
                                                        <div
                                                            className="order-detail-product"
                                                            key={item.id}
                                                        >
                                                            <div>
                                                                <strong>
                                                                    {item.item_name}
                                                                </strong>
                                                                <small>
                                                                    {formatPrice(item.price)}
                                                                    {" × "}
                                                                    {item.quantity}
                                                                </small>
                                                            </div>

                                                            <strong>
                                                                {formatPrice(item.subtotal)}
                                                            </strong>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="order-no-data">
                                                        No food items.
                                                    </p>
                                                )}
                                            </div>

                                            {/* EXTRA ITEMS */}
                                            <div className="order-detail-box">
                                                <h4>
                                                    <ShoppingBag size={16} />
                                                    Extra Items
                                                </h4>

                                                {extraItems.length ? (
                                                    extraItems.map((item) => (
                                                        <div
                                                            className="order-detail-product extra"
                                                            key={item.id}
                                                        >
                                                            <div>
                                                                <strong>
                                                                    {item.item_name}
                                                                </strong>
                                                                <small>
                                                                    {formatPrice(item.price)}
                                                                    {" × "}
                                                                    {item.quantity}
                                                                </small>
                                                            </div>

                                                            <strong>
                                                                {formatPrice(item.subtotal)}
                                                            </strong>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="order-no-data">
                                                        No extra items.
                                                    </p>
                                                )}
                                            </div>

                                            {/* SPECIAL INSTRUCTIONS */}
                                            <div className="order-detail-box">
                                                <h4>
                                                    <MessageSquare size={16} />
                                                    Special Instructions
                                                </h4>

                                                <p className="order-instructions">
                                                    {order.special_instructions ||
                                                        "No special instructions."}
                                                </p>
                                            </div>

                                            {/* PAYMENT */}
                                            <div className="order-detail-box">
                                                <h4>
                                                    <CreditCard size={16} />
                                                    Payment Information
                                                </h4>

                                                <div className="order-info-row">
                                                    <span>Payment Method</span>
                                                    <strong>
                                                        {order.payment_method || "N/A"}
                                                    </strong>
                                                </div>

                                                <div className="order-info-row">
                                                    <span>Payment Status</span>
                                                    <strong
                                                        className={
                                                            isPaid(order)
                                                                ? "text-success"
                                                                : "text-warning"
                                                        }
                                                    >
                                                        {order.payment_status || "Pending"}
                                                    </strong>
                                                </div>

                                                <div className="order-grand-total">
                                                    <span>Grand Total</span>
                                                    <strong>
                                                        {formatPrice(order.total_amount)}
                                                    </strong>
                                                </div>
                                            </div>

                                            {/* TIMELINE */}
                                            <div className="order-detail-box">
                                                <h4>
                                                    <Clock size={16} />
                                                    Order Timeline
                                                </h4>

                                                <div className="order-info-row">
                                                    <span>Order Placed</span>
                                                    <strong>
                                                        {formatDateTime(order.created_at)}
                                                    </strong>
                                                </div>

                                                <div className="order-info-row">
                                                    <span>Preparing</span>
                                                    <strong>
                                                        {formatDateTime(order.preparing_at)}
                                                    </strong>
                                                </div>

                                                <div className="order-info-row">
                                                    <span>Ready</span>
                                                    <strong>
                                                        {formatDateTime(order.ready_at)}
                                                    </strong>
                                                </div>

                                                <div className="order-info-row">
                                                    <span>Completed</span>
                                                    <strong>
                                                        {formatDateTime(order.completed_at)}
                                                    </strong>
                                                </div>
                                            </div>
                                        </div>

                                        {/* STATUS UPDATE */}
                                        <div className="order-status-update">
                                            <div>
                                                <strong>Update Order Status</strong>
                                                <small>
                                                    Current status: {order.status}
                                                </small>
                                            </div>

                                            <div className="order-status-control">
                                                <select
                                                    value={order.status || "pending"}
                                                    disabled={
                                                        updatingStatusId === order.id
                                                    }
                                                    onChange={(e) =>
                                                        updateStatus(
                                                            order,
                                                            e.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="pending">
                                                        Pending
                                                    </option>
                                                    <option value="preparing">
                                                        Preparing
                                                    </option>
                                                    <option value="ready">
                                                        Ready
                                                    </option>
                                                    <option value="completed">
                                                        Completed
                                                    </option>
                                                    <option
                                                        value="cancelled"
                                                        disabled={
                                                            !canCancel(order) &&
                                                            order.status !== "cancelled"
                                                        }
                                                    >
                                                        Cancelled
                                                    </option>
                                                </select>

                                                {updatingStatusId === order.id && (
                                                    <LoaderCircle
                                                        size={17}
                                                        className="orders-spinner"
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* VIEW ORDER MODAL */}
            {selectedOrder && (
                <div
                    className="order-modal-overlay"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="order-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="close-modal"
                            onClick={() => setSelectedOrder(null)}
                        >
                            <X size={20} />
                        </button>

                        <h2>Order Details #{selectedOrder.id}</h2>

                        <p>
                            <strong>Customer:</strong>
                            <span>{selectedOrder.customer_name}</span>
                        </p>

                        <p>
                            <strong>Phone:</strong>
                            <span>{selectedOrder.customer_phone}</span>
                        </p>

                        <p>
                            <strong>Table:</strong>
                            <span>{getTableName(selectedOrder)}</span>
                        </p>

                        <p>
                            <strong>Status:</strong>
                            <span
                                className={`order-status ${selectedOrder.status}`}
                            >
                                {selectedOrder.status}
                            </span>
                        </p>

                        <p>
                            <strong>Payment Method:</strong>
                            <span>
                                {selectedOrder.payment_method || "N/A"}
                            </span>
                        </p>

                        <p>
                            <strong>Payment Status:</strong>
                            <span>
                                {selectedOrder.payment_status || "Pending"}
                            </span>
                        </p>

                        <h3>Food Items</h3>

                        {selectedOrder.items?.map((item) => (
                            <div className="order-detail-item" key={item.id}>
                                <span>
                                    {item.item_name} × {item.quantity}
                                </span>
                                <strong>
                                    {formatPrice(item.subtotal)}
                                </strong>
                            </div>
                        ))}

                        <h3>Extra Items</h3>

                        {(selectedOrder.extra_items ||
                            selectedOrder.extraItems ||
                            []).map((item) => (
                            <div
                                className="order-detail-item"
                                key={item.id}
                            >
                                <span>
                                    {item.item_name} × {item.quantity}
                                </span>
                                <strong>
                                    {formatPrice(item.subtotal)}
                                </strong>
                            </div>
                        ))}

                        <h3>Special Instructions</h3>
                        <p className="order-modal-instructions">
                            {selectedOrder.special_instructions ||
                                "No special instructions."}
                        </p>

                        <div className="order-detail-total">
                            <span>Total Amount</span>
                            <strong>
                                {formatPrice(selectedOrder.total_amount)}
                            </strong>
                        </div>
                    </div>
                </div>
            )}

            {/* EDIT ORDER MODAL */}
            {editingOrder && (
                <div
                    className="order-modal-overlay"
                    onClick={() => !saving && setEditingOrder(null)}
                >
                    <div
                        className="order-modal order-edit-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="close-modal"
                            onClick={() => setEditingOrder(null)}
                            disabled={saving}
                        >
                            <X size={20} />
                        </button>

                        <h2>Edit Order #{editingOrder.id}</h2>

                        <form onSubmit={saveOrder}>
                            <div className="order-edit-field">
                                <label>Customer Name</label>
                                <input
                                    type="text"
                                    name="customer_name"
                                    value={editForm.customer_name}
                                    onChange={handleFormChange}
                                    required
                                />
                            </div>

                            <div className="order-edit-field">
                                <label>Customer Phone</label>
                                <input
                                    type="text"
                                    name="customer_phone"
                                    value={editForm.customer_phone}
                                    onChange={handleFormChange}
                                    maxLength="15"
                                    required
                                />
                            </div>

                            <div className="order-edit-field">
                                <label>Restaurant Table</label>
                                <select
                                    name="table_id"
                                    value={editForm.table_id}
                                    onChange={handleFormChange}
                                    required
                                >
                                    <option value="">Select Table</option>

                                    {tables.map((table) => (
                                        <option
                                            key={table.id}
                                            value={table.id}
                                        >
                                            {table.table_name ||
                                                `Table ${table.table_number}`}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="order-edit-items-header">
                                <h3>Food Items</h3>

                                <button
                                    type="button"
                                    onClick={addItem}
                                    className="order-add-item-btn"
                                >
                                    <Plus size={16} />
                                    Add Item
                                </button>
                            </div>

                            {editForm.items.map((item, index) => {
                                const selectedFood = foodItems.find(
                                    (food) =>
                                        String(food.id) ===
                                        String(item.food_item_id)
                                );

                                return (
                                    <div
                                        className="order-edit-item-row"
                                        key={index}
                                    >
                                        <select
                                            value={item.food_item_id}
                                            onChange={(e) =>
                                                updateItem(
                                                    index,
                                                    "food_item_id",
                                                    e.target.value
                                                )
                                            }
                                            required
                                        >
                                            <option value="">
                                                Select Food Item
                                            </option>

                                            {foodItems
                                                .filter(
                                                    (food) =>
                                                        Boolean(food.is_available) ||
                                                        String(food.id) ===
                                                        String(item.food_item_id)
                                                )
                                                .map((food) => (
                                                    <option
                                                        key={food.id}
                                                        value={food.id}
                                                    >
                                                        {food.name} -{" "}
                                                        {formatPrice(food.price)}
                                                    </option>
                                                ))}
                                        </select>

                                        <div className="order-quantity-control">
                                            <button
                                                type="button"
                                                disabled={
                                                    Number(item.quantity) <= 1
                                                }
                                                onClick={() =>
                                                    updateItem(
                                                        index,
                                                        "quantity",
                                                        Math.max(
                                                            1,
                                                            Number(item.quantity) - 1
                                                        )
                                                    )
                                                }
                                            >
                                                <Minus size={14} />
                                            </button>

                                            <span>{item.quantity}</span>

                                            <button
                                                type="button"
                                                disabled={
                                                    Number(item.quantity) >= 100
                                                }
                                                onClick={() =>
                                                    updateItem(
                                                        index,
                                                        "quantity",
                                                        Math.min(
                                                            100,
                                                            Number(item.quantity) + 1
                                                        )
                                                    )
                                                }
                                            >
                                                <Plus size={14} />
                                            </button>
                                        </div>

                                        <strong>
                                            {formatPrice(
                                                selectedFood
                                                    ? Number(selectedFood.price) *
                                                        Number(item.quantity)
                                                    : 0
                                            )}
                                        </strong>

                                        <button
                                            type="button"
                                            className="order-remove-item-btn"
                                            onClick={() => removeItem(index)}
                                            title="Remove Item"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                );
                            })}

                            {editForm.items.length === 0 && (
                                <p className="order-no-items">
                                    No food items added. Click Add Item.
                                </p>
                            )}

                            <div className="order-edit-total">
                                <span>Updated Food Total</span>
                                <strong>
                                    {formatPrice(calculateTotal())}
                                </strong>
                            </div>

                            <p className="order-edit-note">
                                Note: This edit form currently updates Food
                                Items only. Existing Extra Items are not
                                modified by this form.
                            </p>

                            <div className="order-edit-actions">
                                <button
                                    type="button"
                                    className="order-cancel-btn"
                                    onClick={() => setEditingOrder(null)}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="order-save-btn"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <LoaderCircle
                                                size={16}
                                                className="orders-spinner"
                                            />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={16} />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* EDIT DATA LOADING */}
            {loadingEditData && (
                <div className="order-edit-loading">
                    <LoaderCircle
                        size={26}
                        className="orders-spinner"
                    />
                    <span>Loading edit data...</span>
                </div>
            )}
        </div>
    );
}

export default AdminOrders;
