
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Bell,
    Search,
    UserCircle,
    ChevronDown,
    UserRound,
    LogOut,
    ClipboardList,
    CreditCard,
    ChefHat,
    Users,
    X,
    CheckCheck,
    Clock,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../services/api";
import "./css/Navbar.css";

const REFRESH_INTERVAL = 5000;

const navigationItems = [
    { title: "Dashboard", path: "/", keywords: "home overview" },
    { title: "Table Management", path: "/tables", keywords: "tables qr codes" },
    { title: "Menu Management", path: "/menu-management", keywords: "food menu categories" },
    { title: "Orders", path: "/admin/orders", keywords: "customer pending orders" },
    { title: "Payments", path: "/payments", keywords: "transactions billing" },
    { title: "Analytics", path: "/analytics", keywords: "reports statistics" },
    { title: "Staff Management", path: "/staff", keywords: "employees team" },
    { title: "Settings", path: "/settings", keywords: "preferences account profile" },
];

const roleLabels = {
    admin: "Restaurant Owner",
    kitchen_staff: "Kitchen Staff",
    staff: "Staff Member",
};

const notificationCategories = [
    "All",
    "Orders",
    "Kitchen",
    "Payments",
    "Staff",
];

const notificationRoutes = {
    Orders: "/admin/orders",
    Kitchen: "/admin/orders",
    Payments: "/payments",
    Staff: "/staff-orders",
};

function getAuthUser() {
    try {
        return JSON.parse(localStorage.getItem("auth_user") || "null");
    } catch {
        return null;
    }
}

function extractRows(response) {
    let value = response?.data ?? response;

    for (let i = 0; i < 8; i++) {
        if (Array.isArray(value)) return value;

        if (!value || typeof value !== "object") return [];

        if (Array.isArray(value.data)) return value.data;
        if (Array.isArray(value.orders)) return value.orders;
        if (Array.isArray(value.payments)) return value.payments;
        if (Array.isArray(value.results)) return value.results;

        value =
            value.data ??
            value.orders ??
            value.payments ??
            value.results;
    }

    return [];
}

function getRecordId(record) {
    return record?.id ?? record?.order_id ?? record?.payment_id;
}

function getStatus(record) {
    return String(
        record?.status ??
        record?.order_status ??
        record?.payment_status ??
        "unknown"
    ).toLowerCase();
}

function formatStatus(status) {
    return String(status || "unknown")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getOrderNumber(record) {
    return (
        record?.order_number ||
        record?.order_no ||
        record?.id ||
        record?.order_id ||
        "N/A"
    );
}

function getNotificationIcon(category) {
    switch (category) {
        case "Payments":
            return <CreditCard size={18} />;

        case "Kitchen":
            return <ChefHat size={18} />;

        case "Staff":
            return <Users size={18} />;

        default:
            return <ClipboardList size={18} />;
    }
}

function getTimeLabel(date) {
    if (!date) return "Just now";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Just now";
    }

    const seconds = Math.max(
        0,
        Math.floor((Date.now() - parsedDate.getTime()) / 1000)
    );

    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;

    return parsedDate.toLocaleDateString();
}

