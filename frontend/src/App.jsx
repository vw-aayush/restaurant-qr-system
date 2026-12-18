
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

import AdminLayout from "./components/AdminLayout";
import RoleProtectedRoute from "./components/RoleProtectedRoute";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import Dashboard from "./pages/Dashboard";
import TablesPage from "./pages/TablesPage";
import AdminOrders from "./pages/AdminOrders";
import KitchenDisplay from "./pages/KitchenDisplay";
import Payments from "./pages/Payments";
import Analytics from "./pages/Analytics";
import StaffManagement from "./pages/StaffManagement";
import Settings from "./pages/Settings";
import StaffOrders from "./pages/StaffOrders";
import ExtraItems from "./pages/ExtraItems";

import MenuManagement from "./components/MenuManagement";

import CustomerMenu from "./pages/CustomerMenu";
import CustomerOrderTracking from "./pages/CustomerOrderTracking";

import "./App.css";

function App() {
    return (
        <BrowserRouter>
            <Toaster
                position="top-right"
                reverseOrder={false}
                containerClassName="app-toast-container"
                toastOptions={{
                    duration: 4000,
                }}
            />

            <Routes>
                {/* PUBLIC AUTHENTICATION */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* ADMIN ROUTES */}
                <Route
                    element={
                        <RoleProtectedRoute allowedRoles={["admin"]} />
                    }
                >
                    <Route element={<AdminLayout />}>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/tables" element={<TablesPage />} />
                        <Route path="/menu-management" element={<MenuManagement />} />
                        <Route path="/extra-items" element={<ExtraItems />} />
                        <Route path="/admin/orders" element={<AdminOrders />} />
                        <Route path="/staff" element={<StaffManagement />} />
                        <Route path="/payments" element={<Payments />} />
                        <Route path="/analytics" element={<Analytics />} />
                        <Route path="/settings" element={<Settings />} />
                    </Route>
                </Route>

                {/* ADMIN + STAFF */}
                <Route
                    element={
                        <RoleProtectedRoute allowedRoles={["admin", "staff"]}
                        />
                    }
                >
                    <Route path="/staff-orders" element={<StaffOrders />} />
                </Route>

                {/* ADMIN + KITCHEN */}
                <Route
                    element={
                        <RoleProtectedRoute
                            allowedRoles={["admin", "kitchen_staff"]}
                        />
                    }
                >
                    <Route path="/kitchen" element={<KitchenDisplay />} />
                </Route>

                {/* PUBLIC CUSTOMER WEBSITE */}
                <Route path="/menu/:token" element={<CustomerMenu />} />
                <Route path="/menu" element={<CustomerMenu />} />
                <Route
                    path="/order-tracking/:trackingToken"
                    element={<CustomerOrderTracking />}
                />

                {/* INVALID URL */}
                <Route
                    path="*"
                    element={<Navigate to="/login" replace />}
                />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
