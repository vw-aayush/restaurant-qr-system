
import {
    LayoutDashboard,
    Armchair,
    UtensilsCrossed,
    ShoppingBag,
    ChartNoAxesCombined,
    CreditCard,
    Settings,
    QrCode,
    ChevronRight,
    Users,
    Package,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const navigation = [
    {
        id: "dashboard",
        label: "Dashboard",
        path: "/",
        Icon: LayoutDashboard,
        end: true,
    },
    {
        id: "tables",
        label: "Table Management",
        path: "/tables",
        Icon: Armchair,
    },
    {
        id: "menu",
        label: "Menu Management",
        path: "/menu-management",
        Icon: UtensilsCrossed,
    },
    {
        id: "staff",
        label: "Staff Management",
        path: "/staff",
        Icon: Users,
    },
    {
        id: "extra-items",
        label: "Extra Items",
        path: "/extra-items",
        Icon: Package,
    },
    {
        id: "orders",
        label: "Orders",
        path: "/admin/orders",
        Icon: ShoppingBag,
    },
    {
        id: "payments",
        label: "Payments",
        path: "/payments",
        Icon: CreditCard,
    },
    {
        id: "analytics",
        label: "Analytics",
        path: "/analytics",
        Icon: ChartNoAxesCombined,
    },
    
];

function Sidebar({ pendingCount = 0 }) {
    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="brand-icon">
                    <QrCode size={25} strokeWidth={2.2} />
                </div>

                <div className="brand-copy">
                    <h2>RestroQR</h2>
                    <span>Management Panel</span>
                </div>
            </div>

            <div className="sidebar-label">
                WORKSPACE
            </div>

            <nav className="sidebar-nav">
                {navigation.map(({ id, label, path, Icon, end }) => (
                    <NavLink
                        key={id}
                        to={path}
                        end={end}
                        className={({ isActive }) =>
                            `nav-item ${isActive ? "active" : ""}`
                        }
                    >
                        <Icon size={19} strokeWidth={1.9} />

                        <span>{label}</span>

                        {id === "orders" && pendingCount > 0 && (
                            <span className="nav-count">
                                {pendingCount}
                            </span>
                        )}

                        <ChevronRight
                            className="nav-chevron"
                            size={15}
                        />
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-bottom">
                <div className="sidebar-label">
                    PREFERENCES
                </div>

                <NavLink
                    to="/settings"
                    className={({ isActive }) =>
                        `nav-item ${isActive ? "active" : ""}`
                    }
                >
                    <Settings size={19} strokeWidth={1.9} />

                    <span>Settings</span>

                    <ChevronRight
                        className="nav-chevron"
                        size={15}
                    />
                </NavLink>

                <div className="sidebar-footer">
                    <div className="footer-avatar">R</div>

                    <div>
                        <strong>RestroQR</strong>
                        <span>Restaurant workspace</span>
                    </div>
                </div>
            </div>
        </aside>
    );
}

export default Sidebar;