function Navbar({
    title = "Dashboard",
    subtitle = "Your restaurant overview at a glance.",
}) {
    const navigate = useNavigate();

    const [authUser, setAuthUser] = useState(getAuthUser);

    const [search, setSearch] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);

    const [notificationOpen, setNotificationOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const [notifications, setNotifications] = useState([]);
    const [activeCategory, setActiveCategory] = useState("All");

    const searchRef = useRef(null);
    const searchContainerRef = useRef(null);
    const notificationRef = useRef(null);
    const profileRef = useRef(null);

    // Previous API data for detecting changes.
    const previousData = useRef({
        orders: null,
        payments: null,
        staffOrders: null,
    });

    const results = navigationItems.filter((item) => {
        const value = `${item.title} ${item.keywords}`.toLowerCase();

        return value.includes(search.trim().toLowerCase());
    });

    const unreadCount = notifications.filter(
        (item) => !item.read
    ).length;

    const filteredNotifications =
        activeCategory === "All"
            ? notifications
            : notifications.filter(
                  (item) => item.category === activeCategory
              );

    // Load logged-in user.
    useEffect(() => {
        setAuthUser(getAuthUser());
    }, []);

    // Ctrl + K / Cmd + K shortcut.
    useEffect(() => {
        const handleShortcut = (event) => {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k"
            ) {
                event.preventDefault();
                searchRef.current?.focus();
                setSearchOpen(true);
            }

            if (event.key === "Escape") {
                setSearchOpen(false);
                setNotificationOpen(false);
                setProfileOpen(false);
            }
        };

        window.addEventListener("keydown", handleShortcut);

        return () => {
            window.removeEventListener("keydown", handleShortcut);
        };
    }, []);

    // Close dropdowns on outside click.
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(event.target)
            ) {
                setSearchOpen(false);
            }

            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setNotificationOpen(false);
            }

            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setProfileOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    // ==========================================
    // AUTOMATIC NOTIFICATION SYSTEM
    // ==========================================

    useEffect(() => {
        if (authUser?.role !== "admin") return;

        let active = true;
        let checking = false;

        const addNotifications = (items) => {
            if (!active || items.length === 0) return;

            setNotifications((previous) => {
                const existingIds = new Set(
                    previous.map((item) => item.id)
                );

                const newItems = items
                    .filter((item) => !existingIds.has(item.id))
                    .map((item) => ({
                        ...item,
                        read: false,
                        createdAt: new Date().toISOString(),
                    }));

                if (newItems.length === 0) return previous;

                return [...newItems, ...previous].slice(0, 60);
            });
        };

        const checkNotifications = async () => {
            if (!active || checking) return;

            checking = true;

            try {
                const [
                    ordersResult,
                    paymentsResult,
                    staffResult,
                ] = await Promise.allSettled([
                    api.get("/admin/orders"),
                    api.get("/admin/payments/history"),
                    api.get("/staff/orders"),
                ]);

                if (!active) return;

                const newNotifications = [];

                // --------------------------------
                // 1. ORDERS AND KITCHEN
                // --------------------------------

                if (ordersResult.status === "fulfilled") {
                    const orders = extractRows(ordersResult.value);
                    const current = {};

                    orders.forEach((order) => {
                        const id = getRecordId(order);

                        if (id != null) {
                            current[id] = order;
                        }
                    });

                    const previous = previousData.current.orders;

                    if (previous !== null) {
                        Object.values(current).forEach((order) => {
                            const id = getRecordId(order);
                            const oldOrder = previous[id];

                            // New order.
                            if (!oldOrder) {
                                newNotifications.push({
                                    id: `new-order-${id}`,
                                    category: "Orders",
                                    title: "New Order Received",
                                    message: `New order #${getOrderNumber(order)} has been received.`,
                                    route: "/admin/orders",
                                });

                                return;
                            }

                            // Order status changed.
                            const oldStatus = getStatus(oldOrder);
                            const newStatus = getStatus(order);

                            if (oldStatus !== newStatus) {
                                const kitchenStatuses = [
                                    "preparing",
                                    "ready",
                                    "cooking",
                                ];

                                const category =
                                    kitchenStatuses.includes(newStatus)
                                        ? "Kitchen"
                                        : "Orders";

                                newNotifications.push({
                                    id: `order-status-${id}-${newStatus}`,
                                    category,
                                    title:
                                        category === "Kitchen"
                                            ? "Kitchen Order Updated"
                                            : "Order Status Changed",
                                    message: `Order #${getOrderNumber(order)} changed from ${formatStatus(oldStatus)} to ${formatStatus(newStatus)}.`,
                                    route: "/admin/orders",
                                });
                            }
                        });
                    }

                    previousData.current.orders = current;
                } else {
                    console.error(
                        "Orders API:",
                        ordersResult.reason
                    );
                }

                // --------------------------------
                // 2. PAYMENTS
                // --------------------------------

                if (paymentsResult.status === "fulfilled") {
                    const payments = extractRows(paymentsResult.value);
                    const current = {};

                    payments.forEach((payment) => {
                        const id = getRecordId(payment);

                        if (id != null) {
                            current[id] = payment;
                        }
                    });

                    const previous = previousData.current.payments;

                    if (previous !== null) {
                        Object.values(current).forEach((payment) => {
                            const id = getRecordId(payment);
                            const oldPayment = previous[id];

                            if (!oldPayment) {
                                newNotifications.push({
                                    id: `new-payment-${id}`,
                                    category: "Payments",
                                    title: "Payment Received",
                                    message: `Payment received. Receipt: ${payment.receipt_number || "N/A"}.`,
                                    route: "/payments",
                                });
                            }
                        });
                    }

                    previousData.current.payments = current;
                } else {
                    console.error(
                        "Payments API:",
                        paymentsResult.reason
                    );
                }

                // --------------------------------
                // 3. STAFF PICKUP AND DELIVERY
                // --------------------------------

                if (staffResult.status === "fulfilled") {
                    const staffOrders = extractRows(staffResult.value);
                    const current = {};

                    staffOrders.forEach((order) => {
                        const id = getRecordId(order);

                        if (id != null) {
                            current[id] = order;
                        }
                    });

                    const previous = previousData.current.staffOrders;

                    if (previous !== null) {
                        Object.values(current).forEach((order) => {
                            const id = getRecordId(order);
                            const oldOrder = previous[id];

                            if (!oldOrder) return;

                            // Staff pickup.
                            if (
                                !oldOrder.picked_up_by &&
                                order.picked_up_by
                            ) {
                                newNotifications.push({
                                    id: `staff-pickup-${id}`,
                                    category: "Staff",
                                    title: "Order Picked Up",
                                    message: `Staff picked up order #${getOrderNumber(order)}.`,
                                    route: "/staff-orders",
                                });
                            }

                            // Staff delivered order.
                            if (
                                getStatus(oldOrder) !== "completed" &&
                                getStatus(order) === "completed"
                            ) {
                                newNotifications.push({
                                    id: `staff-delivered-${id}`,
                                    category: "Staff",
                                    title: "Order Delivered",
                                    message: `Order #${getOrderNumber(order)} has been delivered.`,
                                    route: "/staff-orders",
                                });
                            }
                        });
                    }

                    previousData.current.staffOrders = current;
                } else {
                    console.error(
                        "Staff Orders API:",
                        staffResult.reason
                    );
                }

                // Add all new notifications.
                addNotifications(newNotifications);

            } catch (error) {
                console.error(
                    "Notification checking error:",
                    error
                );
            } finally {
                checking = false;
            }
        };

        // First API check.
        checkNotifications();

        // Automatically check every 5 seconds.
        const intervalId = setInterval(
            checkNotifications,
            REFRESH_INTERVAL
        );

        return () => {
            active = false;
            clearInterval(intervalId);
        };
    }, [authUser?.role]);

    // ==========================================
    // NAVIGATION
    // ==========================================

    const openPage = (path) => {
        navigate(path);

        setSearch("");
        setSearchOpen(false);
        setNotificationOpen(false);
        setProfileOpen(false);
    };

    // ==========================================
    // NOTIFICATION ACTIONS
    // ==========================================

    const markAsRead = (id) => {
        setNotifications((previous) =>
            previous.map((item) =>
                item.id === id
                    ? { ...item, read: true }
                    : item
            )
        );
    };

    const markAllAsRead = () => {
        setNotifications((previous) =>
            previous.map((item) => ({
                ...item,
                read: true,
            }))
        );
    };

    const openNotification = (item) => {
        markAsRead(item.id);

        openPage(
            item.route ||
            notificationRoutes[item.category] ||
            "/"
        );
    };

    const clearNotifications = () => {
        setNotifications([]);
    };

    // ==========================================
    // PROFILE
    // ==========================================

    const openMyProfile = () => {
        navigate("/settings", {
            state: { activeTab: "account" },
        });

        setProfileOpen(false);
        setSearchOpen(false);
        setNotificationOpen(false);
    };

    const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
            await api.post("/logout");
        } catch (error) {
            console.error("Logout API error:", error);
        } finally {
            localStorage.removeItem("auth_token");
            localStorage.removeItem("auth_user");

            setAuthUser(null);
            setNotifications([]);
            setProfileOpen(false);

            toast.success("Logged out successfully.");

            navigate("/login", { replace: true });

            setLoggingOut(false);
        }
    };

    const displayName = authUser?.name || "User";

    const displayRole =
        roleLabels[authUser?.role] || "Restaurant User";

    // ==========================================
    // UI
    // ==========================================

    return (
        <header className="top-navbar">

            <div className="navbar-heading">
                <h2>{title}</h2>
                <p>{subtitle}</p>
            </div>

            <div className="navbar-right">

                {/* SEARCH */}
                <div
                    className="navbar-search-container"
                    ref={searchContainerRef}
                >
                    <label className="navbar-search">
                        <Search size={17} />

                        <input
                            ref={searchRef}
                            type="search"
                            placeholder="Search pages..."
                            aria-label="Search pages"
                            value={search}
                            onFocus={() => setSearchOpen(true)}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setSearchOpen(true);
                            }}
                        />

                        {search && (
                            <button
                                type="button"
                                className="navbar-search-clear"
                                onClick={() => {
                                    setSearch("");
                                    searchRef.current?.focus();
                                }}
                                aria-label="Clear search"
                            >
                                <X size={14} />
                            </button>
                        )}

                        {!search && <kbd>Ctrl K</kbd>}
                    </label>

                    {searchOpen && (
                        <div className="navbar-dropdown search-dropdown">

                            <div className="dropdown-heading">
                                <span>QUICK SEARCH</span>
                                <small>{results.length} results</small>
                            </div>

                            {results.length > 0 ? (
                                results.map((item) => (
                                    <button
                                        type="button"
                                        className="search-result"
                                        key={item.path}
                                        onClick={() => openPage(item.path)}
                                    >
                                        <span className="search-result-icon">
                                            <Search size={15} />
                                        </span>

                                        <span>
                                            <strong>{item.title}</strong>
                                            <small>{item.path}</small>
                                        </span>
                                    </button>
                                ))
                            ) : (
                                <div className="dropdown-empty">
                                    <Search size={23} />
                                    <p>No matching pages found.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* ADMIN NOTIFICATIONS */}
                {authUser?.role === "admin" && (
                    <div
                        className="navbar-dropdown-wrapper"
                        ref={notificationRef}
                    >
                        <button
                            className={`icon-button ${
                                notificationOpen ? "selected" : ""
                            }`}
                            type="button"
                            aria-label="Notifications"
                            aria-expanded={notificationOpen}
                            onClick={() => {
                                setNotificationOpen((previous) => !previous);
                                setProfileOpen(false);
                                setSearchOpen(false);
                            }}
                        >
                            <Bell size={19} />

                            {unreadCount > 0 && (
                                <span className="notification-count">
                                    {unreadCount > 99
                                        ? "99+"
                                        : unreadCount}
                                </span>
                            )}
                        </button>

                        {notificationOpen && (
                            <div className="navbar-dropdown notification-dropdown">

                                <div className="notification-header">
                                    <div>
                                        <strong>Notifications</strong>
                                        <span>
                                            {unreadCount} unread notifications
                                        </span>
                                    </div>

                                    <Bell size={19} />
                                </div>

                                {/* CATEGORY FILTERS */}
                                <div className="notification-filters">
                                    {notificationCategories.map((category) => (
                                        <button
                                            type="button"
                                            key={category}
                                            className={
                                                activeCategory === category
                                                    ? "active"
                                                    : ""
                                            }
                                            onClick={() =>
                                                setActiveCategory(category)
                                            }
                                        >
                                            {category}
                                        </button>
                                    ))}
                                </div>

                                {/* ACTIONS */}
                                {notifications.length > 0 && (
                                    <div className="notification-actions">

                                        <button
                                            type="button"
                                            onClick={markAllAsRead}
                                        >
                                            <CheckCheck size={14} />
                                            Mark all as read
                                        </button>

                                        <button
                                            type="button"
                                            onClick={clearNotifications}
                                        >
                                            Clear all
                                        </button>
                                    </div>
                                )}

                                {/* NOTIFICATION LIST */}
                                <div className="notification-list">

                                    {filteredNotifications.length > 0 ? (
                                        filteredNotifications.map((item) => (
                                            <button
                                                type="button"
                                                key={item.id}
                                                className={`notification-item ${
                                                    !item.read ? "unread" : ""
                                                }`}
                                                onClick={() =>
                                                    openNotification(item)
                                                }
                                            >
                                                <span className="notification-icon">
                                                    {getNotificationIcon(
                                                        item.category
                                                    )}
                                                </span>

                                                <span className="notification-content">
                                                    <strong>{item.title}</strong>

                                                    <p>{item.message}</p>

                                                    <small>
                                                        <Clock size={12} />
                                                        {getTimeLabel(
                                                            item.createdAt
                                                        )}
                                                        {" · "}
                                                        {item.category}
                                                    </small>
                                                </span>

                                                {!item.read && (
                                                    <span className="notification-unread-dot" />
                                                )}
                                            </button>
                                        ))
                                    ) : (
                                        <div className="dropdown-empty">
                                            <Bell size={24} />
                                            <p>No notifications found.</p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    className="notification-footer"
                                    onClick={() =>
                                        openPage("/admin/orders")
                                    }
                                >
                                    View Orders
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* USER PROFILE */}
                <div
                    className="navbar-dropdown-wrapper"
                    ref={profileRef}
                >
                    <button
                        type="button"
                        className="admin-profile profile-trigger"
                        onClick={() => {
                            setProfileOpen((previous) => !previous);
                            setNotificationOpen(false);
                            setSearchOpen(false);
                        }}
                        aria-expanded={profileOpen}
                    >
                        <UserCircle size={34} />

                        <div className="profile-details">
                            <strong>{displayName}</strong>
                            <span>{displayRole}</span>
                        </div>

                        <ChevronDown
                            size={15}
                            className={`profile-chevron ${
                                profileOpen ? "rotated" : ""
                            }`}
                        />
                    </button>

                    {profileOpen && (
                        <div className="navbar-dropdown profile-dropdown">

                            <div className="profile-dropdown-header">
                                <UserCircle size={38} />

                                <div>
                                    <strong>{displayName}</strong>
                                    <span>{authUser?.email || ""}</span>
                                    <small>{displayRole}</small>
                                </div>
                            </div>

                            <div className="profile-menu">
                                <button
                                    type="button"
                                    onClick={openMyProfile}
                                >
                                    <UserRound size={17} />
                                    My Profile
                                </button>
                            </div>

                            <div className="profile-logout">
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    disabled={loggingOut}
                                >
                                    <LogOut size={17} />
                                    {loggingOut
                                        ? "Logging out..."
                                        : "Logout"}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </header>
    );
}

export default Navbar;
