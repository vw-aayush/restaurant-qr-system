
import { useEffect, useState } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    Package,
    CheckCircle2,
    XCircle,
    IndianRupee,
} from "lucide-react";
import toast from "react-hot-toast";

import api, { errorMessage } from "../services/api";
import "./css/ExtraItems.css";
import PageLoader from "../components/PageLoader";

const initialForm = {
    name: "",
    description: "",
    price: "",
    is_available: true,
};

function ExtraItems() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [form, setForm] = useState(initialForm);

    const fetchItems = async () => {
        try {
            const response = await api.get("/extra-items");
            setItems(response.data.data || []);
        } catch (error) {
            toast.error(errorMessage(error, "Failed to load extra items."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems();
    }, []);

    const openAddModal = () => {
        setEditingItem(null);
        setForm(initialForm);
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setForm({
            name: item.name || "",
            description: item.description || "",
            price: item.price || "",
            is_available: Boolean(item.is_available),
        });
        setShowModal(true);
    };

    const closeModal = () => {
        if (saving) return;
        setShowModal(false);
        setEditingItem(null);
        setForm(initialForm);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim()) {
            toast.error("Please enter item name.");
            return;
        }

        if (form.price === "" || Number(form.price) < 0) {
            toast.error("Please enter a valid price.");
            return;
        }

        setSaving(true);

        try {
            const payload = {
                name: form.name.trim(),
                description: form.description.trim() || null,
                price: Number(form.price),
                is_available: form.is_available,
            };

            if (editingItem) {
                await api.put(`/extra-items/${editingItem.id}`, payload);
                toast.success("Extra item updated successfully.");
            } else {
                await api.post("/extra-items", payload);
                toast.success("Extra item added successfully.");
            }

            setShowModal(false);
            setForm(initialForm);
            setEditingItem(null);

            await fetchItems();
        } catch (error) {
            toast.error(errorMessage(error, "Unable to save extra item."));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${item.name}"?`
        );

        if (!confirmed) return;

        try {
            await api.delete(`/extra-items/${item.id}`);
            toast.success("Extra item deleted successfully.");
            await fetchItems();
        } catch (error) {
            toast.error(errorMessage(error, "Unable to delete extra item."));
        }
    };

    const filteredItems = items.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase())
    );

    const availableCount = items.filter(
        (item) => item.is_available
    ).length;

    if (loading) {
        return <PageLoader text="Loading extra items..." />;
    }

    return (
        <div className="extra-items-page">
            <div className="extra-items-header">
                <div>
                    <span className="extra-items-eyebrow">
                        MENU CONFIGURATION
                    </span>

                    <h1>Extra Items</h1>

                    <p>
                        Manage additional items customers can add to their orders.
                    </p>
                </div>

                <button
                    className="extra-add-btn"
                    onClick={openAddModal}
                >
                    <Plus size={18} />
                    Add Extra Item
                </button>
            </div>

            <div className="extra-stats">
                <div className="extra-stat-card">
                    <div className="extra-stat-icon purple">
                        <Package size={21} />
                    </div>
                    <div>
                        <span>Total Items</span>
                        <h3>{items.length}</h3>
                    </div>
                </div>

                <div className="extra-stat-card">
                    <div className="extra-stat-icon green">
                        <CheckCircle2 size={21} />
                    </div>
                    <div>
                        <span>Available Items</span>
                        <h3>{availableCount}</h3>
                    </div>
                </div>

                <div className="extra-stat-card">
                    <div className="extra-stat-icon orange">
                        <XCircle size={21} />
                    </div>
                    <div>
                        <span>Unavailable Items</span>
                        <h3>{items.length - availableCount}</h3>
                    </div>
                </div>
            </div>

            <div className="extra-items-card">
                <div className="extra-items-toolbar">
                    <div>
                        <h2>All Extra Items</h2>
                        <p>Manage your additional order items.</p>
                    </div>

                    <div className="extra-search">
                        <Search size={17} />
                        <input
                            type="text"
                            placeholder="Search items..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="extra-table-wrapper">
                    <table className="extra-items-table">
                        <thead>
                            <tr>
                                <th>ITEM NAME</th>
                                <th>DESCRIPTION</th>
                                <th>PRICE</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="extra-empty">
                                        Loading extra items...
                                    </td>
                                </tr>
                            ) : filteredItems.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="extra-empty">
                                        No extra items found.
                                    </td>
                                </tr>
                            ) : (
                                filteredItems.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="extra-item-name">
                                                <span className="extra-item-icon">
                                                    <Package size={18} />
                                                </span>
                                                <strong>{item.name}</strong>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="extra-description">
                                                {item.description || "—"}
                                            </span>
                                        </td>

                                        <td>
                                            <strong className="extra-price">
                                                ₹{Number(item.price).toFixed(2)}
                                            </strong>
                                        </td>

                                        <td>
                                            <span
                                                className={`extra-status ${
                                                    item.is_available
                                                        ? "available"
                                                        : "unavailable"
                                                }`}
                                            >
                                                {item.is_available
                                                    ? "Available"
                                                    : "Unavailable"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="extra-actions">
                                                <button
                                                    className="extra-action-btn edit"
                                                    onClick={() => openEditModal(item)}
                                                    title="Edit"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    className="extra-action-btn delete"
                                                    onClick={() => handleDelete(item)}
                                                    title="Delete"
                                                >
                                                    <Trash2 size={16} />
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

            {showModal && (
                <div
                    className="extra-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) closeModal();
                    }}
                >
                    <div className="extra-modal">
                        <div className="extra-modal-header">
                            <div>
                                <h2>
                                    {editingItem
                                        ? "Edit Extra Item"
                                        : "Add Extra Item"}
                                </h2>
                                <p>
                                    Enter the additional item details below.
                                </p>
                            </div>

                            <button
                                className="extra-modal-close"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="extra-form-group">
                                <label>Item Name *</label>
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="e.g. Water Bottle"
                                    value={form.name}
                                    onChange={handleChange}
                                    maxLength={255}
                                    required
                                />
                            </div>

                            <div className="extra-form-group">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    placeholder="Enter item description..."
                                    value={form.description}
                                    onChange={handleChange}
                                    rows={3}
                                />
                            </div>

                            <div className="extra-form-group">
                                <label>Price (₹) *</label>
                                <div className="extra-price-input">
                                    <IndianRupee size={17} />
                                    <input
                                        type="number"
                                        name="price"
                                        placeholder="0.00"
                                        value={form.price}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>
                            </div>

                            <label className="extra-availability">
                                <input
                                    type="checkbox"
                                    name="is_available"
                                    checked={form.is_available}
                                    onChange={handleChange}
                                />
                                <span>
                                    Available for customers
                                </span>
                            </label>

                            <div className="extra-modal-footer">
                                <button
                                    type="button"
                                    className="extra-cancel-btn"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="extra-save-btn"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingItem
                                            ? "Update Item"
                                            : "Save Item"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ExtraItems;
