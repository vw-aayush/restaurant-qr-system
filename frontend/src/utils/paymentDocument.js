import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import PaymentDocument from "../components/PaymentDocument";
import documentCss from "../components/css/PaymentDocument.css?raw";
import { formatDateTime } from "./paymentFormat";

/* ---------------------------------------------
   Helpers
--------------------------------------------- */

const tableText = (table = {}) =>
    table.table_name
        ? `${table.table_number} (${table.table_name})`
        : table.table_number || "-";

const mapItems = (order) => [
    ...(order.items || []).map((item) => ({
        name: item.item_name || item.name || "Item",
        price: item.price,
        quantity: item.quantity,
        subtotal:
            item.subtotal ?? Number(item.price || 0) * Number(item.quantity || 0),
    })),
    ...(order.extra_items || order.extraItems || []).map((item) => ({
        name: `${item.item_name || item.name || "Extra"} (Extra)`,
        price: item.price,
        quantity: item.quantity,
        subtotal:
            item.subtotal ?? Number(item.price || 0) * Number(item.quantity || 0),
    })),
];

/* ---------------------------------------------
   Normalize API data -> one common document
--------------------------------------------- */

// Data of GET /admin/payments/session/{id}/bill
export function normalizeBill(data = {}) {
    const session = data.session || {};
    const orders = data.orders || [];

    return {
        kind: "bill",
        restaurant: data.restaurant?.name || "Restaurant",
        heading: "COMBINED BILL",
        numberLabel: "Session No.",
        number: session.session_number || `#${session.id || ""}`,
        info: [
            { label: "Table", value: tableText(data.table) },
            { label: "Session", value: session.session_number || "-" },
            {
                label: "Bill Generated",
                value: formatDateTime(session.bill_generated_at || new Date()),
            },
            { label: "Payment Status", value: "Pending" },
        ],
        orders: orders.map((order) => ({
            id: order.id,
            customer: order.customer_name || "Guest",
            createdAt: order.created_at,
            amount: order.total_amount,
            items: mapItems(order),
        })),
        summary: [
            {
                label: "Total Orders",
                value: data.total_orders ?? orders.length,
            },
        ],
        total: { label: "Total Bill Amount", value: data.bill_amount },
        note: "Please pay the bill amount to the staff member. Thank you!",
    };
}

// Data of GET /admin/payments/{id}/receipt
export function normalizeReceipt(data = {}) {
    const receipt = data.receipt || {};
    const summary = data.summary || {};
    const orders = data.orders || [];

    const billAmount = Number(summary.bill_amount || 0);
    const tipAmount = Number(summary.tip_amount || 0);

    return {
        kind: "receipt",
        restaurant: data.restaurant?.name || "Restaurant",
        heading: "PAYMENT RECEIPT",
        numberLabel: "Receipt No.",
        number: receipt.receipt_number || "-",
        info: [
            { label: "Table", value: tableText(data.table) },
            { label: "Session", value: data.session?.session_number || "-" },
            { label: "Paid At", value: formatDateTime(receipt.paid_at) },
            { label: "Received By", value: data.received_by?.name || "-" },
            {
                label: "Payment Method",
                value: (receipt.payment_method || "cash").toUpperCase(),
            },
            { label: "Payment Status", value: "Paid" },
        ],
        orders: orders.map((order) => ({
            id: order.order_id,
            customer: order.customer_name || "Guest",
            createdAt: order.created_at,
            amount: order.order_amount,
            items: mapItems(order),
        })),
        summary: [
            { label: "Bill Amount", value: billAmount, money: true },
            { label: "Staff Tip", value: tipAmount, money: true },
            {
                label: "Cash Received",
                value: Number(summary.cash_received || 0),
                money: true,
            },
            {
                label: "Change Returned",
                value: Number(summary.change_returned || 0),
                money: true,
            },
        ],
        total: { label: "Total Paid", value: billAmount + tipAmount },
        note: "Thank you for dining with us. Please visit again!",
    };
}

/* ---------------------------------------------
   PRINT (opens a clean print window)
--------------------------------------------- */

const escapeHtml = (text) =>
    String(text).replace(
        /[&<>"']/g,
        (char) =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
            })[char]
    );

// Returns false when the browser blocked the print window
export function printDocument(doc) {
    const markup = renderToStaticMarkup(createElement(PaymentDocument, { doc }));

    const printWindow = window.open("", "_blank", "width=900,height=700");

    if (!printWindow) return false;

    printWindow.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(doc.heading)} - ${escapeHtml(doc.number)}</title>
