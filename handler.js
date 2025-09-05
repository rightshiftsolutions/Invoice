// handler.js
document.addEventListener("DOMContentLoaded", () => {
    const path = window.location.pathname;

    if (path.includes("best-sellers.html")) {
        handleProductsPage();
    } else if (path.includes("sale.html")) {
        handleInvoicesPage();
    } else if (path.includes("home.html")) {
        handleBillingPage();
    }
});

// ----------------- PRODUCTS PAGE -----------------
function handleProductsPage() {
    const form = document.getElementById("productForm");
    const table = document.getElementById("productsTable");
    const submitBtn = form.querySelector('button[type="submit"]');
    let products = [];
    let editProductId = null;

    async function loadProducts() {
        const res = await fetch("/api/products");
        products = await res.json();
        table.innerHTML = "";
        products.forEach((p) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${p.id}</td>
                <td>${p.name}</td>
                <td>${p.itemId}</td>
                <td>₹${p.price}</td>
                <td>
                    <button class="btn btn-sm btn-warning" data-edit-id="${p.id}">Edit</button>
                    <button class="btn btn-sm btn-danger" data-delete-id="${p.id}">Delete</button>
                </td>
            `;
            table.appendChild(row);
        });

        // Add event listeners for edit buttons
        document.querySelectorAll("[data-edit-id]").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const id = parseInt(e.target.dataset.editId);
                const productToEdit = products.find(p => p.id === id);
                if (productToEdit) {
                    document.getElementById("itemName").value = productToEdit.name;
                    document.getElementById("itemid").value = productToEdit.itemId;
                    document.getElementById("price").value = productToEdit.price;
                    submitBtn.textContent = "Update Product";
                    editProductId = id;
                }
            });
        });

        // Delete button listeners
        document.querySelectorAll("[data-delete-id]").forEach(btn => {
            btn.addEventListener("click", async (e) => {
                const id = e.target.dataset.deleteId;
                if (confirm("Delete this product?")) {
                    await fetch(`/api/products/${id}`, { method: "DELETE" });
                    loadProducts();
                }
            });
        });
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const newProductData = {
            name: document.getElementById("itemName").value,
            itemId: document.getElementById("itemid").value,
            price: document.getElementById("price").value
        };

        if (editProductId) {
            // Send PUT request to update
            await fetch(`/api/products/${editProductId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newProductData)
            });
            alert("Product updated!");
        } else {
            // Send POST request to add
            await fetch("/api/products", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newProductData)
            });
            alert("Product added!");
        }

        form.reset();
        submitBtn.textContent = "Add Product";
        editProductId = null;
        loadProducts();
    });

    loadProducts();
}

// ----------------- INVOICES PAGE -----------------
function handleInvoicesPage() {
    const list = document.getElementById("invoicesList");

    async function loadInvoices() {
        const res = await fetch("/api/invoices");
        const invoices = await res.json();
        list.innerHTML = "";
        invoices.forEach(inv => {
            const li = document.createElement("li");
            li.className = "list-group-item d-flex justify-content-between align-items-center";
            li.innerHTML = `
                <span>${inv.invoiceNumber} - ${inv.customerName} - ₹${inv.total}</span>
                <button class="btn btn-sm btn-danger" data-id="${inv.id}">Delete</button>
            `;
            list.appendChild(li);
        });

        document.querySelectorAll("[data-id]").forEach(btn => {
            btn.addEventListener("click", async (e) => {
                const id = e.target.dataset.id;
                if (confirm("Delete this invoice?")) {
                    await fetch(`/api/invoices/${id}`, { method: "DELETE" });
                    loadInvoices();
                }
            });
        });
    }

    loadInvoices();
}
// ----------------- BILLING PAGE -----------------
function handleBillingPage() {
    const form = document.getElementById("invoiceForm");

    async function getItemsData() {
        const tableBody = document.getElementById('itemsTableBody');
        const items = [];
        for (const row of tableBody.querySelectorAll('tr')) {
            const inputs = row.querySelectorAll('input');
            const [name, hsn, qty, price] = inputs;
            items.push({
                name: name.value,
                hsn: hsn.value,
                qty: parseInt(qty.value),
                price: parseFloat(price.value)
            });
        }
        return items;
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.disabled = true;

        const invoiceData = {
            invoiceNumber: document.getElementById('invoiceNumber').value,
            referenceNo: document.getElementById('referenceNo').value,
            issueDate: document.getElementById('issueDate').value,
            dueDate: document.getElementById('dueDate').value,
            customerName: document.getElementById('customerName').value,
            customerAddress: document.getElementById('customerAddress').value,
            customerPhone: document.getElementById('customerPhone').value,
            customerEmail: document.getElementById('customerEmail').value,
            gstType: document.getElementById('gstType').value,
            gstRate: document.getElementById('gstRate').value,
            items: await getItemsData()
        };

        try {
            const response = await fetch('/api/invoices', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(invoiceData)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to save invoice');
            }

            const result = await response.json();
            showModal('Invoice created successfully! Redirecting...');

            setTimeout(() => {
                window.location.href = `2.html?id=${result.invoice.id}`;
            }, 1500);

        } catch (error) {
            showModal('Error: ' + error.message);
            submitBtn.disabled = false;
        }
    });

    // Modal
    function showModal(message) {
        document.getElementById('modalMessage').textContent = message;
        new bootstrap.Modal(document.getElementById('infoModal')).show();
    }
}