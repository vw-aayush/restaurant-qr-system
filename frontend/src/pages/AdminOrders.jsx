import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
    Eye,
    Pencil,
    Trash2,
    X,
    Plus,
    Minus,
    Save,
    LoaderCircle,
    RefreshCw,
} from "lucide-react";

import api from "../services/api";
import "./css/AdminOrders.css";

const REFRESH_MS = 5000;

// Status filter tabs
const STATUS_FILTERS = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "preparing", label: "Preparing" },
    { key: "ready", label: "Ready" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
];

// Orders in these statuses can no longer be cancelled
const NON_CANCELLABLE = ["preparing", "ready", "completed"];

// Extract arrays from common Laravel API response formats
const getCollection = (response) => {
    let data = response?.data;

    while (data && !Array.isArray(data) && data.data !== undefined) {
        data = data.data;
    }

    return Array.isArray(data) ? data : [];
};

// Check payment status
const isPaid = (order) =>
    String(order?.payment_status || "").toLowerCase() === "paid";

// Preparing, ready and completed orders cannot be cancelled
const canCancel = (order) => !NON_CANCELLABLE.includes(order?.status);

// Format date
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

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [counts, setCounts] = useState(null);
    const [statusFilter, setStatusFilter] = useState("all");

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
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

    // Fetch latest orders from shared database
    const fetchOrders = useCallback(
        async (manual = false) => {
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

                // Keep View modal synced with latest order data
                setSelectedOrder((previous) => {
                    if (!previous) return null;

                    return (
                        data.find(
                            (order) => Number(order.id) === Number(previous.id)
                        ) || previous
                    );
                });

                // Keep Edit modal's order reference updated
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
        },
        [statusFilter]
    );

    // Two-way shared status update (same API as Kitchen Display)
    const updateStatus = async (order, status) => {
        if (updatingStatusId !== null) return;

        if (status === "cancelled" && !canCancel(order)) {
            toast.error(
                order.status === "completed"
                    ? "Completed orders cannot be cancelled."
                    : "Orders that are being prepared cannot be cancelled."
            );
            return;
        }

        setUpdatingStatusId(order.id);

        try {
            await api.put(`/admin/orders/${order.id}/status`, {
                status,
            });

            toast.success("Order status updated successfully!");

            // Immediately fetch the latest shared status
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

    // Auto-refresh every 5 seconds (also reloads when the filter changes)
    useEffect(() => {
        fetchOrders();

        const interval = setInterval(() => {
            fetchOrders();
        }, REFRESH_MS);

        return () => clearInterval(interval);
    }, [fetchOrders]);

    // Orders shown in the table (extra safety if the API ignores the filter)
    const visibleOrders =
        statusFilter === "all"
            ? orders
            : orders.filter((order) => order.status === statusFilter);

    // Tab counts: use server counts, otherwise count the loaded orders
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

            const tableData = getCollection(tableResponse);
            const foodData = getCollection(foodResponse);

            setTables(tableData);
            setFoodItems(foodData);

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

    // Handle customer form changes
    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setEditForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Add food item
    const addItem = () => {
        setEditForm((previous) => ({
            ...previous,
            items: [
                ...previous.items,
                {
                    food_item_id: "",
                    quantity: 1,
                },
            ],
        }));
    };

    // Remove food item
    const removeItem = (index) => {
        setEditForm((previous) => ({
            ...previous,
            items: previous.items.filter(
                (_, itemIndex) => itemIndex !== index
            ),
        }));
    };

    // Update food item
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

    // Calculate total
    const calculateTotal = () => {
        return editForm.items.reduce((total, item) => {
            const food = foodItems.find(
                (foodItem) =>
                    String(foodItem.id) === String(item.food_item_id)
            );

            if (!food) return total;

            return total +
                Number(food.price) * Number(item.quantity || 0);
        }, 0);
    };

    // Save updated order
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
                <LoaderCircle size={28} className="orders-spinner" />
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
                    <p>Manage all restaurant customer orders.</p>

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
            <div className="orders-filters" role="tablist">
                {STATUS_FILTERS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={statusFilter === item.key}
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

            {/* ORDERS TABLE */}
            <div className="orders-table-wrapper">
                <table className="orders-table">
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Phone</th>
                            <th>Table</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th>Update Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        {visibleOrders.length === 0 ? (
                            <tr>
                                <td colSpan="10">
                                    {statusFilter === "all"
                                        ? "No orders found."
                                        : `No ${statusFilter} orders found.`}
                                </td>
                            </tr>
                        ) : (
                            visibleOrders.map((order) => (
                                <tr key={order.id}>
                                    <td>#{order.id}</td>

                                    <td>{order.customer_name || "N/A"}</td>

                                    <td>{order.customer_phone || "N/A"}</td>

                                    <td>
                                        {order.restaurant_table?.table_name ||
                                            order.restaurant_table?.table_number ||
                                            "N/A"}
                                    </td>

                                    <td>
                                        {order.items?.length ? (
                                            order.items.map((item) => (
                                                <div key={item.id}>
                                                    {item.item_name} × {item.quantity}
                                                </div>
                                            ))
                                        ) : "No items"}
                                    </td>

                                    <td>
                                        ₹{Number(order.total_amount || 0).toFixed(2)}
                                    </td>

                                    <td>
                                        <span
                                            className={`payment-status ${
                                                isPaid(order) ? "paid" : "unpaid"
                                            }`}
                                        >
                                            {order.payment_status || "Pending"}
                                        </span>
                                    </td>

                                    <td>
                                        <span className={`order-status ${order.status}`}>
                                            {order.status}
                                        </span>
                                    </td>

                                    <td>
                                        <select
                                            value={order.status || "pending"}
                                            disabled={updatingStatusId === order.id}
                                            onChange={(e) =>
                                                updateStatus(order, e.target.value)
                                            }
                                        >
                                            <option value="pending">Pending</option>
                                            <option value="preparing">Preparing</option>
                                            <option value="ready">Ready</option>
                                            <option value="completed">Completed</option>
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
                                            <small> Updating...</small>
                                        )}
                                    </td>

                                    <td>
                                        <div className="order-action-buttons">
                                            <button
                                                type="button"
                                                className="order-view-btn"
                                                title="View Details"
                                                onClick={() => setSelectedOrder(order)}
                                            >
                                                <Eye size={15} />
                                                <span>View</span>
                                            </button>

                                            <button
                                                type="button"
                                                className="order-edit-btn"
                                                title={
                                                    isPaid(order)
                                                        ? "Paid orders cannot be edited"
                                                        : "Edit Order"
                                                }
                                                disabled={isPaid(order)}
                                                onClick={() => openEditModal(order)}
                                            >
                                                <Pencil size={15} />
                                                <span>Edit</span>
                                            </button>

                                            <button
                                                type="button"
                                                className="order-delete-btn"
                                                title={
                                                    isPaid(order)
                                                        ? "Paid orders cannot be deleted"
                                                        : "Delete Order"
                                                }
                                                disabled={
                                                    isPaid(order) ||
                                                    deletingId === order.id
                                                }
                                                onClick={() => deleteOrder(order)}
                                            >
                                                {deletingId === order.id ? (
                                                    <LoaderCircle
                                                        size={15}
                                                        className="orders-spinner"
                                                    />
                                                ) : (
                                                    <Trash2 size={15} />
                                                )}

                                                <span>
                                                    {deletingId === order.id
                                                        ? "Deleting"
                                                        : "Delete"}
                                                </span>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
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
                            <span>
                                {selectedOrder.restaurant_table?.table_name ||
                                    selectedOrder.restaurant_table?.table_number ||
                                    "N/A"}
                            </span>
                        </p>

                        <p>
                            <strong>Status:</strong>
                            <span className={`order-status ${selectedOrder.status}`}>
                                {selectedOrder.status}
                            </span>
                        </p>

                        <p>
                            <strong>Payment Method:</strong>
                            <span>{selectedOrder.payment_method || "N/A"}</span>
                        </p>

                        <p>
                            <strong>Payment Status:</strong>
                            <span>{selectedOrder.payment_status || "Pending"}</span>
                        </p>

                        <h3>Ordered Items</h3>

                        {selectedOrder.items?.map((item) => (
                            <div key={item.id} className="order-detail-item">
                                <span>
                                    {item.item_name} × {item.quantity}
                                </span>
                                <span>
                                    ₹{Number(item.subtotal || 0).toFixed(2)}
                                </span>
                            </div>
                        ))}

                        <div className="order-detail-total">
                            <span>Total Amount</span>
                            <strong>
                                ₹{Number(selectedOrder.total_amount || 0).toFixed(2)}
                            </strong>
                        </div>

                        <h3>Order Timeline</h3>

                        <div className="admin-order-timeline">
                            <p>
                                <strong>Order Placed:</strong>
                                {formatDateTime(selectedOrder.created_at)}
                            </p>

                            <p>
                                <strong>Preparing:</strong>
                                {formatDateTime(selectedOrder.preparing_at)}
                            </p>

                            <p>
                                <strong>Estimated Time:</strong>
                                {selectedOrder.estimated_preparation_minutes
                                    ? `${selectedOrder.estimated_preparation_minutes} Minutes`
                                    : "Not specified"}
                            </p>

                            <p>
                                <strong>Ready:</strong>
                                {formatDateTime(selectedOrder.ready_at)}
                            </p>

                            <p>
                                <strong>Completed:</strong>
                                {formatDateTime(selectedOrder.completed_at)}
                            </p>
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
                                        <option key={table.id} value={table.id}>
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
                                        String(food.id) === String(item.food_item_id)
                                );

                                return (
                                    <div className="order-edit-item-row" key={index}>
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
                                            <option value="">Select Food Item</option>

                                            {foodItems
                                                .filter((food) =>
                                                    Boolean(food.is_available) ||
                                                    String(food.id) === String(item.food_item_id)
                                                )
                                                .map((food) => (
                                                    <option key={food.id} value={food.id}>
                                                        {food.name} - ₹
                                                        {Number(food.price).toFixed(2)}
                                                    </option>
                                                ))}
                                        </select>

                                        <div className="order-quantity-control">
                                            <button
                                                type="button"
                                                disabled={Number(item.quantity) <= 1}
                                                onClick={() =>
                                                    updateItem(
                                                        index,
                                                        "quantity",
                                                        Math.max(1, Number(item.quantity) - 1)
                                                    )
                                                }
                                            >
                                                <Minus size={14} />
                                            </button>

                                            <span>{item.quantity}</span>

                                            <button
                                                type="button"
                                                disabled={Number(item.quantity) >= 100}
                                                onClick={() =>
                                                    updateItem(
                                                        index,
                                                        "quantity",
                                                        Math.min(100, Number(item.quantity) + 1)
                                                    )
                                                }
                                            >
                                                <Plus size={14} />
                                            </button>
                                        </div>

                                        <strong>
                                            ₹
                                            {selectedFood
                                                ? (
                                                    Number(selectedFood.price) *
                                                    Number(item.quantity)
                                                ).toFixed(2)
                                                : "0.00"}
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
                                <span>Updated Total</span>
                                <strong>₹{calculateTotal().toFixed(2)}</strong>
                            </div>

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
                    <LoaderCircle size={26} className="orders-spinner" />
                    <span>Loading edit data...</span>
                </div>
            )}
        </div>
    );
}

export default AdminOrders;