
import { Navigate, Outlet } from "react-router-dom";

function RoleProtectedRoute({ allowedRoles }) {
    const token = localStorage.getItem("auth_token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("auth_user"));
    } catch (error) {
        user = null;
    }

    // Check authentication
    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    // Check user role
    if (!allowedRoles.includes(user.role)) {
        const redirects = {
            admin: "/",
            kitchen_staff: "/kitchen",
            staff: "/login",
        };

        return (
            <Navigate
                to={redirects[user.role] || "/login"}
                replace
            />
        );
    }

    return <Outlet />;
}

export default RoleProtectedRoute;
