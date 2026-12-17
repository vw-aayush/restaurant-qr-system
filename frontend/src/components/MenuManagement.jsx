
import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";

import api, { imageUrl } from "../services/api";

import FoodItemForm from "./FoodItemForm";
import CategoryForm from "./CategoryForm";
import ConfirmDialog from "../components/ConfirmDialog";

import {
    Plus,
    Pencil,
    Trash2,
    RefreshCw,
    Utensils,
    ChefHat,
    CheckCircle,
    Image as ImageIcon,
} from "lucide-react";

import "./css/MenuManagement.css";
import PageLoader from "./PageLoader";

function MenuManagement() {
    // FOOD CATEGORY STATES
    const [categories, setCategories] = useState([]);
    const [showCategoryForm, setShowCategoryForm] = useState(false);
    const [editCategory, setEditCategory] = useState(null);
    const [deletingCategory, setDeletingCategory] = useState(null);
    const [categoryToDelete, setCategoryToDelete] = useState(null);

    // FOOD ITEM STATES
    const [foodItems, setFoodItems] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [deletingItem, setDeletingItem] = useState(null);
    const [itemToDelete, setItemToDelete] = useState(null);

    // COMMON STATES
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // FETCH MENU DATA
    const fetchMenuData = useCallback(async (showLoader = true) => {
        try {
            if (showLoader) {
                setLoading(true);
            }

            const [categoryResponse, foodResponse] = await Promise.all([
                api.get("/categories"),
                api.get("/food-items"),
            ]);

            setCategories(categoryResponse.data.data || []);
            setFoodItems(foodResponse.data.data || []);
        } catch (err) {
            console.error("Menu fetch error:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchMenuData();
    }, [fetchMenuData]);

    // REFRESH MENU
    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchMenuData(false);
        toast.success("Menu refreshed successfully!");
    };

    // CATEGORY FUNCTIONS
    const handleAddCategory = () => {
        setEditCategory(null);
        setShowCategoryForm(true);
    };

    const handleEditCategory = (category) => {
        setEditCategory(category);
        setShowCategoryForm(true);
    };

    // OPEN CATEGORY DELETE DIALOG
    const handleDeleteCategory = (category) => {
        setCategoryToDelete(category);
    };

    // CONFIRM CATEGORY DELETE
    const confirmDeleteCategory = async () => {
        if (!categoryToDelete || deletingCategory) return;

        const id = categoryToDelete.id;
        setDeletingCategory(id);

        try {
            const response = await api.delete(`/categories/${id}`);

            toast.success(
                response.data.message ||
                "Category deleted successfully!"
            );

            setCategoryToDelete(null);
            await fetchMenuData(false);
        } catch (error) {
            console.error("Category delete error:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to delete category."
            );
        } finally {
            setDeletingCategory(null);
        }
    };

    const handleCategorySuccess = async () => {
        setShowCategoryForm(false);
        setEditCategory(null);
        await fetchMenuData(false);
    };

    const handleCategoryClose = () => {
        setShowCategoryForm(false);
        setEditCategory(null);
    };

    // FOOD ITEM FUNCTIONS
    const handleAdd = () => {
        setEditItem(null);
        setShowForm(true);
    };

    const handleEdit = (item) => {
        setEditItem(item);
        setShowForm(true);
    };

    // OPEN FOOD ITEM DELETE DIALOG
    const handleDelete = (item) => {
        setItemToDelete(item);
    };

    // CONFIRM FOOD ITEM DELETE
    const confirmDeleteItem = async () => {
        if (!itemToDelete || deletingItem) return;

        const id = itemToDelete.id;
        setDeletingItem(id);

        try {
            const response = await api.delete(`/food-items/${id}`);

            toast.success(
                response.data.message ||
                "Food item deleted successfully!"
            );

            setItemToDelete(null);
            await fetchMenuData(false);
        } catch (error) {
            console.error("Food item delete error:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to delete food item."
            );
        } finally {
            setDeletingItem(null);
        }
    };

    const handleFormSuccess = async () => {
        setShowForm(false);
        setEditItem(null);
        await fetchMenuData(false);
    };

    const handleClose = () => {
        setShowForm(false);
        setEditItem(null);
    };

    // STATISTICS
    const totalCategories = categories.length;
    const totalFoodItems = foodItems.length;

    const availableItems = foodItems.filter(
        (item) => Boolean(item.is_available)
    ).length;

    // LOADING UI
    if (loading) {
        return (
            <PageLoader text="Loading your menu..." />
        );
    }

    // MAIN UI
    return (
        <div className="menu-management">
            {/* PAGE HEADER */}
            <div className="menu-header page-heading">
                <div>
                    <h1>Menu Management</h1>
                    <p>
                        Manage your restaurant food menu and categories.
                    </p>
                </div>

                <div className="menu-actions">
                    <button
                        className="secondary-button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "spin" : ""}
                        />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>

                    <button
                        className="primary-button"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        Add Food Item
                    </button>
                </div>
            </div>

            {/* MENU STATISTICS */}
            <div className="menu-stats">
                <div className="menu-stat-card">
                    <div className="menu-stat-icon purple">
                        <Utensils size={20} />
                    </div>
                    <div>
                        <h3>{totalCategories}</h3>
                        <p>Total Categories</p>
                    </div>
                </div>

                <div className="menu-stat-card">
                    <div className="menu-stat-icon blue">
                        <ChefHat size={20} />
                    </div>
                    <div>
                        <h3>{totalFoodItems}</h3>
                        <p>Total Food Items</p>
                    </div>
                </div>

                <div className="menu-stat-card">
                    <div className="menu-stat-icon green">
                        <CheckCircle size={20} />
                    </div>
                    <div>
                        <h3>{availableItems}</h3>
                        <p>Available Items</p>
                    </div>
                </div>
            </div>

            {/* FOOD CATEGORY SECTION */}
            <div className="menu-section">
                <div className="section-heading">
                    <div>
                        <h3>Food Categories</h3>
                        <p>
                            Manage your restaurant food categories.
                        </p>
                    </div>

                    <div className="category-actions">
                        <button
                            className="primary-button"
                            onClick={handleAddCategory}
                        >
                            <Plus size={18} />
                            Add Category
                        </button>
                    </div>
                </div>

                <div className="category-list">
                    {categories.length > 0 ? (
                        categories.map((category) => (
                            <div
                                className="category-card"
                                key={category.id}
                            >
                                <div className="category-image">
                                    {category.image_url || category.image ? (
                                        <img
                                            src={
                                                category.image_url ||
                                                imageUrl(category.image)
                                            }
                                            alt={category.name}
                                            loading="lazy"
                                            onError={(event) => {
                                                console.error(
                                                    "Category image failed to load:",
                                                    event.currentTarget.src,
                                                    category
                                                );
                                                event.currentTarget.style.display = "none";
                                            }}
                                        />
                                    ) : (
                                        <div className="category-no-image">
                                            <ImageIcon size={26} />
                                            <span>No Image</span>
                                        </div>
                                    )}
                                </div>

                                <div className="category-details">
                                    <h4>{category.name}</h4>

                                    <p>
                                        {category.description ||
                                            "No description available"}
                                    </p>

                                    <span
                                        className={
                                            Boolean(category.status)
                                                ? "category-active"
                                                : "category-inactive"
                                        }
                                    >
                                        {Boolean(category.status)
                                            ? "Active"
                                            : "Inactive"}
                                    </span>
                                </div>

                                <div className="category-actions">
                                    <button
                                        type="button"
                                        className="edit-button"
                                        onClick={() =>
                                            handleEditCategory(category)
                                        }
                                    >
                                        <Pencil size={15} />
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="delete-btn"
                                        disabled={
                                            deletingCategory === category.id
                                        }
                                        onClick={() =>
                                            handleDeleteCategory(category)
                                        }
                                    >
                                        <Trash2 size={15} />
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="menu-empty">
                            <Utensils size={30} />
                            <p>No categories found.</p>

                            <button
                                className="primary-button"
                                onClick={handleAddCategory}
                            >
                                <Plus size={16} />
                                Add First Category
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* FOOD ITEMS SECTION */}
            <div className="menu-section food-items-section">
                <div className="section-heading">
                    <div>
                        <h3>Food Items</h3>
                        <p>
                            Your restaurant dishes and availability.
                        </p>
                    </div>

                    <span className="section-count">
                        {foodItems.length} items
                    </span>
                </div>

                <div className="food-grid">
                    {foodItems.length > 0 ? (
                        foodItems.map((item) => (
                            <div
                                className="food-card"
                                key={item.id}
                            >
                                {item.image ? (
                                    <img
                                        src={imageUrl(item.image_url || item.image)}
                                        alt={item.name}
                                        loading="lazy"
                                        onError={(event) => {
                                            console.error(
                                                "Food item image failed to load:",
                                                event.currentTarget.src,
                                                item
                                            );
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />
                                ) : null}

                                <div className="food-info">
                                    <h4>{item.name}</h4>

                                    <p>
                                        {item.description ||
                                            "No description"}
                                    </p>

                                    <strong>
                                        ₹{Number(item.price).toFixed(2)}
                                    </strong>

                                    <span>
                                        {item.is_available
                                            ? "Available"
                                            : "Unavailable"}
                                    </span>

                                    <small>
                                        {item.category?.name ||
                                            "No Category"}
                                    </small>

                                    <div className="food-actions">
                                        <button
                                            type="button"
                                            className="edit-button"
                                            onClick={() => handleEdit(item)}
                                        >
                                            <Pencil size={15} />
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="delete-btn"
                                            disabled={
                                                deletingItem === item.id
                                            }
                                            onClick={() =>
                                                handleDelete(item)
                                            }
                                        >
                                            <Trash2 size={15} />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="menu-empty">
                            <ChefHat size={30} />
                            <p>No food items found.</p>

                            <button
                                className="primary-button"
                                onClick={handleAdd}
                            >
                                <Plus size={16} />
                                Add First Food Item
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* CATEGORY ADD / EDIT FORM */}
            {showCategoryForm && (
                <CategoryForm
                    editCategory={editCategory}
                    onCancel={handleCategoryClose}
                    onSuccess={handleCategorySuccess}
                />
            )}

            {/* FOOD ITEM ADD / EDIT FORM */}
            {showForm && (
                <FoodItemForm
                    editItem={editItem}
                    categories={categories}
                    onCancel={handleClose}
                    onSuccess={handleFormSuccess}
                />
            )}

            {/* CATEGORY DELETE CONFIRMATION */}
            <ConfirmDialog
                open={Boolean(categoryToDelete)}
                title="Delete Category?"
                message={`Are you sure you want to delete "${categoryToDelete?.name}"? This action cannot be undone.`}
                confirmLabel="Delete Category"
                cancelLabel="Cancel"
                danger
                busy={deletingCategory !== null}
                onConfirm={confirmDeleteCategory}
                onCancel={() => {
                    if (!deletingCategory) {
                        setCategoryToDelete(null);
                    }
                }}
            />

            {/* FOOD ITEM DELETE CONFIRMATION */}
            <ConfirmDialog
                open={Boolean(itemToDelete)}
                title="Delete Food Item?"
                message={`Are you sure you want to delete "${itemToDelete?.name}"? This action cannot be undone.`}
                confirmLabel="Delete Food Item"
                cancelLabel="Cancel"
                danger
                busy={deletingItem !== null}
                onConfirm={confirmDeleteItem}
                onCancel={() => {
                    if (!deletingItem) {
                        setItemToDelete(null);
                    }
                }}
            />
        </div>
    );
}

export default MenuManagement;
