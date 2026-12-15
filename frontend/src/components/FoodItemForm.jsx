
import { useEffect, useState } from "react";
import api from "../services/api";
import "./css/FoodItemForm.css";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const initialForm = {
    category_id: "",
    name: "",
    description: "",
    price: "",
    is_available: true,
    image: null,
};

function FoodItemForm({ onSuccess, onCancel, editItem }) {

    const [categories, setCategories] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [preview, setPreview] = useState("");
    const [loading, setLoading] = useState(false);
    const [categoryLoading, setCategoryLoading] = useState(true);

    // =====================================
    // 1. FETCH CATEGORIES
    // =====================================

    useEffect(() => {

        const fetchCategories = async () => {
            try {
                const response = await api.get("/categories");

                setCategories(response.data.data || []);

            } catch (error) {
                console.error(
                    "Category Error:",
                    error.response?.data || error
                );

                alert("Unable to load categories.");

            } finally {
                setCategoryLoading(false);
            }
        };

        fetchCategories();

    }, []);

    // =====================================
    // 2. SET EDIT DATA
    // =====================================

    useEffect(() => {

        if (editItem) {

            setForm({
                category_id: editItem.category_id || "",
                name: editItem.name || "",
                description: editItem.description || "",
                price: editItem.price || "",
                is_available:
                    editItem.is_available === true ||
                    editItem.is_available === 1 ||
                    editItem.is_available === "1",
                image: null,
            });

            const imageUrl = editItem.image_url
                ? editItem.image_url
                : editItem.image
                    ? `http://127.0.0.1:8000/storage/${editItem.image}`
                    : "";

            setPreview(imageUrl);

        } else {

            setForm({ ...initialForm });
            setPreview("");

        }

    }, [editItem]);

    // =====================================
    // 3. CLEANUP IMAGE PREVIEW
    // =====================================

    useEffect(() => {

        return () => {
            if (preview?.startsWith("blob:")) {
                URL.revokeObjectURL(preview);
            }
        };

    }, [preview]);

    // =====================================
    // 4. HANDLE INPUT CHANGE
    // =====================================

    const handleChange = (e) => {

        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));

    };

    // =====================================
    // 5. HANDLE IMAGE
    // =====================================

    const handleImage = (e) => {

        const file = e.target.files?.[0];

        if (!file) return;

        const allowedExtensions = [
            "jpg",
            "jpeg",
            "png",
            "webp",
        ];

        const extension = file.name
            .split(".")
            .pop()
            .toLowerCase();

        const allowedMimeTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        // Validate extension and MIME type
        if (
            !allowedExtensions.includes(extension) ||
            !allowedMimeTypes.includes(file.type)
        ) {

            alert("Only JPG, JPEG, PNG and WEBP images are allowed.");

            e.target.value = "";
            return;
        }

        // Maximum 5MB
        if (file.size > MAX_IMAGE_SIZE) {

            alert("Image size must not exceed 5MB.");

            e.target.value = "";
            return;
        }

        setForm((prev) => ({
            ...prev,
            image: file,
        }));

        setPreview(URL.createObjectURL(file));

    };

    // =====================================
    // 6. SUBMIT FORM
    // =====================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (loading) return;

        if (!form.category_id) {
            alert("Please select a category.");
            return;
        }

        if (!form.name.trim()) {
            alert("Please enter food name.");
            return;
        }

        if (Number(form.price) < 0 || form.price === "") {
            alert("Please enter a valid price.");
            return;
        }

        const data = new FormData();

        data.append("category_id", form.category_id);
        data.append("name", form.name.trim());
        data.append("description", form.description || "");
        data.append("price", form.price);

        data.append(
            "is_available",
            form.is_available ? "1" : "0"
        );

        // Append only a newly selected image
        if (form.image instanceof File) {
            data.append("image", form.image, form.image.name);
        }

        try {

            setLoading(true);

            let response;

            if (editItem) {

                // Laravel PUT method spoofing
                data.append("_method", "PUT");

                response = await api.post(
                    `/food-items/${editItem.id}`,
                    data,
                    {
                        headers: {
                            Accept: "application/json",
                        },
                    }
                );

            } else {

                response = await api.post(
                    "/food-items",
                    data,
                    {
                        headers: {
                            Accept: "application/json",
                        },
                    }
                );

            }

            console.log("Food Item Response:", response.data);

            alert(
                editItem
                    ? "Food item updated successfully!"
                    : "Food item added successfully!"
            );

            onSuccess?.();

        } catch (error) {

            console.error(
                "Food Item Error:",
                error.response?.data || error
            );

            const responseData = error.response?.data;

            if (responseData?.errors) {

                const messages = Object.values(responseData.errors)
                    .flat()
                    .join("\n");

                alert(messages);

            } else {

                alert(
                    responseData?.message ||
                    "Something went wrong while saving food item."
                );

            }

        } finally {

            setLoading(false);

        }

    };

    // =====================================
    // 7. FORM UI
    // =====================================

    return (

        <div
            className="form-overlay"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !loading) {
                    onCancel?.();
                }
            }}
        >

            <div className="food-form-container form-panel">

                {/* HEADER */}

                <div className="form-panel-heading">

                    <div>

                        <span className="eyebrow">
                            MENU MANAGEMENT
                        </span>

                        <h2>
                            {editItem ? "Edit Food Item" : "Add Food Item"}
                        </h2>

                        <p>
                            Add dish details, pricing and availability.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="form-close"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Close"
                    >
                        ×
                    </button>

                </div>

                {/* FORM */}

                <form
                    onSubmit={handleSubmit}
                    encType="multipart/form-data"
                >

                    {/* FOOD NAME */}

                    <label htmlFor="name">
                        Food Name
                    </label>

                    <input
                        id="name"
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Enter food name"
                        required
                    />

                    {/* CATEGORY */}

                    <label htmlFor="category_id">
                        Category
                    </label>

                    <select
                        id="category_id"
                        name="category_id"
                        value={form.category_id}
                        onChange={handleChange}
                        required
                        disabled={categoryLoading}
                    >

                        <option value="">
                            {categoryLoading
                                ? "Loading categories..."
                                : "Select Category"}
                        </option>

                        {categories.map((category) => (

                            <option
                                key={category.id}
                                value={category.id}
                            >
                                {category.name}
                            </option>

                        ))}

                    </select>

                    {/* DESCRIPTION */}

                    <label htmlFor="description">
                        Description
                    </label>

                    <textarea
                        id="description"
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        placeholder="Enter food description"
                        rows="3"
                    />

                    {/* PRICE */}

                    <label htmlFor="price">
                        Price (₹)
                    </label>

                    <input
                        id="price"
                        type="number"
                        name="price"
                        value={form.price}
                        onChange={handleChange}
                        placeholder="Enter price"
                        min="0"
                        step="0.01"
                        required
                    />

                    {/* IMAGE */}

                    <label htmlFor="image">
                        Food Image
                    </label>

                    <input
                        id="image"
                        type="file"
                        name="image"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleImage}
                    />

                    <small>
                        JPG, JPEG, PNG or WEBP. Maximum 5MB.
                    </small>

                    {/* IMAGE PREVIEW */}

                    {preview && (

                        <div className="image-preview">

                            <img
                                src={preview}
                                alt="Food preview"
                                width="150"
                            />

                        </div>

                    )}

                    {/* AVAILABILITY */}

                    <label className="availability-label">

                        <input
                            type="checkbox"
                            name="is_available"
                            checked={form.is_available}
                            onChange={handleChange}
                        />

                        Available

                    </label>

                    {/* SUBMIT */}

                    <button
                        type="submit"
                        disabled={loading || categoryLoading}
                    >

                        {loading
                            ? "Saving..."
                            : editItem
                                ? "Update Food Item"
                                : "Add Food Item"}

                    </button>

                    {/* CANCEL */}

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

export default FoodItemForm;
