
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
    Plus,
    Armchair,
    CheckCircle,
    XCircle,
    Copy,
    X,
    QrCode,
    ExternalLink,
    Download,
    Printer,
    RefreshCw,
} from "lucide-react";

import api, { API_URL, errorMessage } from "../services/api";
import TableList from "../components/TableList";
import TableForm from "../components/TableForm";
import ConfirmDialog from "../components/ConfirmDialog";

function formatDate(date) {
    if (!date) return "Never";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Never";

    return parsedDate.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function TablesPage() {
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [formTable, setFormTable] = useState(undefined);
    const [selectedTable, setSelectedTable] = useState(null);

    const [qrImageUrl, setQrImageUrl] = useState(null);
    const [qrLoading, setQrLoading] = useState(false);

    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const [toRegenerate, setToRegenerate] = useState(null);
    const [regenerating, setRegenerating] = useState(false);

    // Fetch Tables
    const fetchTables = useCallback(async () => {
        try {
            const response = await api.get("/tables");
            setTables(response.data.data || []);
        } catch (error) {
            toast.error(errorMessage(error, "Unable to load tables"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTables();
    }, [fetchTables]);

    // Refresh Tables
    const handleRefresh = async () => {
        if (refreshing) return;

        try {
            setRefreshing(true);
            await fetchTables();
            toast.success("Tables refreshed successfully!");
        } finally {
            setRefreshing(false);
        }
    };

    // Load QR image through API
    useEffect(() => {
        if (!selectedTable) {
            setQrImageUrl(null);
            setQrLoading(false);
            return;
        }

        let cancelled = false;
        let objectUrl = null;

        const loadQR = async () => {
            try {
                setQrLoading(true);
                setQrImageUrl(null);

                const response = await api.get(
                    `/tables/${selectedTable.id}/qr`,
                    { responseType: "blob" }
                );

                objectUrl = window.URL.createObjectURL(response.data);

                if (!cancelled) {
                    setQrImageUrl(objectUrl);
                } else {
                    window.URL.revokeObjectURL(objectUrl);
                }
            } catch (error) {
                if (!cancelled) {
                    toast.error(
                        errorMessage(error, "Unable to load QR code")
                    );
                }
            } finally {
                if (!cancelled) {
                    setQrLoading(false);
                }
            }
        };

        loadQR();

        return () => {
            cancelled = true;

            if (objectUrl) {
                window.URL.revokeObjectURL(objectUrl);
            }
        };
    }, [selectedTable]);

    // Delete Table
    const confirmDelete = async () => {
        if (!toDelete) return;

        try {
            setDeleting(true);

            await api.delete(`/tables/${toDelete.id}`);

            toast.success("Table deleted successfully!");

            if (selectedTable?.id === toDelete.id) {
                setSelectedTable(null);
            }

            setToDelete(null);

            await fetchTables();
        } catch (error) {
            toast.error(errorMessage(error, "Unable to delete table"));
        } finally {
            setDeleting(false);
        }
    };

    // Regenerate QR Code
    const confirmRegenerate = async () => {
        if (!toRegenerate) return;

        try {
            setRegenerating(true);

            const response = await api.post(
                `/tables/${toRegenerate.id}/qr/regenerate`
            );

            toast.success(
                "Your QR Code has been regenerated successfully!"
            );

            if (selectedTable?.id === toRegenerate.id) {
                setSelectedTable(response.data.data);
            }

            setToRegenerate(null);

            await fetchTables();
        } catch (error) {
            toast.error(
                errorMessage(error, "Unable to regenerate QR code")
            );
        } finally {
            setRegenerating(false);
        }
    };

    // Download QR
    const downloadQR = async (id) => {
        try {
            const response = await api.get(
                `/tables/${id}/qr/download`,
                { responseType: "blob" }
            );

            const url = window.URL.createObjectURL(response.data);
            const link = document.createElement("a");

            link.href = url;
            link.download = `table-${id}-qr.svg`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(url);

            toast.success("QR downloaded successfully!");
        } catch (error) {
            toast.error("QR download failed");
            console.error(error);
        }
    };

    // View QR
    const viewQR = (table) => {
        setSelectedTable(table);
    };

    // Open QR in New Tab
    const openQRInNewTab = (table) => {
        const qrUrl = `${API_URL}/api/tables/${table.id}/qr`;

        window.open(
            qrUrl,
            "_blank",
            "noopener,noreferrer"
        );
    };

    // Copy QR Token
    const copyToken = async (token) => {
        if (!token) {
            toast.error("QR Token not found");
            return;
        }

        try {
            await navigator.clipboard.writeText(token);
            toast.success("QR Token copied successfully!");
        } catch (error) {
            toast.error("Unable to copy QR Token");
        }
    };

    // Print QR
    const printQR = async (table) => {
        const printWindow = window.open(
            "",
            "_blank",
            "width=600,height=700"
        );

        if (!printWindow) {
            toast.error("Please allow pop-ups to print QR code.");
            return;
        }

        let qrObjectUrl = null;

        try {
            const response = await api.get(
                `/tables/${table.id}/qr`,
                { responseType: "blob" }
            );

            qrObjectUrl = window.URL.createObjectURL(response.data);

            printWindow.document.open();

            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                    <head>
                        <title>Restaurant QR Code</title>
                    </head>
                    <body>
                        <main>
                            <h1>Restaurant Menu</h1>
                            <h2 id="table-name"></h2>
                            <p id="table-number"></p>
                            <img
                                id="qr-image"
                                alt="Restaurant Table QR Code"
                            />
                            <p>Scan to View Menu & Place Order</p>
                        </main>
                    </body>
                </html>
            `);

            printWindow.document.close();

            printWindow.document.getElementById("table-name").textContent =
                table.table_name;

            printWindow.document.getElementById("table-number").textContent =
                table.table_number;

            const qrImage =
                printWindow.document.getElementById("qr-image");

            qrImage.onload = () => {
                printWindow.focus();
                printWindow.print();
            };

            qrImage.onerror = () => {
                toast.error("Unable to load QR code.");
                printWindow.close();
            };

            qrImage.src = qrObjectUrl;

            printWindow.onafterprint = () => {
                window.URL.revokeObjectURL(qrObjectUrl);
            };
        } catch (error) {
            console.error("Print QR Error:", error);

            toast.error("Unable to generate QR for printing.");

            if (qrObjectUrl) {
                window.URL.revokeObjectURL(qrObjectUrl);
            }

            printWindow.close();
        }
    };

    // Table Statistics
    const total = tables.length;

    const active = tables.filter(
        (table) => Boolean(table.status)
    ).length;

    return (
        <>
            {/* Page Heading */}
            <div className="page-heading">
                <div>
                    <h1>Restaurant Tables</h1>
                    <p>Manage tables and their unique QR codes.</p>
                </div>

                <div className="page-heading-actions">

                    {/* Refresh Button */}
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "refresh-spin" : ""}
                        />

                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>

                    {/* Add New Table */}
                    <button
                        className="primary-button"
                        onClick={() => setFormTable(null)}
                    >
                        <Plus size={17} />
                        Add New Table
                    </button>

                </div>
            </div>

            {/* Statistics */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon stat-icon-purple">
                        <Armchair size={22} />
                    </div>

                    <div>
                        <span>Total Tables</span>
                        <h2>{total}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon stat-icon-green">
                        <CheckCircle size={22} />
                    </div>

                    <div>
                        <span>Active Tables</span>
                        <h2>{active}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon stat-icon-red">
                        <XCircle size={22} />
                    </div>

                    <div>
                        <span>Inactive Tables</span>
                        <h2>{total - active}</h2>
                    </div>
                </div>
            </div>

            {/* Tables List */}
            <section className="table-card">
                <div className="section-heading">
                    <div>
                        <h2>All Restaurant Tables</h2>
                        <p>View and manage your tables.</p>
                    </div>

                    <span className="section-count">
                        {total} {total === 1 ? "table" : "tables"}
                    </span>
                </div>

                {loading ? (
                    <p className="loading-text">Loading tables...</p>
                ) : (
                    <TableList
                        tables={tables}
                        onDelete={(id) =>
                            setToDelete(
                                tables.find((table) => table.id === id)
                            )
                        }
                        onDownloadQR={downloadQR}
                        onViewQR={viewQR}
                        onPrintQR={printQR}
                        onEdit={(table) => setFormTable(table)}
                        onRegenerateQR={(table) => setToRegenerate(table)}
                    />
                )}
            </section>

            {/* QR Details Popup */}
            {selectedTable && (
                <div
                    className="modal-overlay"
                    onClick={() => setSelectedTable(null)}
                >
                    <div
                        className="qr-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="qr-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="qr-modal-header">
                            <div className="qr-modal-heading">
                                <div className="qr-modal-heading-icon">
                                    <QrCode size={21} />
                                </div>

                                <div>
                                    <span className="qr-modal-eyebrow">
                                        TABLE MANAGEMENT
                                    </span>

                                    <h2 id="qr-modal-title">
                                        QR Code Details
                                    </h2>

                                    <p>
                                        {selectedTable.table_number} ·{" "}
                                        {selectedTable.table_name}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="qr-modal-close"
                                onClick={() => setSelectedTable(null)}
                                aria-label="Close QR details"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="qr-modal-body">
                            <div className="qr-preview-panel">
                                <span className="qr-panel-label">
                                    TABLE QR CODE
                                </span>

                                <div className="qr-image-container">
                                    {qrLoading ? (
                                        <div className="qr-loading">
                                            Loading QR code...
                                        </div>
                                    ) : qrImageUrl ? (
                                        <img
                                            src={qrImageUrl}
                                            alt={`QR Code for ${selectedTable.table_number}`}
                                            className="qr-preview-image"
                                        />
                                    ) : (
                                        <div className="qr-loading">
                                            QR code is not available.
                                        </div>
                                    )}
                                </div>

                                <p className="qr-scan-caption">
                                    Scan to view menu and place an order
                                </p>
                            </div>

                            <div className="qr-details-panel">
                                <div className="qr-details-title">
                                    <h3>Table Information</h3>

                                    <span
                                        className={
                                            selectedTable.status
                                                ? "status-active"
                                                : "status-inactive"
                                        }
                                    >
                                        {selectedTable.status
                                            ? "Active"
                                            : "Inactive"}
                                    </span>
                                </div>

                                <div className="qr-detail-item">
                                    <span>Table Number</span>
                                    <strong>
                                        {selectedTable.table_number || "—"}
                                    </strong>
                                </div>

                                <div className="qr-detail-item">
                                    <span>Table Name</span>
                                    <strong>
                                        {selectedTable.table_name || "—"}
                                    </strong>
                                </div>

                                <div className="qr-detail-item">
                                    <span>QR Created</span>
                                    <strong>
                                        {formatDate(
                                            selectedTable.qr_created_at ||
                                                selectedTable.created_at
                                        )}
                                    </strong>
                                </div>

                                <div className="qr-detail-item">
                                    <span>Last Regenerated</span>
                                    <strong>
                                        {formatDate(
                                            selectedTable.qr_regenerated_at
                                        )}
                                    </strong>
                                </div>

                                <div className="qr-token-section">
                                    <span>QR TOKEN</span>

                                    <div className="qr-token-value">
                                        <code>
                                            {selectedTable.qr_token || "—"}
                                        </code>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                copyToken(
                                                    selectedTable.qr_token
                                                )
                                            }
                                            title="Copy QR Token"
                                            disabled={!selectedTable.qr_token}
                                        >
                                            <Copy size={15} />
                                            Copy
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="qr-modal-footer">
                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => openQRInNewTab(selectedTable)}
                            >
                                <ExternalLink size={16} />
                                Open QR
                            </button>

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => downloadQR(selectedTable.id)}
                            >
                                <Download size={16} />
                                Download
                            </button>

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => printQR(selectedTable)}
                            >
                                <Printer size={16} />
                                Print
                            </button>

                            <button
                                type="button"
                                className="primary-button"
                                onClick={() => {
                                    setToRegenerate(selectedTable);
                                }}
                            >
                                <RefreshCw size={16} />
                                Regenerate QR
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Table Form */}
            {formTable !== undefined && (
                <TableForm
                    table={formTable}
                    onClose={() => setFormTable(undefined)}
                    onSaved={() => {
                        setFormTable(undefined);
                        fetchTables();
                    }}
                />
            )}

            {/* Delete Confirmation */}
            <ConfirmDialog
                open={!!toDelete}
                danger
                busy={deleting}
                title="Delete this table?"
                message={`"${toDelete?.table_name || toDelete?.table_number}" and its QR code will be removed. This cannot be undone.`}
                confirmLabel="Delete table"
                cancelLabel="Cancel"
                onConfirm={confirmDelete}
                onCancel={() => setToDelete(null)}
            />

            {/* Regenerate QR Confirmation */}
            <ConfirmDialog
                open={!!toRegenerate}
                danger
                busy={regenerating}
                title="Regenerate QR Code?"
                message={`Are you sure you want to regenerate the QR code for "${toRegenerate?.table_name || toRegenerate?.table_number}"? The old printed QR code will stop working.`}
                confirmLabel="Regenerate QR"
                cancelLabel="Cancel"
                onConfirm={confirmRegenerate}
                onCancel={() => setToRegenerate(null)}
            />
        </>
    );
}

export default TablesPage;
