
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";

import {
    Store,
    SlidersHorizontal,
    ShieldCheck,
    Save,
    Upload,
    RefreshCw,
} from "lucide-react";

import "./css/Settings.css";

const getAuthUser = () => {
    try {
        return JSON.parse(localStorage.getItem("auth_user") || "null") || {};
    } catch {
        return {};
    }
};

const sections = [
    { id: "profile", label: "Restaurant Profile", icon: Store },
    { id: "general", label: "General Settings", icon: SlidersHorizontal },
    { id: "account", label: "Account & Security", icon: ShieldCheck },
];

function Settings() {
    const location = useLocation();

    const [activeTab, setActiveTab] = useState(
        location.state?.activeTab || "profile"
    );

    const [authUser, setAuthUser] = useState(getAuthUser);

    // Update tab when Navbar navigates to Settings with a selected tab.
    useEffect(() => {
        if (location.state?.activeTab) {
            setActiveTab(location.state.activeTab);
        }
    }, [location.state]);

    // Refresh logged-in user details when Settings opens.
    useEffect(() => {
        setAuthUser(getAuthUser());
    }, []);

    const [refreshing, setRefreshing] = useState(false);

    // Refresh settings / logged-in user details
    const handleRefresh = () => {
        if (refreshing) return;

        setRefreshing(true);
        setAuthUser(getAuthUser());

        setTimeout(() => {
            setRefreshing(false);
            toast.success("Settings refreshed successfully!");
        }, 500);
    };

    const handleSave = (event) => {
        event.preventDefault();

        toast("Settings save API is not connected yet.", {
            icon: "ℹ️",
        });
    };

    return (
        <div className="settings-page">
            {/* PAGE HEADING */}
            <div className="settings-heading settings-heading-with-actions">
                <div>
                    <h2>Workspace Settings</h2>
                    <p>
                        Manage your restaurant preferences and account settings.
                    </p>
                </div>

                <div className="page-heading-actions">
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "refresh-spin" : ""}
                        />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </div>
            </div>

            <div className="settings-layout">
                {/* SETTINGS SIDEBAR */}
                <aside className="settings-sidebar">
                    <span className="settings-sidebar-label">
                        SETTINGS MENU
                    </span>

                    {sections.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            className={`settings-tab ${
                                activeTab === id ? "active" : ""
                            }`}
                            onClick={() => setActiveTab(id)}
                        >
                            <Icon size={19} />
                            <span>{label}</span>
                        </button>
                    ))}
                </aside>

                {/* SETTINGS CONTENT */}
                <section className="settings-panel">
                    {/* RESTAURANT PROFILE */}
                    {activeTab === "profile" && (
                        <form onSubmit={handleSave}>
                            <div className="settings-panel-heading">
                                <div>
                                    <h3>Restaurant Profile</h3>
                                    <p>
                                        Update your restaurant's basic information.
                                    </p>
                                </div>

                                <Store size={23} />
                            </div>

                            <div className="settings-logo-upload">
                                <div className="settings-logo-placeholder">
                                    <Store size={28} />
                                </div>

                                <div>
                                    <strong>Restaurant Logo</strong>
                                    <p>
                                        Upload your restaurant brand logo.
                                    </p>

                                    <button
                                        type="button"
                                        className="upload-button"
                                        onClick={() =>
                                            toast("Logo upload is not connected yet.", {
                                                icon: "ℹ️",
                                            })
                                        }
                                    >
                                        <Upload size={15} />
                                        Upload Logo
                                    </button>
                                </div>
                            </div>

                            <div className="settings-form-grid">
                                <div className="settings-field">
                                    <label>Restaurant Name</label>
                                    <input
                                        type="text"
                                        placeholder="Enter restaurant name"
                                    />
                                </div>

                                <div className="settings-field">
                                    <label>Contact Number</label>
                                    <input
                                        type="tel"
                                        placeholder="Enter contact number"
                                    />
                                </div>

                                <div className="settings-field">
                                    <label>Email Address</label>
                                    <input
                                        type="email"
                                        placeholder="restaurant@example.com"
                                    />
                                </div>

                                <div className="settings-field">
                                    <label>Website</label>
                                    <input
                                        type="url"
                                        placeholder="https://example.com"
                                    />
                                </div>

                                <div className="settings-field full-width">
                                    <label>Restaurant Address</label>
                                    <textarea
                                        rows="3"
                                        placeholder="Enter complete restaurant address"
                                    />
                                </div>

                                <div className="settings-field">
                                    <label>City</label>
                                    <input
                                        type="text"
                                        placeholder="Enter city"
                                    />
                                </div>

                                <div className="settings-field">
                                    <label>Postal Code</label>
                                    <input
                                        type="text"
                                        placeholder="Enter postal code"
                                    />
                                </div>
                            </div>

                            <div className="settings-actions">
                                <button type="submit" className="settings-save">
                                    <Save size={17} />
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    )}

                    {/* GENERAL SETTINGS */}
                    {activeTab === "general" && (
                        <form onSubmit={handleSave}>
                            <div className="settings-panel-heading">
                                <div>
                                    <h3>General Settings</h3>
                                    <p>
                                        Configure your workspace preferences.
                                    </p>
                                </div>

                                <SlidersHorizontal size={23} />
                            </div>

                            <div className="settings-form-grid">
                                <div className="settings-field">
                                    <label>Currency</label>
                                    <select defaultValue="INR">
                                        <option value="INR">
                                            INR (₹) - Indian Rupee
                                        </option>
                                        <option value="USD">
                                            USD ($) - US Dollar
                                        </option>
                                        <option value="EUR">
                                            EUR (€) - Euro
                                        </option>
                                    </select>
                                </div>

                                <div className="settings-field">
                                    <label>Timezone</label>
                                    <select defaultValue="Asia/Kolkata">
                                        <option value="Asia/Kolkata">
                                            India Standard Time
                                        </option>
                                        <option value="UTC">UTC</option>
                                    </select>
                                </div>

                                <div className="settings-field">
                                    <label>Language</label>
                                    <select defaultValue="en">
                                        <option value="en">English</option>
                                        <option value="hi">Hindi</option>
                                        <option value="gu">Gujarati</option>
                                    </select>
                                </div>

                                <div className="settings-field">
                                    <label>Date Format</label>
                                    <select defaultValue="DD/MM/YYYY">
                                        <option value="DD/MM/YYYY">
                                            DD/MM/YYYY
                                        </option>
                                        <option value="MM/DD/YYYY">
                                            MM/DD/YYYY
                                        </option>
                                        <option value="YYYY-MM-DD">
                                            YYYY-MM-DD
                                        </option>
                                    </select>
                                </div>
                            </div>

                            <div className="settings-actions">
                                <button type="submit" className="settings-save">
                                    <Save size={17} />
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    )}

                    {/* ACCOUNT & SECURITY */}
                    {activeTab === "account" && (
                        <form onSubmit={handleSave}>
                            <div className="settings-panel-heading">
                                <div>
                                    <h3>Account & Security</h3>
                                    <p>
                                        Manage your administrator account security.
                                    </p>
                                </div>

                                <ShieldCheck size={23} />
                            </div>

                            <div className="settings-form-grid">
                                <div className="settings-field full-width">
                                    <label>Administrator Name</label>
                                    <input
                                        type="text"
                                        value={authUser?.name || ""}
                                        readOnly
                                        placeholder="Administrator name"
                                    />
                                </div>

                                <div className="settings-field full-width">
                                    <label>Email Address</label>
                                    <input
                                        type="email"
                                        value={authUser?.email || ""}
                                        readOnly
                                        placeholder="Administrator email"
                                    />
                                </div>

                                <div className="settings-field full-width">
                                    <label>Current Password</label>
                                    <input
                                        type="password"
                                        placeholder="Enter current password"
                                        autoComplete="current-password"
                                    />
                                </div>

                                <div className="settings-field">
                                    <label>New Password</label>
                                    <input
                                        type="password"
                                        placeholder="Enter new password"
                                        autoComplete="new-password"
                                    />
                                </div>

                                <div className="settings-field">
                                    <label>Confirm New Password</label>
                                    <input
                                        type="password"
                                        placeholder="Confirm new password"
                                        autoComplete="new-password"
                                    />
                                </div>
                            </div>

                            <div className="settings-actions">
                                <button type="submit" className="settings-save">
                                    <Save size={17} />
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Settings;
