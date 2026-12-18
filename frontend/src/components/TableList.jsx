
import {
    Pencil,
    Trash2,
    QrCode,
    Download,
    Printer,
    RefreshCw,
} from "lucide-react";

function formatDate(date) {
    if (!date) return "Never";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function TableList({
    tables,
    onEdit,
    onDelete,
    onViewQR,
    onDownloadQR,
    onPrintQR,
    onRegenerateQR,
}) {
    if (tables.length === 0) {
        return (
            <div className="empty-state">
                <QrCode size={40} />
                <h3>No Tables Found</h3>
                <p>Add your first restaurant table.</p>
            </div>
        );
    }

    return (
        <div className="table-wrapper">
            <table className="data-table">
                <thead>
                    <tr>
                        <th>TABLE</th>
                        <th>TABLE NAME</th>
                        <th>QR TOKEN</th>
                        <th>QR CREATED</th>
                        <th>LAST REGENERATED</th>
                        <th>STATUS</th>
                        <th>ACTIONS</th>
                    </tr>
                </thead>

                <tbody>
                    {tables.map((table) => (
                        <tr key={table.id}>
                            <td>
                                <strong>{table.table_number}</strong>
                            </td>

                            <td>{table.table_name}</td>

                            <td>
                                <span className="token-text">
                                    {table.qr_token?.slice(0, 12)}...
                                </span>
                            </td>

                            <td>
                                {formatDate(table.qr_created_at || table.created_at)}
                            </td>

                            <td>
                                {formatDate(table.qr_regenerated_at)}
                            </td>

                            <td>
                                <span
                                    className={
                                        table.status
                                            ? "status-active"
                                            : "status-inactive"
                                    }
                                >
                                    {table.status ? "Active" : "Inactive"}
                                </span>
                            </td>

                            <td>
                                <div className="action-buttons">
                                    <button
                                        title="View QR"
                                        onClick={() => onViewQR(table)}
                                    >
                                        <QrCode size={17} />
                                    </button>

                                    <button
                                        title="Download QR"
                                        onClick={() => onDownloadQR(table.id)}
                                    >
                                        <Download size={17} />
                                    </button>

                                    <button
                                        title="Print QR"
                                        onClick={() => onPrintQR(table)}
                                    >
                                        <Printer size={17} />
                                    </button>

                                    <button
                                        title="Regenerate QR"
                                        onClick={() => onRegenerateQR(table)}
                                    >
                                        <RefreshCw size={17} />
                                    </button>

                                    <button
                                        title="Edit"
                                        onClick={() => onEdit(table)}
                                    >
                                        <Pencil size={17} />
                                    </button>

                                    <button
                                        title="Delete"
                                        className="delete-button"
                                        onClick={() => onDelete(table.id)}
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default TableList;
