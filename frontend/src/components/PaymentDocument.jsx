import { formatMoney, formatDateTime } from "../utils/paymentFormat";
import "./css/PaymentDocument.css";

// Printable bill / receipt layout (used on screen and in the print window)
function PaymentDocument({ doc }) {
    if (!doc) return null;

    return (
        <div className="pd-doc">
            <div className="pd-head">
                <h2>{doc.restaurant}</h2>
                <h3>{doc.heading}</h3>
                <p>
                    {doc.numberLabel}: <strong>{doc.number}</strong>
                </p>
            </div>

            <div className="pd-info">
                {doc.info.map((row) => (
                    <div key={row.label}>
                        <span>{row.label}</span>
                        <strong>{row.value}</strong>
                    </div>
                ))}
            </div>

            {doc.orders.map((order) => (
                <section className="pd-order" key={order.id}>
                    <div className="pd-order-head">
                        <strong>Order #{order.id}</strong>
                        <span>
                            {order.customer} · {formatDateTime(order.createdAt)}
                        </span>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th className="r">Qty</th>
                                <th className="r">Price</th>
                                <th className="r">Amount</th>
                            </tr>
                        </thead>

                        <tbody>
                            {order.items.length === 0 ? (
                                <tr>
                                    <td colSpan="4">No items</td>
                                </tr>
                            ) : (
                                order.items.map((item, index) => (
                                    <tr key={index}>
                                        <td>{item.name}</td>
                                        <td className="r">{item.quantity}</td>
                                        <td className="r">
                                            {formatMoney(item.price)}
                                        </td>
                                        <td className="r">
                                            {formatMoney(item.subtotal)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>

                    <div className="pd-order-total">
                        <span>Order Total</span>
                        <strong>{formatMoney(order.amount)}</strong>
                    </div>
                </section>
            ))}

            <div className="pd-summary">
                {doc.summary.map((row) => (
                    <div key={row.label}>
                        <span>{row.label}</span>
                        <strong>
                            {row.money ? formatMoney(row.value) : row.value}
                        </strong>
                    </div>
                ))}

                <div className="pd-grand">
                    <span>{doc.total.label}</span>
                    <strong>{formatMoney(doc.total.value)}</strong>
                </div>
            </div>

            <p className="pd-note">{doc.note}</p>
        </div>
    );
}

export default PaymentDocument;
