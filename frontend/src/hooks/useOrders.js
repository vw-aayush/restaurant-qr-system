import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import api, { errorMessage } from "../services/api";
import usePolling from "./usePolling";

// Loads all orders, keeps them fresh, and exposes a status updater.
// Used by the admin layout and the kitchen display.
export default function useOrders(intervalMs = 10000) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);

    const refresh = useCallback(async () => {
        try {
            const response = await api.get("/admin/orders");
            const data = response.data?.data ?? response.data ?? [];
            const list = Array.isArray(data) ? data : [];
            // newest first
            list.sort((a, b) => Number(b.id) - Number(a.id));
            setOrders(list);
            setError(false);
            setLastUpdated(new Date());
        } catch (err) {
            console.error("Error fetching orders:", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    usePolling(refresh, intervalMs);

    // Change an order's status. `extra` can carry estimated_preparation_minutes.
    const updateStatus = useCallback(
        async (orderId, status, extra = {}) => {
            try {
                await api.put(`/admin/orders/${orderId}/status`, { status, ...extra });
                await refresh();
                return true;
            } catch (err) {
                console.error(err);
                toast.error(errorMessage(err, "Unable to update order status."));
                return false;
            }
        },
        [refresh]
    );

    return { orders, loading, error, lastUpdated, refresh, updateStatus };
}
