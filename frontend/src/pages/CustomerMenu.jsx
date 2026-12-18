import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";

import {
    Search,
    Plus,
    Minus,
    ShoppingBag,
    X,
    UtensilsCrossed,
    Armchair,
    ChevronRight,
    Trash2,
    AlertCircle,
    ReceiptText,
    Clock3,
    Leaf,
    ArrowRight,
    Sparkles,
    ChefHat,
    Check,
} from "lucide-react";

import api, { errorMessage, imageUrl } from "../services/api";
import { money, STATUS } from "../utils/orders";
import { store, KEYS, rememberOrder } from "../utils/storage";
import "./css/CustomerMenu.css";

const MAX_QTY = 20;
const PHONE_RE = /^[0-9]{10,15}$/;

const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    if (hour < 22) return "Good evening";

    return "Late-night cravings?";
};

const readTableToken = () => {
    try {
        return sessionStorage.getItem("restroqr:table-token") || "";
    } catch {
        return "";
    }
};

const saveTableToken = (value) => {
    try {
        sessionStorage.setItem("restroqr:table-token", value);
    } catch {
        /* ignore */
    }
};

function CustomerMenu() {
    // QR link ma token URL ma hoy; load pachi URL /menu thay, token browser ma save rahe
    const { token: urlToken } = useParams();
    // Token fakt aa tab ma (sessionStorage) yaad rahe, etle refresh chale pan
    // navo customer navu QR scan kare to juna table no token na aave
    const token = urlToken || readTableToken();
    const navigate = useNavigate();

    const [menu, setMenu] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [cart, setCart] = useState({});
    const [extraCart, setExtraCart] = useState({});

    const [query, setQuery] = useState("");
    const [activeCat, setActiveCat] = useState(null);
    const [sheetOpen, setSheetOpen] = useState(false);

    const saved = store.get(KEYS.customer, {});
    const [customerName, setCustomerName] = useState(saved.name || "");
    const [customerPhone, setCustomerPhone] = useState(saved.phone || "");

    const [specialInstructions, setSpecialInstructions] = useState("");

    // "Add more items" panel inside the cart
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerTab, setPickerTab] = useState("food");
    const [pickerQuery, setPickerQuery] = useState("");
    const [formError, setFormError] = useState("");
    const [placing, setPlacing] = useState(false);
    const [liveOrders, setLiveOrders] = useState([]);

    const sectionRefs = useRef({});
    const chipsRef = useRef(null);

    // Load restaurant menu
    const loadMenu = useCallback(async (silent = false) => {
        try {
            const res = await api.post("/customer/menu", { token });

            setMenu(res.data);
            setError("");
            return true;
        } catch (err) {
            if (!silent) {
                setError(
                    errorMessage(err, "Unable to load menu. Invalid QR code.")
                );
            }
            return false;
        } finally {
            setLoading(false);
        }
    }, [token]);

    // Same token mate menu ek j vaar load thay (StrictMode ma be vaar na thay)
    const loadedToken = useRef(null);

    useEffect(() => {
        if (!token) {
            setError("Please scan the table QR code to open the menu.");
            setLoading(false);
            return;
        }

        if (loadedToken.current === token) return;
        loadedToken.current = token;

        setLoading(true);
        saveTableToken(token);

        loadMenu(false).then((ok) => {
            // Menu khuli gayu to address bar mathi token hatavo
            if (ok && urlToken) navigate("/menu", { replace: true });
        });
    }, [loadMenu, token, urlToken, navigate]);

    // Load recent customer orders
    useEffect(() => {
        const recent = store
            .get(KEYS.orders, [])
            .filter(
                (o) =>
                    o.trackingToken &&
                    // Fakt aa j table na orders (bija table na nahi)
                    (!token || o.token === token) &&
                    Date.now() - o.at < 8 * 36e5
            )
            .slice(0, 3);

        if (!recent.length) return;

        Promise.allSettled(
            recent.map((o) => api.get(`/customer/orders/${o.trackingToken}`))
        ).then((results) => {
            setLiveOrders(
                results
                    .map((r, index) =>
                        r.status === "fulfilled"
                            ? {
                                  ...r.value.data.data,
                                  trackingToken: recent[index].trackingToken,
                              }
                            : null
                    )
                    .filter(
                        (o) =>
                            o &&
                            // Paid / purani session na orders na batavo
                            o.payment_status !== "paid" &&
                            ["pending", "preparing", "ready"].includes(o.status)
                    )
            );
        });
    }, [token]);

    // Filter food categories
    const categories = useMemo(() => {
        const q = query.trim().toLowerCase();

        return (menu?.categories || [])
            .map((category) => ({
                ...category,
                food_items: (category.food_items || []).filter(
                    (item) =>
                        !q ||
                        item.name?.toLowerCase().includes(q) ||
                        item.description?.toLowerCase().includes(q)
                ),
            }))
            .filter((category) => category.food_items.length > 0);
    }, [menu, query]);

    const extraItems = menu?.extra_items || [];

    // Every dish (for the "Add more items" panel in the cart)
    const pickerDishes = useMemo(() => {
        const q = pickerQuery.trim().toLowerCase();

        return (menu?.categories || []).flatMap((category) =>
            (category.food_items || [])
                .filter(
                    (item) =>
                        !q ||
                        item.name?.toLowerCase().includes(q) ||
                        category.name?.toLowerCase().includes(q)
                )
                .map((item) => ({ ...item, categoryName: category.name }))
        );
    }, [menu, pickerQuery]);

    const pickerExtras = useMemo(() => {
        const q = pickerQuery.trim().toLowerCase();

        return (menu?.extra_items || []).filter(
            (item) => !q || item.name?.toLowerCase().includes(q)
        );
    }, [menu, pickerQuery]);

    const lines = Object.values(cart);
    const extraLines = Object.values(extraCart);

    const totalItems =
        lines.reduce((sum, line) => sum + line.quantity, 0) +
        extraLines.reduce((sum, line) => sum + line.quantity, 0);

    const foodTotal = lines.reduce(
        (sum, line) => sum + Number(line.item.price) * line.quantity,
        0
    );

    const extraTotal = extraLines.reduce(
        (sum, line) => sum + Number(line.item.price) * line.quantity,
        0
    );

    const totalAmount = foodTotal + extraTotal;

    // Food item quantity
    const setQty = (item, delta) => {
        if (!item.is_available) {
            toast.error("This item is currently unavailable.");
            return;
        }

        setCart((previous) => {
            const currentQty = previous[item.id]?.quantity || 0;
            const nextQty = currentQty + delta;

            if (nextQty <= 0) {
                const { [item.id]: removed, ...rest } = previous;
                return rest;
            }

            if (nextQty > MAX_QTY) {
                toast.error(`You can order up to ${MAX_QTY} of one item.`);
                return previous;
            }

            return {
                ...previous,
                [item.id]: {
                    item,
                    quantity: nextQty,
                },
            };
        });
    };

    // Extra item quantity
    const setExtraQty = (item, delta) => {
        if (!item.is_available) {
            toast.error("This extra item is currently unavailable.");
            return;
        }

        setExtraCart((previous) => {
            const currentQty = previous[item.id]?.quantity || 0;
            const nextQty = currentQty + delta;

            if (nextQty <= 0) {
                const { [item.id]: removed, ...rest } = previous;
                return rest;
            }

            if (nextQty > MAX_QTY) {
                toast.error(`You can order up to ${MAX_QTY} of one item.`);
                return previous;
            }

            return {
                ...previous,
                [item.id]: {
                    item,
                    quantity: nextQty,
                },
            };
        });
    };

    // Remove food item
    const removeLine = (id) => {
        setCart((previous) => {
            const { [id]: removed, ...rest } = previous;
            return rest;
        });
    };

    // Remove extra item
    const removeExtraLine = (id) => {
        setExtraCart((previous) => {
            const { [id]: removed, ...rest } = previous;
            return rest;
        });
    };

    // Extra item checkbox: tick adds one, untick removes it
    const toggleExtra = (item) => {
        if (!item.is_available) {
            toast.error("This extra item is currently unavailable.");
            return;
        }

        setExtraCart((previous) => {
            if (previous[item.id]) {
                const { [item.id]: removed, ...rest } = previous;
                return rest;
            }

            return {
                ...previous,
                [item.id]: { item, quantity: 1 },
            };
        });
    };

    // Scroll to category
    const jumpTo = (id) => {
        setActiveCat(id);

        sectionRefs.current[id]?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    };

    // Highlight visible category
    useEffect(() => {
        if (query) return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setActiveCat(Number(entry.target.dataset.cat));
                    }
                });
            },
            { rootMargin: "-150px 0px -65% 0px" }
        );

        Object.values(sectionRefs.current).forEach((element) => {
            if (element) observer.observe(element);
        });

        return () => observer.disconnect();
    }, [categories, query]);

    // Keep active category visible
    useEffect(() => {
        chipsRef.current
            ?.querySelector(".active")
            ?.scrollIntoView({
                block: "nearest",
                inline: "center",
                behavior: "smooth",
            });
    }, [activeCat]);

    // Reset the "Add more items" panel when the cart closes
    useEffect(() => {
        if (!sheetOpen) {
            setPickerOpen(false);
            setPickerQuery("");
            setPickerTab("food");
        }
    }, [sheetOpen]);

    // Prevent background scrolling
    useEffect(() => {
        document.body.style.overflow = sheetOpen ? "hidden" : "";

        return () => {
            document.body.style.overflow = "";
        };
    }, [sheetOpen]);

    // Place order
    const placeOrder = async (event) => {
        event.preventDefault();

        if (placing || totalItems === 0) return;

        const cleanName = customerName.trim();
        const cleanPhone = customerPhone.replace(/[\s-]/g, "");

        if (cleanName.length < 2) {
            setFormError("Please enter your name.");
            return;
        }

        if (!PHONE_RE.test(cleanPhone)) {
            setFormError("Enter a valid 10–15 digit mobile number.");
            return;
        }

        setFormError("");

        try {
            setPlacing(true);

            const response = await api.post("/customer/orders", {
                table_token: token,
                customer_name: cleanName,
                customer_phone: cleanPhone,

                items: lines.map((line) => ({
                    food_item_id: line.item.id,
                    quantity: line.quantity,
                })),

                extra_items: extraLines.map((line) => ({
                    extra_item_id: line.item.id,
                    quantity: line.quantity,
                })),

                special_instructions: specialInstructions.trim() || null,
            });

            const newOrder = response.data.data;

            if (!newOrder?.id) {
                throw new Error("Invalid order response from server.");
            }

            store.set(KEYS.customer, {
                name: cleanName,
                phone: cleanPhone,
            });

            rememberOrder(newOrder.id, token, newOrder.tracking_token);

            setCart({});
            setExtraCart({});
            setCustomerName("");
            setCustomerPhone("");
            setSpecialInstructions("");
            setSheetOpen(false);

            toast.success(
                response.data.message || "Order placed successfully!"
            );

            navigate(`/order-tracking/${newOrder.tracking_token}`);
        } catch (err) {
            console.error(
                "Place Order Error:",
                err.response?.data || err
            );

            const firstError =
                err.response?.data?.errors &&
                Object.values(err.response.data.errors)[0]?.[0];

            setFormError(
                firstError ||
                errorMessage(err, "Unable to place order. Please try again.")
            );
        } finally {
            setPlacing(false);
        }
    };

    // Loading screen
    if (loading) {
        return (
            <div className="cm cm-state">
                <div className="cm-loader">
                    <span />
                    <UtensilsCrossed size={26} />
                </div>

                <h2>Setting your table</h2>
                <p>Our chefs are lining up the menu. Just a moment.</p>
            </div>
        );
    }

    // Error screen
    if (error || !menu?.table || !Array.isArray(menu?.categories)) {
        return (
            <div className="cm cm-state">
                <div className="cm-state-icon">
                    <AlertCircle size={34} />
                </div>

                <h2>{error || "Menu is not available"}</h2>

                <p>
                    Please scan the QR code on your table again
                    or ask our staff for help.
                </p>

                <button
                    type="button"
                    className="cm-primary-button"
                    onClick={() => {
                        setLoading(true);
                        loadMenu(false);
                    }}
                >
                    Try again
                </button>
            </div>
        );
    }

    const restaurantName = menu.restaurant?.name || "RestroQR";

    const allDishes = menu.categories.reduce(
        (sum, category) => sum + (category.food_items?.length || 0),
        0
    );

    const categoryCount = menu.categories.length;

    const totalDishes = categories.reduce(
        (sum, category) => sum + category.food_items.length,
        0
    );

    return (
        <div className="cm">
            <Toaster
                position="top-center"
                toastOptions={{ duration: 2200 }}
            />

            {/* HERO */}
            <header className="cm-hero">
                <div className="cm-hero-bg" />

                <div className="cm-hero-inner">
                    <div className="cm-topbar">
                        <div className="cm-brand">
                            <span className="cm-logo">
                                <UtensilsCrossed size={20} />
                            </span>

                            <div className="cm-brand-copy">
                                <strong>{restaurantName}</strong>
                                <span>Dine-in menu</span>
                            </div>
                        </div>

                        <div
                            className="cm-table"
                            aria-label={`Table ${menu.table.table_number}`}
                        >
                            <span className="cm-table-icon">
                                <Armchair size={16} />
                            </span>

                            <span className="cm-table-text">
                                <small>Your table</small>
                                <b>{menu.table.table_name || menu.table.table_number}</b>
                            </span>
                        </div>
                    </div>

                    <div className="cm-hero-row">
                        <div className="cm-hero-text">
                            <span className="cm-hello">
                                <Sparkles size={13} />
                                {getGreeting()}
                            </span>

                            <h1>
                                What are you <em>craving</em> today?
                            </h1>
                        </div>

                        <div className="cm-hero-stats">
                            <div>
                                <b>{allDishes}</b>
                                <span>Dishes</span>
                            </div>

                            <div>
                                <b>{categoryCount}</b>
                                <span>Categories</span>
                            </div>
                        </div>
                    </div>

                    <div className="cm-trust">
                        <span>
                            <ChefHat size={14} />
                            Freshly cooked
                        </span>

                        <span>
                            <Clock3 size={14} />
                            Live order tracking
                        </span>

                        <span>
                            <Leaf size={14} />
                            Quality ingredients
                        </span>
                    </div>

                    <div className="cm-search-wrap">
                        <label className="cm-search">
                            <Search size={20} />

                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search for a dish you love..."
                                aria-label="Search dishes"
                            />

                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery("")}
                                    aria-label="Clear search"
                                >
                                    <X size={17} />
                                </button>
                            )}
                        </label>
                    </div>
                </div>
            </header>

            {/* CATEGORY NAVIGATION */}
            {!query && categories.length > 0 && (
                <nav className="cm-cats-wrap" aria-label="Menu categories">
                    <div className="cm-cats" ref={chipsRef}>
                        {categories.map((category) => (
                            <button
                                key={category.id}
                                type="button"
                                className={
                                    activeCat === category.id ? "active" : ""
                                }
                                onClick={() => jumpTo(category.id)}
                            >
                                {category.name}
                                <small>{category.food_items.length}</small>
                            </button>
                        ))}
                    </div>
                </nav>
            )}

            <main className="cm-main">
                {/* LIVE ORDERS */}
                {liveOrders.length > 0 && (
                    <section className="cm-live-section">
                        <div className="cm-section-heading">
                            <div>
                                <span className="cm-overline">
                                    In progress
                                </span>

                                <h2>Your active orders</h2>
                            </div>
                        </div>

                        <div className="cm-live-list">
                            {liveOrders.map((order) => (
                                <Link
                                    key={order.id}
                                    to={`/order-tracking/${order.trackingToken}`}
                                    className="cm-live-item"
                                >
                                    <span className="cm-live-icon">
                                        <ReceiptText size={21} />
                                    </span>

                                    <span className="cm-live-copy">
                                        <strong>Order #{order.id}</strong>

                                        <small>
                                            {STATUS[order.status]?.long ||
                                                order.status}
                                            {" "}· Tap to track
                                        </small>
                                    </span>

                                    <ChevronRight size={19} />
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* SEARCH RESULTS */}
                {query && categories.length > 0 && (
                    <p className="cm-result-note">
                        Showing <b>{totalDishes}</b>{" "}
                        {totalDishes === 1 ? "dish" : "dishes"} for{" "}
                        <strong>"{query.trim()}"</strong>
                    </p>
                )}

                {/* EMPTY FOOD STATE */}
                {categories.length === 0 && (
                    <div className="cm-empty">
                        <span className="cm-empty-icon">
                            <Search size={30} />
                        </span>

                        <h3>
                            {query
                                ? "No dishes found"
                                : "The menu is being updated"}
                        </h3>

                        <p>
                            {query
                                ? "Try a different name or clear your search."
                                : "Please check back in a moment or ask our staff."}
                        </p>

                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery("")}
                                className="cm-outline-button"
                            >
                                Clear search
                            </button>
                        )}
                    </div>
                )}

                {/* FOOD CATEGORIES */}
                {categories.map((category, categoryIndex) => (
                    <section
                        key={category.id}
                        data-cat={category.id}
                        ref={(element) => {
                            sectionRefs.current[category.id] = element;
                        }}
                        className="cm-section"
                    >
                        <div className="cm-section-heading">
                            <div>
                                <span className="cm-overline">
                                    {query
                                        ? "Search results"
                                        : `Chapter ${String(categoryIndex + 1).padStart(2, "0")}`}
                                </span>

                                <h2>{category.name}</h2>

                                {category.description && (
                                    <p>{category.description}</p>
                                )}
                            </div>

                            <span className="cm-count">
                                {category.food_items.length}{" "}
                                {category.food_items.length === 1
                                    ? "dish"
                                    : "dishes"}
                            </span>
                        </div>

                        <div className="cm-grid">
                            {category.food_items.map((item, itemIndex) => {
                                const quantity =
                                    cart[item.id]?.quantity || 0;

                                const img = imageUrl(item.image);
                                const sold = !item.is_available;

                                return (
                                    <article
                                        key={item.id}
                                        className={`cm-dish ${sold ? "sold" : ""} ${quantity > 0 ? "in-cart" : ""}`}
                                        style={{
                                            animationDelay: `${Math.min(itemIndex, 8) * 45}ms`,
                                        }}
                                    >
                                        <div className="cm-dish-body">
                                            <div className="cm-dish-title">
                                                {typeof item.is_veg ===
                                                    "boolean" && (
                                                    <span
                                                        className={`cm-vegmark ${item.is_veg ? "veg" : "nonveg"}`}
                                                        title={
                                                            item.is_veg
                                                                ? "Vegetarian"
                                                                : "Non-vegetarian"
                                                        }
                                                    >
                                                        <i />
                                                    </span>
                                                )}

                                                <h3>{item.name}</h3>
                                            </div>

                                            <strong className="cm-price">
                                                {money(item.price)}
                                            </strong>

                                            <p>
                                                {item.description ||
                                                    "Freshly prepared with quality ingredients."}
                                            </p>
                                        </div>

                                        <div className="cm-dish-visual">
                                            <div className="cm-dish-img">
                                                {img ? (
                                                    <img
                                                        src={img}
                                                        alt={item.name}
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="cm-noimg">
                                                        <UtensilsCrossed size={30} />
                                                    </div>
                                                )}

                                                {sold && (
                                                    <span className="cm-soldtag">
                                                        Sold out
                                                    </span>
                                                )}
                                            </div>

                                            {!sold && (
                                                <div className="cm-dish-action">
                                                    {quantity === 0 ? (
                                                        <button
                                                            type="button"
                                                            className="cm-add"
                                                            onClick={() =>
                                                                setQty(item, 1)
                                                            }
                                                        >
                                                            ADD
                                                            <Plus size={15} />
                                                        </button>
                                                    ) : (
                                                        <div className="cm-stepper">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setQty(item, -1)
                                                                }
                                                                aria-label={`Remove one ${item.name}`}
                                                            >
                                                                <Minus size={15} />
                                                            </button>

                                                            <span>{quantity}</span>

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setQty(item, 1)
                                                                }
                                                                aria-label={`Add one ${item.name}`}
                                                            >
                                                                <Plus size={15} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                ))}

                {/* EXTRA ITEMS (tick the ones you want) */}
                {extraItems.length > 0 && (
                    <section className="cm-section cm-extra-section">
                        <div className="cm-section-heading">
                            <div>
                                <span className="cm-overline">
                                    Make it extra
                                </span>

                                <h2>Little extras, more delight</h2>

                                <p>
                                    Tick the extras you want with your meal.
                                </p>
                            </div>

                            <span className="cm-count">
                                {extraLines.length} of {extraItems.length} selected
                            </span>
                        </div>

                        <div className="cm-extra-grid">
                            {extraItems.map((item) => {
                                const quantity =
                                    extraCart[item.id]?.quantity || 0;

                                const checked = quantity > 0;
                                const unavailable = !item.is_available;

                                return (
                                    <article
                                        key={item.id}
                                        className={`cm-extra-card ${checked ? "checked" : ""} ${unavailable ? "unavailable" : ""}`}
                                    >
                                        <label className="cm-extra-pick">
                                            <input
                                                type="checkbox"
                                                className="cm-check-input"
                                                checked={checked}
                                                disabled={unavailable}
                                                onChange={() => toggleExtra(item)}
                                            />

                                            <span className="cm-checkbox">
                                                <Check size={15} strokeWidth={3} />
                                            </span>

                                            <span className="cm-extra-info">
                                                <h3>{item.name}</h3>

                                                {item.description && (
                                                    <p>{item.description}</p>
                                                )}

                                                {unavailable && (
                                                    <span className="cm-extra-unavailable">
                                                        Unavailable
                                                    </span>
                                                )}
                                            </span>
                                        </label>

                                        <div className="cm-extra-action">
                                            <strong>{money(item.price)}</strong>

                                            {checked && (
                                                <div className="cm-stepper inline">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExtraQty(item, -1)
                                                        }
                                                        aria-label={`Remove one ${item.name}`}
                                                    >
                                                        <Minus size={13} />
                                                    </button>

                                                    <span>{quantity}</span>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExtraQty(item, 1)
                                                        }
                                                        aria-label={`Add one ${item.name}`}
                                                    >
                                                        <Plus size={13} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* FOOTER */}
                {/* <footer className="cm-footer">
                    <span className="cm-footer-mark">
                        <UtensilsCrossed size={18} />
                    </span>

                    <strong>{restaurantName}</strong>

                    <p>Thank you for dining with us. Enjoy every bite.</p>

                    <small>Menu powered by RestroQR</small>
                </footer> */}
            </main>

            {/* FLOATING CART BAR */}
            {totalItems > 0 && !sheetOpen && (
                <button
                    type="button"
                    className="cm-cartbar"
                    onClick={() => setSheetOpen(true)}
                >
                    <span className="cm-cartbar-icon">
                        <ShoppingBag size={21} />
                        <b>{totalItems}</b>
                    </span>

                    <span className="cm-cartbar-copy">
                        <strong>View cart</strong>

                        <small>
                            {totalItems} {totalItems === 1 ? "item" : "items"} added
                        </small>
                    </span>

                    <span className="cm-cartbar-total">
                        {money(totalAmount)}
                        <ChevronRight size={19} />
                    </span>
                </button>
            )}

            {/* CART AND CHECKOUT */}
            {sheetOpen && (
                <div
                    className="cm-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSheetOpen(false);
                        }
                    }}
                >
                    <form className="cm-sheet" onSubmit={placeOrder}>
                        <div className="cm-sheet-handle" />

                        <div className="cm-sheet-head">
                            <div>
                                <span className="cm-overline">
                                    Almost there
                                </span>

                                <h2>Review your order</h2>

                                <p>
                                    <Armchair size={14} />
                                    Table {menu.table.table_number}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="cm-close"
                                onClick={() => setSheetOpen(false)}
                                aria-label="Close cart"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="cm-sheet-body">
                            {totalItems === 0 ? (
                                <div className="cm-empty small">
                                    <span className="cm-empty-icon">
                                        <ShoppingBag size={28} />
                                    </span>

                                    <h3>Your cart is empty</h3>

                                    <p>Add something delicious from the menu.</p>

                                    <button
                                        type="button"
                                        className="cm-primary-button"
                                        onClick={() => setSheetOpen(false)}
                                    >
                                        Browse menu
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="cm-cart-title">
                                        <h3>Your selection</h3>

                                        <span>
                                            {totalItems}{" "}
                                            {totalItems === 1 ? "item" : "items"}
                                        </span>
                                    </div>

                                    {/* FOOD ITEMS */}
                                    {lines.length > 0 && (
                                        <>
                                            <div className="cm-cart-subheading">
                                                Food items
                                            </div>

                                            <ul className="cm-lines">
                                                {lines.map(({ item, quantity }) => (
                                                    <li key={`food-${item.id}`}>
                                                        <div className="cm-line-info">
                                                            <strong>{item.name}</strong>

                                                            <span>
                                                                {money(item.price)} each
                                                            </span>
                                                        </div>

                                                        <div className="cm-stepper inline">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setQty(item, -1)
                                                                }
                                                                aria-label="Decrease quantity"
                                                            >
                                                                <Minus size={13} />
                                                            </button>

                                                            <span>{quantity}</span>

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setQty(item, 1)
                                                                }
                                                                aria-label="Increase quantity"
                                                            >
                                                                <Plus size={13} />
                                                            </button>
                                                        </div>

                                                        <b className="cm-line-total">
                                                            {money(
                                                                Number(item.price) * quantity
                                                            )}
                                                        </b>

                                                        <button
                                                            type="button"
                                                            className="cm-trash"
                                                            onClick={() =>
                                                                removeLine(item.id)
                                                            }
                                                            aria-label={`Remove ${item.name}`}
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </>
                                    )}

                                    {/* EXTRA ITEMS */}
                                    {extraLines.length > 0 && (
                                        <>
                                            <div className="cm-cart-subheading">
                                                Extra items
                                            </div>

                                            <ul className="cm-lines">
                                                {extraLines.map(({ item, quantity }) => (
                                                    <li key={`extra-${item.id}`}>
                                                        <div className="cm-line-info">
                                                            <strong>{item.name}</strong>

                                                            <span>
                                                                {money(item.price)} each
                                                            </span>
                                                        </div>

                                                        <div className="cm-stepper inline">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setExtraQty(item, -1)
                                                                }
                                                                aria-label="Decrease extra quantity"
                                                            >
                                                                <Minus size={13} />
                                                            </button>

                                                            <span>{quantity}</span>

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setExtraQty(item, 1)
                                                                }
                                                                aria-label="Increase extra quantity"
                                                            >
                                                                <Plus size={13} />
                                                            </button>
                                                        </div>

                                                        <b className="cm-line-total">
                                                            {money(
                                                                Number(item.price) * quantity
                                                            )}
                                                        </b>

                                                        <button
                                                            type="button"
                                                            className="cm-trash"
                                                            onClick={() =>
                                                                removeExtraLine(item.id)
                                                            }
                                                            aria-label={`Remove ${item.name}`}
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </>
                                    )}

                                    {/* ADD MORE ITEMS FROM THE CART */}
                                    <div className="cm-addmore">
                                        <button
                                            type="button"
                                            className={`cm-addmore-toggle ${pickerOpen ? "open" : ""}`}
                                            onClick={() => setPickerOpen((open) => !open)}
                                            aria-expanded={pickerOpen}
                                        >
                                            <span className="cm-addmore-icon">
                                                <Plus size={18} />
                                            </span>

                                            <span className="cm-addmore-copy">
                                                <strong>Add more items</strong>
                                                <small>
                                                    Forgot something? Add it without leaving the cart.
                                                </small>
                                            </span>

                                            <ChevronRight size={19} />
                                        </button>

                                        {pickerOpen && (
                                            <div className="cm-picker">
                                                <div className="cm-picker-tabs">
                                                    <button
                                                        type="button"
                                                        className={pickerTab === "food" ? "active" : ""}
                                                        onClick={() => setPickerTab("food")}
                                                    >
                                                        Food items
                                                    </button>

                                                    {extraItems.length > 0 && (
                                                        <button
                                                            type="button"
                                                            className={pickerTab === "extra" ? "active" : ""}
                                                            onClick={() => setPickerTab("extra")}
                                                        >
                                                            Extras
                                                        </button>
                                                    )}
                                                </div>

                                                <label className="cm-picker-search">
                                                    <Search size={16} />

                                                    <input
                                                        type="search"
                                                        value={pickerQuery}
                                                        onChange={(event) =>
                                                            setPickerQuery(event.target.value)
                                                        }
                                                        placeholder="Search to add..."
                                                        aria-label="Search items to add"
                                                    />
                                                </label>

                                                <ul className="cm-picker-list">
                                                    {pickerTab === "food" &&
                                                        pickerDishes.map((item) => {
                                                            const quantity =
                                                                cart[item.id]?.quantity || 0;

                                                            return (
                                                                <li
                                                                    key={`pick-food-${item.id}`}
                                                                    className={!item.is_available ? "sold" : ""}
                                                                >
                                                                    <div className="cm-picker-info">
                                                                        <strong>{item.name}</strong>

                                                                        <span>
                                                                            {item.categoryName} · {money(item.price)}
                                                                        </span>
                                                                    </div>

                                                                    {!item.is_available ? (
                                                                        <span className="cm-extra-unavailable">
                                                                            Sold out
                                                                        </span>
                                                                    ) : quantity === 0 ? (
                                                                        <button
                                                                            type="button"
                                                                            className="cm-add small"
                                                                            onClick={() => setQty(item, 1)}
                                                                        >
                                                                            ADD
                                                                            <Plus size={14} />
                                                                        </button>
                                                                    ) : (
                                                                        <div className="cm-stepper inline">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => setQty(item, -1)}
                                                                                aria-label={`Remove one ${item.name}`}
                                                                            >
                                                                                <Minus size={13} />
                                                                            </button>

                                                                            <span>{quantity}</span>

                                                                            <button
                                                                                type="button"
                                                                                onClick={() => setQty(item, 1)}
                                                                                aria-label={`Add one ${item.name}`}
                                                                            >
                                                                                <Plus size={13} />
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </li>
                                                            );
                                                        })}

                                                    {pickerTab === "extra" &&
                                                        pickerExtras.map((item) => {
                                                            const checked = Boolean(extraCart[item.id]);

                                                            return (
                                                                <li
                                                                    key={`pick-extra-${item.id}`}
                                                                    className={!item.is_available ? "sold" : ""}
                                                                >
                                                                    <label className="cm-picker-check">
                                                                        <input
                                                                            type="checkbox"
                                                                            className="cm-check-input"
                                                                            checked={checked}
                                                                            disabled={!item.is_available}
                                                                            onChange={() => toggleExtra(item)}
                                                                        />

                                                                        <span className="cm-checkbox">
                                                                            <Check size={15} strokeWidth={3} />
                                                                        </span>

                                                                        <span className="cm-picker-info">
                                                                            <strong>{item.name}</strong>
                                                                            <span>{money(item.price)}</span>
                                                                        </span>
                                                                    </label>

                                                                    {!item.is_available && (
                                                                        <span className="cm-extra-unavailable">
                                                                            Unavailable
                                                                        </span>
                                                                    )}
                                                                </li>
                                                            );
                                                        })}

                                                    {((pickerTab === "food" && pickerDishes.length === 0) ||
                                                        (pickerTab === "extra" && pickerExtras.length === 0)) && (
                                                        <li className="cm-picker-empty">
                                                            Nothing found. Try a different name.
                                                        </li>
                                                    )}
                                                </ul>

                                                <button
                                                    type="button"
                                                    className="cm-picker-done"
                                                    onClick={() => {
                                                        setPickerOpen(false);
                                                        setPickerQuery("");
                                                    }}
                                                >
                                                    Done adding
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* BILL SUMMARY */}
                                    <div className="cm-bill">
                                        <div>
                                            <span>Food subtotal</span>
                                            <b>{money(foodTotal)}</b>
                                        </div>

                                        {extraTotal > 0 && (
                                            <div>
                                                <span>Extra items subtotal</span>
                                                <b>{money(extraTotal)}</b>
                                            </div>
                                        )}

                                        <div className="cm-bill-note">
                                            <span>Taxes and charges</span>

                                            <small>
                                                As applicable at the restaurant
                                            </small>
                                        </div>

                                        <div className="grand">
                                            <span>Estimated total</span>
                                            <b>{money(totalAmount)}</b>
                                        </div>
                                    </div>

                                    {/* CUSTOMER DETAILS */}
                                    <div className="cm-details">
                                        <div className="cm-details-heading">
                                            <span className="cm-overline">
                                                Your details
                                            </span>

                                            <h3>Who are we serving?</h3>

                                            <p>
                                                Our staff will use these to
                                                identify your order.
                                            </p>
                                        </div>

                                        <label htmlFor="cm-name">
                                            Your name
                                        </label>

                                        <input
                                            id="cm-name"
                                            type="text"
                                            value={customerName}
                                            onChange={(event) =>
                                                setCustomerName(event.target.value)
                                            }
                                            placeholder="Enter your name"
                                            autoComplete="name"
                                            maxLength={255}
                                            required
                                        />

                                        <label htmlFor="cm-phone">
                                            Mobile number
                                        </label>

                                        <input
                                            id="cm-phone"
                                            type="tel"
                                            inputMode="numeric"
                                            value={customerPhone}
                                            onChange={(event) =>
                                                setCustomerPhone(event.target.value)
                                            }
                                            placeholder="Enter mobile number"
                                            autoComplete="tel"
                                            maxLength={15}
                                            required
                                        />

                                        {/* SPECIAL INSTRUCTIONS */}
                                        <label htmlFor="cm-instructions">
                                            Special instructions (optional)
                                        </label>

                                        <textarea
                                            id="cm-instructions"
                                            className="cm-instructions"
                                            value={specialInstructions}
                                            onChange={(event) =>
                                                setSpecialInstructions(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="E.g. Less spicy, no onion, extra crispy..."
                                            maxLength={1000}
                                            rows={3}
                                        />

                                        <small className="cm-instructions-hint">
                                            Let our kitchen know about your preferences.
                                        </small>

                                        {formError && (
                                            <p
                                                className="cm-form-error"
                                                role="alert"
                                            >
                                                <AlertCircle size={16} />
                                                {formError}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>

                        {totalItems > 0 && (
                            <div className="cm-sheet-foot">
                                <button
                                    type="submit"
                                    className="cm-place"
                                    disabled={placing}
                                >
                                    {placing ? (
                                        <>
                                            <span className="cm-button-spinner" />
                                            Placing your order...
                                        </>
                                    ) : (
                                        <>
                                            Place order

                                            <span>
                                                {money(totalAmount)}
                                                <ArrowRight size={18} />
                                            </span>
                                        </>
                                    )}
                                </button>

                                <small>
                                    <ReceiptText size={13} />
                                    You'll be able to track your order live.
                                </small>
                            </div>
                        )}
                    </form>
                </div>
            )}
        </div>
    );
}

export default CustomerMenu;