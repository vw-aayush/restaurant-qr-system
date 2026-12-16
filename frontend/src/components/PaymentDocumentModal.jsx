import { useState } from "react";
import toast from "react-hot-toast";
import { Printer, Download, X } from "lucide-react";

import PaymentDocument from "./PaymentDocument";
import { printDocument, downloadDocumentPdf } from "../utils/paymentDocument";
import "./css/PaymentDocument.css";

// Bill / receipt popup with Print and Download buttons
function PaymentDocumentModal({ title, subtitle, doc, loading, onClose }) {
    const [downloading, setDownloading] = useState(false);

    const handlePrint = () => {
        if (!doc) return;

        if (!printDocument(doc)) {
            toast.error("Please allow pop-ups to print.");
        }
    };

    const handleDownload = async () => {
        if (!doc || downloading) return;

        try {
            setDownloading(true);
            await downloadDocumentPdf(doc);
            toast.success("PDF downloaded successfully!");
        } catch (error) {
            console.error("PDF download error:", error);
            toast.error("Unable to download PDF.");
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="pd-modal-overlay" onClick={onClose}>
            <div className="pd-modal" onClick={(e) => e.stopPropagation()}>
                <div className="pd-modal-header">
                    <div>
                        <h3>{title}</h3>
                        {subtitle && <p>{subtitle}</p>}
                    </div>

                    <button type="button" onClick={onClose} aria-label="Close">
                        <X size={18} />
                    </button>
                </div>

                <div className="pd-modal-actions">
                    <button
                        type="button"
                        className="pd-print"
                        onClick={handlePrint}
                        disabled={loading || !doc}
                    >
                        <Printer size={16} />
                        Print
                    </button>

                    <button
                        type="button"
                        className="pd-download"
                        onClick={handleDownload}
                        disabled={loading || !doc || downloading}
                    >
                        <Download size={16} />
                        {downloading ? "Preparing..." : "Download PDF"}
                    </button>
                </div>

                {loading ? (
                    <div className="pd-modal-loading">Loading document...</div>
                ) : (
                    <PaymentDocument doc={doc} />
                )}
            </div>
        </div>
    );
}

export default PaymentDocumentModal;
