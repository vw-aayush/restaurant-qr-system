
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
    Eye,
    EyeOff,
    Lock,
    Mail,
    ChefHat,
    Utensils,
    ClipboardList,
    ChartNoAxesColumnIncreasing,
    Sparkles,
    Table2,
} from "lucide-react";

import api from "../../services/api";
import "./Auth.css";

function Login() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loading) return;

        setLoading(true);

        try {
            const response = await api.post("/login", {
                email: form.email.trim(),
                password: form.password,
            });

            const { token, user } = response.data;

            if (!token || !user || !user.role) {
                toast.error("Invalid login response. Please try again.");
                return;
            }

            // Save authentication details
            localStorage.setItem("auth_token", token);
            localStorage.setItem("auth_user", JSON.stringify(user));

            toast.success("Login successful!");

            // Role-wise redirect
            const redirects = {
                admin: "/",
                kitchen_staff: "/kitchen",
                staff: "/staff-orders",
            };

            const destination = redirects[user.role];

            if (!destination) {
                localStorage.removeItem("auth_token");
                localStorage.removeItem("auth_user");

                toast.error("Your account role is not supported.");
                navigate("/login", { replace: true });
                return;
            }

            navigate(destination, { replace: true });

        } catch (error) {
            const message =
                error.response?.data?.errors?.email?.[0] ||
                error.response?.data?.message ||
                "Login failed. Please check your credentials.";

            toast.error(message);

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">

                {/* LEFT BRAND PANEL */}
                <div className="auth-brand">

                    <div className="auth-brand-top">
                        <div className="auth-logo">
                            <ChefHat size={29} />
                        </div>

                        <div>
                            <h2 className="auth-brand-name">
                                Restro<span>QR</span>
                            </h2>

                            <p className="auth-brand-tagline">
                                RESTAURANT MANAGEMENT PANEL
                            </p>
                        </div>
                    </div>

                    <div className="auth-brand-content">
                        <h2>
                            Welcome <span>Back!</span>
                        </h2>

                        <p>
                            Sign in to manage your restaurant smartly
                            and efficiently with RestroQR.
                        </p>

                        <div className="auth-illustration">

                            <div className="auth-decoration auth-decoration-one">
                                <Utensils size={22} />
                            </div>

                            <div className="auth-decoration auth-decoration-two">
                                <Table2 size={22} />
                            </div>

                            <div className="auth-decoration auth-decoration-three">
                                <Sparkles size={22} />
                            </div>

                            <div className="auth-chef-circle">
                                <ChefHat />
                            </div>

                        </div>

                        <div className="auth-features">

                            <div className="auth-feature">
                                <span className="auth-feature-icon">
                                    <ClipboardList size={17} />
                                </span>
                                Manage Orders
                            </div>

                            <div className="auth-feature">
                                <span className="auth-feature-icon">
                                    <Table2 size={17} />
                                </span>
                                Track Tables
                            </div>

                            <div className="auth-feature">
                                <span className="auth-feature-icon">
                                    <Utensils size={17} />
                                </span>
                                Manage Menu
                            </div>

                            <div className="auth-feature">
                                <span className="auth-feature-icon">
                                    <ChartNoAxesColumnIncreasing size={17} />
                                </span>
                                View Analytics
                            </div>

                        </div>
                    </div>

                    <div className="auth-brand-bottom">
                        © {new Date().getFullYear()} RestroQR. All rights reserved.
                    </div>

                </div>

                {/* RIGHT LOGIN FORM */}
                <div className="auth-form-panel">

                    <div className="auth-heading">

                        <div className="auth-heading-label">
                            <Sparkles size={14} />
                            ACCOUNT WORKSPACE
                        </div>

                        <h1>Sign In</h1>

                        <p>
                            Enter your credentials to access your
                            RestroQR management panel.
                        </p>

                    </div>

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >

                        <label htmlFor="login-email">
                            Email Address
                        </label>

                        <div className="auth-input">
                            <Mail size={18} />

                            <input
                                id="login-email"
                                type="email"
                                name="email"
                                placeholder="Enter your email address"
                                value={form.email}
                                onChange={handleChange}
                                autoComplete="username"
                                required
                            />
                        </div>

                        <label htmlFor="login-password">
                            Password
                        </label>

                        <div className="auth-input">
                            <Lock size={18} />

                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Enter your password"
                                value={form.password}
                                onChange={handleChange}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="auth-eye"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={loading}
                        >
                            {loading
                                ? "Signing in..."
                                : "Sign In to Dashboard"}
                        </button>

                    </form>

                    <div className="auth-footer">
                        First time here?{" "}
                        <Link to="/register">
                            Create Admin Account
                        </Link>
                    </div>

                </div>

            </div>
        </div>
    );
}

export default Login;
