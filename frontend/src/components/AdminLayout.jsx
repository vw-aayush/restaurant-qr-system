
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import toast from "react-hot-toast";

import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

import { Menu, X } from "lucide-react";

import useOrders from "../hooks/useOrders";

const pageDetails = {
    dashboard: {
        title: "Dashboard",
        subtitle: "Your restaurant overview at a glance.",
    },
    tables: {
        title: "Table Management",
        subtitle: "Manage your restaurant tables and QR codes.",
    },
    "menu-management": {
        title: "Menu Management",
        subtitle: "Manage your restaurant food menu.",
    },
    "extra-items": {
        title: "Extra Items",
        subtitle: "Manage additional items customers can add to their orders.",
    },
    orders: {
        title: "Orders",
        subtitle: "Track and manage restaurant orders in real time.",
    },
    payments: {
        title: "Payment Management",
        subtitle: "Track payments, transactions and payment history.",
    },
    analytics: {
        title: "Analytics",
        subtitle: "Review your restaurant performance.",
    },
    staff: {
        title: "Staff Management",
        subtitle: "Manage your restaurant staff and delivery operations.",
    },
    settings: {
        title: "Settings",
        subtitle: "Manage your restaurant preferences.",
    },
};

function AdminLayout() {
    const { pathname } = useLocation();

    const [unseenOrderIds, setUnseenOrderIds] = useState([]);
    const [menuOpen, setMenuOpen] = useState(false);

    const knownIds = useRef(null);

    // Close mobile menu on navigation
    useEffect(() => {
        setMenuOpen(false);
    }, [pathname]);

    // Close menu using Escape key
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape") {
                setMenuOpen(false);
            }
        };

        window.addEventListener("keydown", onKey);

        return () => {
            window.removeEventListener("keydown", onKey);
        };
    }, []);

    // Current page details
    const key =
        pathname === "/"
            ? "dashboard"
            : pathname.split("/").filter(Boolean).pop();

    const details = pageDetails[key] || pageDetails.dashboard;

    // Orders data
    const ordersState = useOrders(10000);
    const { orders = [], loading } = ordersState;

    const pendingCount = unseenOrderIds.length;

    // Detect only newly received orders
    useEffect(() => {
        if (loading) return;

        const currentIds = new Set(
            orders.map((order) => order.id)
        );

        // First successful load: establish existing orders as baseline.
        // Do not show notifications for already existing orders.
        if (knownIds.current === null) {
            knownIds.current = currentIds;
            return;
        }

        const freshOrders = orders.filter(
            (order) => !knownIds.current.has(order.id)
        );

        if (freshOrders.length > 0) {
            setUnseenOrderIds((previous) => [
                ...new Set([
                    ...previous,
                    ...freshOrders.map((order) => order.id),
                ]),
            ]);

            freshOrders.forEach((order) => {
                toast(`New order #${order.id} received`, {
                    icon: "🛎️",
                    duration: 5000,
                });
            });
        }

        knownIds.current = currentIds;
    }, [orders, loading]);

    // Clear notification badge when Orders page is opened
    useEffect(() => {
        if (pathname === "/admin/orders") {
            setUnseenOrderIds([]);
        }
    }, [pathname]);

    return (
        <div className={`admin-layout ${menuOpen ? "menu-open" : ""}`}>
            <button
                type="button"
                className="menu-toggle"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
            >
                {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <div
                className="menu-backdrop"
                onClick={() => setMenuOpen(false)}
            />

            <Sidebar pendingCount={pendingCount} />

            <main className="main-content">
                <Navbar
                    title={details.title}
                    subtitle={details.subtitle}
                    pendingCount={pendingCount}
                />

                <div className="page-content">
                    <Outlet context={ordersState} />
                </div>
            </main>
        </div>
    );
}

export default AdminLayout;
