import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import { Bike, Check, BellRing } from "lucide-react";
import { tableLabel, money, timeAgo, isToday } from "../utils/orders";
import "./css/ReadyOrders.css";

export default function ReadyOrders() {
    const { orders = [], loading, error, updateStatus } = useOutletContext();
    const [busyId, setBusyId] = useState(null);

    // oldest first, so the longest-waiting order goes out first
    const ready = orders.filter((o) => o.status === "ready").reverse();
    const doneToday = orders.filter(
        (o) => o.status === "completed" && isToday(o.updated_at || o.created_at)
    ).length;

    const deliver = async (id) => {
        setBusyId(id);
        if (await updateStatus(id, "completed")) toast.success(`Order #${id} delivered`);
        setBusyId(null);
    };

    return (
        <section className="ro">
            <div className="ro-head">
                <h3><BellRing size={20} /> Available orders ({ready.length})</h3>
                <span>{doneToday} completed today</span>
            </div>

            {error && <p className="ro-empty">Cannot load orders. Check that the server is running.</p>}
            {!error && !ready.length && (
                <p className="ro-empty">
                    {loading ? "Loading orders…" : "No ready orders. They appear here when the kitchen marks them Ready."}
                </p>
            )}

            <div className="ro-grid">
                {ready.map((o) => (
                    <article className="ro-ticket" key={o.id}>
                        <div className="ro-table">
                            <small>Table</small>
                            <strong>{tableLabel(o)}</strong>
                        </div>
                        <div className="ro-meta">
                            <b>#{o.id} {o.customer_name || ""}</b>
                            <span>{timeAgo(o.created_at)}</span>
                        </div>
                        <ul>
                            {(o.items || []).map((i, n) => (
                                <li key={i.id || n}>
                                    {i.quantity} × {i.food_item?.name || i.food_name || i.item_name || i.name || "Item"}
                                </li>
                            ))}
                        </ul>
                        <div className="ro-foot">
                            <b>{money(o.total_amount)}</b>
                            <button type="button" disabled={busyId !== null} onClick={() => deliver(o.id)}>
                                {busyId === o.id ? <Bike size={18} /> : <Check size={18} />}
                                {busyId === o.id ? "Saving…" : "Delivered"}
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
