import { STATUS } from "../utils/orders";
import "./css/Shared.css";

function StatusBadge({ status }) {
    const info = STATUS[status] || { label: status || "Unknown" };
    return <span className={`status-badge ${status}`}>{info.label}</span>;
}

export default StatusBadge;
