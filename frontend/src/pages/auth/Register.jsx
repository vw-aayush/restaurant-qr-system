
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
    Eye,
    EyeOff,
    Lock,
    Mail,
    User,
    ChefHat,
    Utensils,
    Users,
    ClipboardList,
    ChartNoAxesColumnIncreasing,
    Sparkles,
    Table2,
} from "lucide-react";

import api from "../../services/api";
import "./Auth.css";

function Register() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        password_confirmation: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (form.password !== form.password_confirmation) {
            toast.error("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post("/register-admin", form);

            toast.success(
                response.data.message ||
                "Admin account created successfully!"
            );

            navigate("/login", { replace: true });
        } catch (error) {
            const errors = error.response?.data?.errors;

            toast.error(
                errors?.email?.[0] ||
                errors?.password?.[0] ||
                errors?.name?.[0] ||
                error.response?.data?.message ||
                "Registration failed."
            );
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
                            Create Your <span>Account</span>
                        </h2>

                        <p>
                            Start your journey with RestroQR and
                            manage your restaurant in one place.
                        </p>

                        <div className="auth-illustration">
                            <div className="auth-decoration auth-decoration-one">
                                <Users size={22} />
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
                                    <Users size={17} />
                                </span>
                                Manage Staff
                            </div>

                            <div className="auth-feature">
                                <span className="auth-feature-icon">
                                    <ClipboardList size={17} />
                                </span>
                                Track Orders
                            </div>

                            <div className="auth-feature">
                                <span className="auth-feature-icon">
                                    <Utensils size={17} />
                                </span>
                                Create Menu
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

                {/* RIGHT REGISTRATION FORM */}
                <div className="auth-form-panel">

                    <div className="auth-heading">
                        <div className="auth-heading-label">
                            <Sparkles size={14} />
                            GET STARTED
                        </div>

                        <h1>Create Account</h1>

                        <p>
                            Create your administrator account to
                            get started with RestroQR.
                        </p>
                    </div>

                    <form className="auth-form" onSubmit={handleSubmit}>
                        <label>Full Name</label>

                        <div className="auth-input">
                            <User size={18} />

                            <input
                                type="text"
                                name="name"
                                placeholder="Enter your full name"
                                value={form.name}
                                onChange={handleChange}
                                autoComplete="name"
                                required
                            />
                        </div>

                        <label>Email Address</label>

                        <div className="auth-input">
                            <Mail size={18} />

                            <input
                                type="email"
                                name="email"
                                placeholder="Enter your email address"
                                value={form.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <label>Password</label>

                        <div className="auth-input">
                            <Lock size={18} />

                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Minimum 8 characters"
                                value={form.password}
                                onChange={handleChange}
                                minLength={8}
                                autoComplete="new-password"
                                required
                            />

                            <button
                                type="button"
                                className="auth-eye"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label="Toggle password visibility"
                            >
                                {showPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>
                        </div>

                        <label>Confirm Password</label>

                        <div className="auth-input">
                            <Lock size={18} />

                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                name="password_confirmation"
                                placeholder="Confirm your password"
                                value={form.password_confirmation}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                            />

                            <button
                                type="button"
                                className="auth-eye"
                                onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                }
                                aria-label="Toggle confirm password visibility"
                            >
                                {showConfirmPassword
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
                            {loading ? "Creating Account..." : "Create Admin Account"}
                        </button>
                    </form>

                    <div className="auth-footer">
                        Already have an account?{" "}
                        <Link to="/login">
                            Sign In
                        </Link>
                    </div>
                </div>

            </div>
        </div>
    );
}

export default Register;
