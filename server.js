// server.js
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

const PRODUCTS_FILE = path.join(__dirname, "products.json");
const INVOICES_FILE = path.join(__dirname, "invoices.json");

// Middleware
app.use(express.json());
app.use(express.static(__dirname)); // Serve static files

// Helper functions
function readData(file) {
    if (!fs.existsSync(file)) return [];
    const data = fs.readFileSync(file, "utf8");
    return data ? JSON.parse(data) : [];
}

function writeData(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

// Default Business Info
const BILL_FROM = {
    name: "ABC Traders Pvt. Ltd.",
    address: "123 Business Lane, Jaipur, India",
    phone: "+91-9876543210",
    email: "info@abctraders.com"
};

// ----------------- PRODUCTS -----------------

// Get all products
app.get("/api/products", (req, res) => {
    res.json(readData(PRODUCTS_FILE));
});

// Add new product
app.post("/api/products", (req, res) => {
    const products = readData(PRODUCTS_FILE);
    const newProduct = {
        id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
        ...req.body
    };
    products.push(newProduct);
    writeData(PRODUCTS_FILE, products);
    res.status(201).json(newProduct);
});

// Update an existing product
app.put("/api/products/:id", (req, res) => {
    let products = readData(PRODUCTS_FILE);
    const id = parseInt(req.params.id);
    const productIndex = products.findIndex(p => p.id === id);

    if (productIndex === -1) {
        return res.status(404).json({ error: "Product not found" });
    }

    products[productIndex] = { ...products[productIndex], ...req.body, id };
    writeData(PRODUCTS_FILE, products);
    res.json(products[productIndex]);
});

// Delete a product
app.delete("/api/products/:id", (req, res) => {
    let products = readData(PRODUCTS_FILE);
    const id = parseInt(req.params.id);
    if (!products.some(p => p.id === id)) return res.status(404).json({ error: "Product not found" });

    products = products.filter(p => p.id !== id);
    writeData(PRODUCTS_FILE, products);
    res.json({ message: "Product deleted successfully" });
});

// ----------------- INVOICES -----------------

// Get all invoices
app.get("/api/invoices", (req, res) => {
    res.json(readData(INVOICES_FILE));
});

// Get a single invoice by ID
app.get("/api/invoices/:id", (req, res) => {
    const invoices = readData(INVOICES_FILE);
    const invoice = invoices.find(inv => inv.id === parseInt(req.params.id));
    if (invoice) {
        res.json(invoice);
    } else {
        res.status(404).json({ error: "Invoice not found" });
    }
});

app.post("/api/invoices", (req, res) => {
    const { customerName, customerAddress, customerPhone, customerEmail, gstType, gstRate, items, referenceNo, issueDate, dueDate } = req.body;

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
    const gstPercent = parseFloat(gstRate) || 0;
    const gstAmount = subtotal * (gstPercent / 100);
    const total = subtotal + gstAmount;

    let invoices = readData(INVOICES_FILE);

    const newInvoice = {
        id: invoices.length > 0 ? Math.max(...invoices.map(inv => inv.id)) + 1 : 1,
        invoiceNumber: `INV/2025/${String(invoices.length + 1).padStart(4, "0")}`,
        referenceNo: referenceNo || "",
        issueDate: issueDate || new Date().toISOString().split("T")[0],
        dueDate: dueDate || "",
        customerName,
        customerAddress,
        customerPhone,
        customerEmail,
        gstType: gstType || "CGST+SGST",
        gstRate: gstPercent,
        items,
        subtotal,
        gstAmount,
        total,
        billFrom: BILL_FROM,
        createdAt: new Date().toISOString()
    };

    invoices.push(newInvoice);
    writeData(INVOICES_FILE, invoices);

    res.json({ message: "Invoice created successfully", invoice: newInvoice });
});

app.delete("/api/invoices/:id", (req, res) => {
    let invoices = readData(INVOICES_FILE);
    const id = parseInt(req.params.id);
    if (!invoices.some(inv => inv.id === id)) return res.status(404).json({ error: "Invoice not found" });

    invoices = invoices.filter(inv => inv.id !== id);
    writeData(INVOICES_FILE, invoices);
    res.json({ message: "Invoice deleted successfully" });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});