<style>
${documentCss}
body { margin: 0; background: #fff; }
@page { size: A4; margin: 12mm; }
</style>
</head>
<body>${markup}</body>
</html>`);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
        printWindow.print();
    }, 350);

    return true;
}

/* ---------------------------------------------
   DOWNLOAD (real PDF file)
--------------------------------------------- */

// jsPDF standard fonts do not include the rupee sign, so "Rs." is used
const rs = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export async function downloadDocumentPdf(doc) {
    const [{ jsPDF }, autoTableModule] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
    ]);

    const autoTable = autoTableModule.default;

    const pdf = new jsPDF({ unit: "pt", format: "a4" });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 40;

    let y = 54;

    const ensureSpace = (needed) => {
        if (y + needed > pageHeight - 50) {
            pdf.addPage();
            y = 50;
        }
    };

    // HEADER
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(20);
    pdf.text(String(doc.restaurant), pageWidth / 2, y, { align: "center" });

    y += 22;
    pdf.setFontSize(12);
    pdf.text(doc.heading, pageWidth / 2, y, { align: "center" });

    y += 17;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text(`${doc.numberLabel}: ${doc.number}`, pageWidth / 2, y, {
        align: "center",
    });

    y += 14;
    pdf.setLineDashPattern([3, 3], 0);
    pdf.line(margin, y, pageWidth - margin, y);
    pdf.setLineDashPattern([], 0);

    y += 14;

    // INFO (two pairs per row)
    const infoRows = [];

    for (let i = 0; i < doc.info.length; i += 2) {
        const left = doc.info[i];
        const right = doc.info[i + 1];

        infoRows.push([
            `${left.label}:`,
            String(left.value),
            right ? `${right.label}:` : "",
            right ? String(right.value) : "",
        ]);
    }

    autoTable(pdf, {
        startY: y,
        body: infoRows,
        theme: "plain",
        margin: { left: margin, right: margin },
        styles: { fontSize: 10, cellPadding: 3 },
        columnStyles: {
            0: { textColor: [100, 116, 139], cellWidth: 85 },
            1: { fontStyle: "bold" },
            2: { textColor: [100, 116, 139], cellWidth: 85 },
            3: { fontStyle: "bold" },
        },
    });

    y = pdf.lastAutoTable.finalY + 18;

    // ORDERS
    doc.orders.forEach((order) => {
        ensureSpace(90);

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.text(`Order #${order.id}  -  ${order.customer}`, margin, y);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(100, 116, 139);
        pdf.text(formatDateTime(order.createdAt), pageWidth - margin, y, {
            align: "right",
        });
        pdf.setTextColor(0, 0, 0);

        autoTable(pdf, {
            startY: y + 6,
            head: [["Item", "Qty", "Price", "Amount"]],
            body:
                order.items.length > 0
                    ? order.items.map((item) => [
                          item.name,
                          String(item.quantity),
                          rs(item.price),
                          rs(item.subtotal),
                      ])
                    : [["No items", "", "", ""]],
            foot: [
                [
                    {
                        content: "Order Total",
                        colSpan: 3,
                        styles: { halign: "right" },
                    },
                    rs(order.amount),
                ],
            ],
            theme: "grid",
            margin: { left: margin, right: margin },
            styles: { fontSize: 9.5, cellPadding: 5 },
            headStyles: { fillColor: [30, 41, 59] },
            footStyles: {
                fillColor: [241, 245, 249],
                textColor: [20, 20, 20],
                fontStyle: "bold",
            },
            columnStyles: {
                1: { halign: "right", cellWidth: 45 },
                2: { halign: "right", cellWidth: 90 },
                3: { halign: "right", cellWidth: 95 },
            },
        });

        y = pdf.lastAutoTable.finalY + 20;
    });

    // SUMMARY
    ensureSpace(130);

    autoTable(pdf, {
        startY: y,
        body: [
            ...doc.summary.map((row) => [
                row.label,
                row.money ? rs(row.value) : String(row.value),
            ]),
            [
                {
                    content: doc.total.label,
                    styles: { fontStyle: "bold", fontSize: 12 },
                },
                {
                    content: rs(doc.total.value),
                    styles: { fontStyle: "bold", fontSize: 12 },
                },
            ],
        ],
        theme: "plain",
        tableWidth: 270,
        margin: { left: pageWidth - margin - 270, right: margin },
        styles: { fontSize: 10.5, cellPadding: 4 },
        columnStyles: { 1: { halign: "right" } },
    });

    y = pdf.lastAutoTable.finalY + 30;

    // NOTE
    ensureSpace(30);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(100, 116, 139);
    pdf.text(doc.note, pageWidth / 2, y, { align: "center" });

    const fileName = `${doc.kind}-${doc.number}`.replace(/[^a-zA-Z0-9-_]+/g, "_");

    pdf.save(`${fileName}.pdf`);
}
