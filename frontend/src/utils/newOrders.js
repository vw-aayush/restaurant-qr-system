import { store } from "./storage";

const KEY = "restroqr:last-order-id";

// Chhello joyelo order ID yaad rakhe, etle juna order no message fari na aave
export function findNewOrders(orders, lastId) {
    const seen = lastId ?? store.get(KEY);
    const maxId = Math.max(seen ?? 0, ...orders.map((o) => Number(o.id)));
    store.set(KEY, maxId);

    // Pehli vaar (kai save nathi) koi message nahi
    const fresh =
        seen === null
            ? []
            : orders.filter((o) => Number(o.id) > seen && o.status === "pending");

    return { fresh, lastId: maxId };
}
