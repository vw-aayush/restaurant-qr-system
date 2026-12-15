
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import api, { errorMessage, imageUrl } from "../services/api";

function CategoryForm({ editCategory, onCancel, onSuccess }) {
    const [form, setForm] = useState({
        name: "",
        description: "",
        status: true,
    });

    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    // Load existing category data
    useEffect(() => {
        if (editCategory) {
            setForm({
                name: editCategory.name || "",
                description: editCategory.description || "",
                status: Boolean(editCategory.status),
            });

            setImage(null);
            setImagePreview(
                editCategory.image_url ||
                imageUrl(editCategory.image) ||
                null
            );
        } else {
            setForm({
                name: "",
                description: "",
                status: true,
            });

            setImage(null);
            setImagePreview(null);
        }

        setErrors({});
    }, [editCategory]);

    // Select image and preview
    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast.error("Please select a valid image.");
            e.target.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            toast.error("Image size must be less than 2MB.");
            e.target.value = "";
            return;
        }

        setImage(file);
        setImagePreview(URL.createObjectURL(file));
    };

    // Handle form fields
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Submit category
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        setLoading(true);
        setErrors({});

        try {
            const formData = new FormData();

            formData.append("name", form.name.trim());
            formData.append("description", form.description);
            formData.append("status", form.status ? "1" : "0");

            if (image) {
                formData.append("image", image);
            }

            if (editCategory) {
                // Laravel multipart PUT method spoofing
                formData.append("_method", "PUT");

                await api.post(
                    `/categories/${editCategory.id}`,
                    formData,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    }
                );
            } else {
                await api.post("/categories", formData, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                });
            }

            toast.success(
                editCategory
                    ? "Category updated successfully!"
                    : "Category created successfully!"
            );

            onSuccess();

        } catch (error) {
            console.error(error.response?.data || error);

            if (error.response?.status === 422) {
                setErrors(error.response.data.errors || {});
                toast.error("Please check the validation errors.");
            } else {
                toast.error(errorMessage(error));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="form-overlay"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !loading) {
                    onCancel();
                }
            }}
        >
            <div className="category-form-container form-panel">

                <div className="form-panel-heading">
                    <div>
                        <span className="eyebrow">
                            MENU MANAGEMENT
                        </span>

                        <h2>
                            {editCategory ? "Edit Category" : "Add Category"}
                        </h2>

                        <p>
                            Organize your restaurant menu into clear categories.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="form-close"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Close"
                    >
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit}>

                    {/* Category Name */}
                    <label>Category Name</label>

                    <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Enter category name"
                        required
                    />

                    {errors.name && (
                        <small className="error-text">
                            {errors.name[0]}
                        </small>
                    )}

                    {/* Description */}
                    <label>Description</label>

                    <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        placeholder="Enter category description"
                        rows="3"
                    />

                    {errors.description && (
                        <small className="error-text">
                            {errors.description[0]}
                        </small>
                    )}

                    {/* Image Upload */}
                    <label>Category Image</label>

                    <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp"
                        onChange={handleImageChange}
                    />

                    <small>
                        JPG, PNG, WEBP. Maximum size: 2MB.
                    </small>

                    {errors.image && (
                        <small className="error-text">
                            {errors.image[0]}
                        </small>
                    )}

                    {/* Image Preview */}
                    {imagePreview && (
                        <div className="category-image-preview">
                            <p>Image Preview</p>

                            <img
                                src={imagePreview}
                                alt="Category preview"
                                className="category-form-preview"
                            />
                        </div>
                    )}

                    {/* Status */}
                    <label>
                        <input
                            type="checkbox"
                            checked={form.status}
                            onChange={(e) =>
                                setForm((prev) => ({
                                    ...prev,
                                    status: e.target.checked,
                                }))
                            }
                        />

                        Active
                    </label>

                    {errors.status && (
                        <small className="error-text">
                            {errors.status[0]}
                        </small>
                    )}

                    {/* Buttons */}
                    <button type="submit" disabled={loading}>
                        {loading
                            ? "Saving..."
                            : editCategory
                                ? "Update Category"
                                : "Add Category"}
                    </button>

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </button>

                </form>
            </div>
        </div>
    );
}

export default CategoryForm;
