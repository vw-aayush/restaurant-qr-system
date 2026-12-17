import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
    Users,
    UserPlus,
    Search,
    Pencil,
    Trash2,
    RefreshCw,
    X,
    CheckCircle,
    XCircle,
} from "lucide-react";

import "./css/StaffManagement.css";
import api from "../services/api";
import PageLoader from "../components/PageLoader";

function StaffManagement() {
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingStaff, setEditingStaff] = useState(null);
    const [credentials, setCredentials] = useState(null);

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        password_confirmation: "",
        phone: "",
        role: "staff",
        is_active: true,
    });

    // Fetch Staff
    const fetchStaff = useCallback(async (showRefresh = false) => {
        try {
            if (showRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const response = await api.get("/admin/staff");

            let data = response?.data;

            while (
                data &&
                !Array.isArray(data) &&
                data.data !== undefined
            ) {
                data = data.data;
            }

            setStaff(Array.isArray(data) ? data : []);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to load staff"
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchStaff();
    }, [fetchStaff]);

    // Reset Form
    const resetForm = () => {
        setForm({
            name: "",
            email: "",
            password: "",
            password_confirmation: "",
            phone: "",
            role: "staff",
            is_active: true,
        });

        setEditingStaff(null);
        setShowForm(false);
    };

    // Edit Staff
    const handleEdit = (member) => {
        setEditingStaff(member);

        setForm({
            name: member.name || "",
            email: member.user?.email || member.email || "",
            password: "",
            password_confirmation: "",
            phone: member.phone || "",
            role: member.role || "staff",
            is_active: Boolean(member.is_active),
        });

        setShowForm(true);
    };

    // Add / Update Staff
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim()) {
            toast.error("Please enter staff name");
            return;
        }

        if (!form.email.trim()) {
            toast.error("Please enter staff email.");
            return;
        }

        // New staff password validation
        if (!editingStaff || !editingStaff.user_id) {
            if (form.password.length < 8) {
                toast.error("Password must be at least 8 characters.");
                return;
            }

            if (form.password !== form.password_confirmation) {
                toast.error("Password confirmation does not match.");
                return;
            }
        } else if (form.password && form.password.length < 8) {
            toast.error("New password must be at least 8 characters.");
            return;
        } else if (
            form.password &&
            form.password !== form.password_confirmation
        ) {
            toast.error("Password confirmation does not match.");
            return;
        }

        if (form.phone && form.phone.length !== 10) {
            toast.error("Enter a valid 10-digit mobile number.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                ...form,
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password || undefined,
                password_confirmation:
                    form.password_confirmation || undefined,
                phone: form.phone.trim() || null,
            };

            const typedPassword = form.password;
            const savedName = form.name.trim();
            const savedEmail = form.email.trim();

            if (editingStaff) {
                await api.put(
                    `/admin/staff/${editingStaff.id}`,
                    payload
                );

                toast.success("Staff updated successfully");
            } else {
                await api.post("/admin/staff", payload);

                toast.success("Staff added successfully");
            }

            resetForm();

            if (typedPassword) {
                setCredentials({
                    name: savedName,
                    email: savedEmail,
                    password: typedPassword,
                });
            }

            await fetchStaff();

        } catch (error) {
            const errors = error.response?.data?.errors;

            if (errors) {
                Object.values(errors).forEach((messages) => {
                    messages.forEach((message) => {
                        toast.error(message);
                    });
                });
            } else {
                toast.error(
                    error.response?.data?.message ||
                    "Something went wrong"
                );
            }
        } finally {
            setSaving(false);
        }
    };

    // Delete Staff
    const handleDelete = async (member) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${member.name}?`
        );

        if (!confirmed) return;

        try {
            await api.delete(`/admin/staff/${member.id}`);

            toast.success("Staff deleted successfully");

            await fetchStaff();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to delete staff"
            );
        }
    };

    // Refresh
    const handleRefresh = () => {
        if (!refreshing && !loading) {
            fetchStaff(true);
        }
    };

    // Search
    const filteredStaff = staff.filter((member) => {
        const query = search.toLowerCase().trim();

        const email = (
            member.user?.email ||
            member.email ||
            ""
        ).toLowerCase();

        return (
            member.name?.toLowerCase().includes(query) ||
            email.includes(query) ||
            member.phone?.toLowerCase().includes(query) ||
            member.role?.toLowerCase().includes(query)
        );
    });

    // Statistics
    const totalStaff = staff.length;

    const activeStaff = staff.filter(
        (member) => member.is_active
    ).length;

    const inactiveStaff = totalStaff - activeStaff;

    if (loading && staff.length === 0) {
        return <PageLoader text="Loading staff..." />;
    }

    return (
        <div className="staff-page staff-page-unified">

            {/* PAGE HEADER */}
            <div className="page-heading">
                <div>
                    <h1>Staff Management</h1>
                    <p>
                        Manage your restaurant team and staff members.
                    </p>
                </div>

                <div className="page-heading-actions">

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={handleRefresh}
                        disabled={refreshing || loading}
                    >
                        <RefreshCw
                            size={16}
                            className={
                                refreshing ? "refresh-spin" : ""
                            }
                        />

                        {refreshing
                            ? "Refreshing..."
                            : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => {
                            resetForm();
                            setShowForm(true);
                        }}
                    >
                        <UserPlus size={18} />
                        Add Staff
                    </button>

                </div>
            </div>

            {/* STAFF STATISTICS */}
            <div className="staff-stats-grid">

                <div className="staff-stat-card">
                    <div className="staff-stat-icon purple">
                        <Users size={22} />
                    </div>

                    <div>
                        <span>Total Staff</span>
                        <h3>{totalStaff}</h3>
                    </div>
                </div>

                <div className="staff-stat-card">
                    <div className="staff-stat-icon green">
                        <CheckCircle size={22} />
                    </div>

                    <div>
                        <span>Active Staff</span>
                        <h3>{activeStaff}</h3>
                    </div>
                </div>

                <div className="staff-stat-card">
                    <div className="staff-stat-icon red">
                        <XCircle size={22} />
                    </div>

                    <div>
                        <span>Inactive Staff</span>
                        <h3>{inactiveStaff}</h3>
                    </div>
                </div>

            </div>

            {/* STAFF LIST */}
            <div className="staff-list-card">

                <div className="staff-list-header">
                    <div>
                        <h3>Staff Members</h3>
                        <p>
                            View and manage all restaurant staff.
                        </p>
                    </div>

                    <div className="staff-search">
                        <Search size={17} />

                        <input
                            type="text"
                            placeholder="Search staff, email, phone..."
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                        />
                    </div>
                </div>

                <div className="staff-table-wrapper">
                    <table className="staff-table">

                        <thead>
                            <tr>
                                <th>STAFF MEMBER</th>
                                <th>EMAIL</th>
                                {/* <th>PASSWORD</th> */}
                                <th>PHONE</th>
                                <th>ROLE</th>
                                <th>ORDERS</th>
                                <th>STATUS</th>
                                <th>ACTIONS</th>
                            </tr>
                        </thead>

                        <tbody>

                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="staff-empty"
                                    >
                                        Loading staff...
                                    </td>
                                </tr>
                            ) : filteredStaff.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="staff-empty"
                                    >
                                        No staff members found.
                                    </td>
                                </tr>
                            ) : (
                                filteredStaff.map((member) => (

                                    <tr key={member.id}>

                                        {/* STAFF MEMBER */}
                                        <td>
                                            <div className="staff-member-info">

                                                <div
                                                    className={`staff-avatar c${member.id % 5}`}
                                                >
                                                    {member.name
                                                        ?.charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <div>
                                                    <strong>
                                                        {member.name}
                                                    </strong>

                                                    <span>
                                                        Staff #{member.id}
                                                    </span>
                                                </div>

                                            </div>
                                        </td>

                                        {/* EMAIL */}
                                        <td>
                                            <div className="staff-email">
                                                {member.user?.email ||
                                                    member.email ||
                                                    "—"}
                                            </div>
                                        </td>

                                        {/* PASSWORD */}
                                        {/* <td>
                                            {member.user_id || member.user?.id ? (
                                                <span
                                                    className="staff-password-status"
                                                    title="Password is stored encrypted. Edit staff to set a new one."
                                                >
                                                    Encrypted
                                                </span>
                                            ) : (
                                                <span>Not Set</span>
                                            )}
                                        </td> */}

                                        {/* PHONE */}
                                        <td>
                                            <div className="staff-phone">
                                                {member.phone || "—"}
                                            </div>
                                        </td>

                                        {/* ROLE */}
                                        <td>
                                            <span
                                                className={`staff-role ${member.role}`}
                                            >
                                                {member.role === "kitchen_staff"
                                                    ? "Kitchen"
                                                    : "Staff"}
                                            </span>
                                        </td>

                                        {/* ORDERS */}
                                        <td>
                                            <span className="staff-orders">
                                                {member.orders_count ?? 0}
                                            </span>
                                        </td>

                                        {/* STATUS */}
                                        <td>
                                            <span
                                                className={`staff-status ${
                                                    member.is_active
                                                        ? "active"
                                                        : "inactive"
                                                }`}
                                            >
                                                <i />

                                                {member.is_active
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        {/* ACTIONS */}
                                        <td>
                                            <div className="staff-actions">

                                                <button
                                                    type="button"
                                                    title="Edit Staff"
                                                    onClick={() =>
                                                        handleEdit(member)
                                                    }
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Delete Staff"
                                                    className="delete"
                                                    onClick={() =>
                                                        handleDelete(member)
                                                    }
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

            {/* LOGIN DETAILS (shown once after save) */}
            {credentials && (
                <div
                    className="staff-modal-overlay"
                    onClick={() => setCredentials(null)}
                >
                    <div
                        className="staff-modal staff-cred-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="staff-modal-header">
                            <div>
                                <h3>Staff Login Details</h3>
                                <p>
                                    Save these now. The password cannot be
                                    shown again after you close this.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setCredentials(null)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="staff-cred-row">
                            <span>Name</span>
                            <strong>{credentials.name}</strong>
                        </div>

                        <div className="staff-cred-row">
                            <span>Email</span>
                            <strong>{credentials.email}</strong>
                        </div>

                        <div className="staff-cred-row">
                            <span>Password</span>
                            <strong className="staff-cred-pass">
                                {credentials.password}
                            </strong>
                        </div>

                        <div className="staff-modal-actions">
                            <button
                                type="button"
                                className="staff-cancel-btn"
                                onClick={() => setCredentials(null)}
                            >
                                Close
                            </button>

                            <button
                                type="button"
                                className="staff-save-btn"
                                onClick={() => {
                                    const text = `Email: ${credentials.email}\nPassword: ${credentials.password}`;
                                    navigator.clipboard
                                        ?.writeText(text)
                                        .then(() => toast.success("Copied"))
                                        .catch(() => toast.error("Copy failed"));
                                }}
                            >
                                Copy Details
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ADD / EDIT STAFF MODAL */}
            {showForm && (
                <div
                    className="staff-modal-overlay"
                    onClick={resetForm}
                >

                    <div
                        className="staff-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="staff-modal-header">
                            <div>
                                <h3>
                                    {editingStaff
                                        ? "Edit Staff"
                                        : "Add New Staff"}
                                </h3>

                                <p>
                                    Enter staff member details below.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={resetForm}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>

                            {/* STAFF NAME */}
                            <div className="staff-form-group">
                                <label>Staff Name *</label>

                                <input
                                    type="text"
                                    placeholder="Enter staff name"
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            name: e.target.value,
                                        })
                                    }
                                    required
                                />
                            </div>

                            {/* EMAIL */}
                            <div className="staff-form-group">
                                <label>Email *</label>

                                <input
                                    type="email"
                                    placeholder="Enter staff email"
                                    value={form.email}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            email: e.target.value,
                                        })
                                    }
                                    required
                                />
                            </div>

                            {/* LOGIN PASSWORD */}
                            <div className="staff-form-group">
                                <label>
                                    {editingStaff?.user_id
                                        ? "New Password (optional)"
                                        : "Password *"}
                                </label>

                                <input
                                    type="password"
                                    placeholder={
                                        editingStaff?.user_id
                                            ? "Leave blank to keep current password"
                                            : "Minimum 8 characters"
                                    }
                                    value={form.password}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            password: e.target.value,
                                        })
                                    }
                                    required={!editingStaff?.user_id}
                                />
                            </div>

                            {/* PASSWORD CONFIRMATION */}
                            {(form.password || !editingStaff?.user_id) && (
                                <div className="staff-form-group">
                                    <label>
                                        Password Confirmation *
                                    </label>

                                    <input
                                        type="password"
                                        placeholder="Confirm password"
                                        value={form.password_confirmation}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                password_confirmation:
                                                    e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                            )}

                            {/* PHONE */}
                            <div className="staff-form-group">
                                <label>Mobile Number</label>

                                <input
                                    type="tel"
                                    placeholder="10 digit mobile number"
                                    inputMode="numeric"
                                    maxLength="10"
                                    value={form.phone}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            phone: e.target.value
                                                .replace(/\D/g, "")
                                                .slice(0, 10),
                                        })
                                    }
                                />
                            </div>

                            {/* ROLE */}
                            <div className="staff-form-group">
                                <label>Role</label>

                                <select
                                    value={form.role}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            role: e.target.value,
                                        })
                                    }
                                >
                                    <option value="staff">
                                        Staff
                                    </option>

                                    <option value="kitchen_staff">
                                        Kitchen
                                    </option>
                                </select>
                            </div>

                            {/* STATUS */}
                            <div className="staff-form-group">
                                <label>Staff Status</label>

                                <select
                                    value={form.is_active ? "1" : "0"}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            is_active:
                                                e.target.value === "1",
                                        })
                                    }
                                >
                                    <option value="1">Active</option>
                                    <option value="0">Inactive</option>
                                </select>
                            </div>

                            {/* FORM ACTIONS */}
                            <div className="staff-modal-actions">

                                <button
                                    type="button"
                                    className="staff-cancel-btn"
                                    onClick={resetForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="staff-save-btn"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingStaff
                                            ? "Update Staff"
                                            : "Save Staff"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

        </div>
    );
}

export default StaffManagement;