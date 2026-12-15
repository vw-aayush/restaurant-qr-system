import { useState } from "react";
import toast from "react-hot-toast";
import api, { errorMessage } from "../services/api";
import "./css/Shared.css";

// Add / edit a restaurant table.
// Assumes REST endpoints: POST /tables and PUT /tables/:id
// with fields: table_number, table_name, status
function TableForm({ table, onClose, onSaved }) {
    const [form, setForm] = useState({
        table_number: table?.table_number ?? "",
        table_name: table?.table_name ?? "",
        status: table ? Boolean(table.status) : true,
    });
    const [saving, setSaving] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (saving) return;

        const payload = {
            table_number: String(form.table_number).trim(),
            table_name: form.table_name.trim(),
            status: form.status ? 1 : 0,
        };

        try {
            setSaving(true);
            if (table) {
                await api.put(`/tables/${table.id}`, payload);
                toast.success("Table updated");
            } else {
                await api.post("/tables", payload);
                toast.success("Table created");
            }
            onSaved();
        } catch (err) {
            const first = err.response?.data?.errors && Object.values(err.response.data.errors)[0]?.[0];
            toast.error(first || errorMessage(err, "Unable to save table."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <form className="modal-box" onSubmit={submit}>
                <h3>{table ? "Edit Table" : "Add New Table"}</h3>
                <p>Each table gets its own QR code that opens the digital menu.</p>

                <div className="modal-field">
                    <label htmlFor="tf-number">Table number</label>
                    <input
                        id="tf-number"
                        value={form.table_number}
                        onChange={(e) => setForm({ ...form, table_number: e.target.value })}
                        placeholder="e.g. T-01"
                        required
                        autoFocus
                    />
                </div>

                <div className="modal-field">
                    <label htmlFor="tf-name">Table name</label>
                    <input
                        id="tf-name"
                        value={form.table_name}
                        onChange={(e) => setForm({ ...form, table_name: e.target.value })}
                        placeholder="e.g. Window Seat"
                        required
                    />
                </div>

                <label className="modal-check">
                    <input
                        type="checkbox"
                        checked={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.checked })}
                    />
                    Active (customers can order from this table)
                </label>

                <div className="modal-actions">
                    <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? "Saving..." : table ? "Update Table" : "Create Table"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default TableForm;
