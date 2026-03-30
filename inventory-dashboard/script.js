document.addEventListener('DOMContentLoaded', () => {
    // Make utility buttons interactive
    const actionBtns = document.querySelectorAll('.btn-text');
    actionBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (e.target.innerText.includes('Process') || e.target.innerText.includes('\u2713')) return;

            const originalText = e.target.innerText;
            e.target.innerText = 'Processing...';
            e.target.style.color = 'var(--warning-orange)';

            setTimeout(() => {
                e.target.innerText = 'Success \u2713';
                e.target.style.color = 'var(--success-green)';
                setTimeout(() => {
                    e.target.innerText = originalText;
                    e.target.style.color = '';
                }, 2000);
            }, 1000);
        });
    });

    // Sidebar interaction & View Switching
    const navItems = document.querySelectorAll('.sidebar-nav li[data-target]');
    const views = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();

            // Highlight active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Switch view
            const targetId = item.getAttribute('data-target');
            views.forEach(view => {
                if (view.id === targetId) {
                    view.style.display = 'block';
                    view.style.animation = 'none'; // reset animation
                    view.offsetHeight; // trigger reflow
                    view.style.animation = 'fadeIn 0.4s ease-out'; // fade back in
                } else {
                    view.style.display = 'none';
                }
            });
        });
    });

    // Notification click simulation
    const alertBtn = document.querySelector('.notification-btn');
    if (alertBtn) {
        alertBtn.addEventListener('click', () => {
            alertBtn.style.transform = 'scale(0.9)';
            setTimeout(() => {
                alertBtn.style.transform = '';
            }, 100);
        });
    }

    // --- Export Functionality (PDF & CSV) ---
    // Data populated from database
    let inventoryData = [];

    // Export CSV Feature
    const btnExportCsv = document.getElementById('btn-export-csv');
    if (btnExportCsv) {
        btnExportCsv.addEventListener('click', () => {
            let csvContent = "SKU,Product Name,Category,Price (INR),Stock,Status\n";
            inventoryData.forEach(row => {
                csvContent += row.join(",") + "\n";
            });

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "StockIQ_Inventory_Report.csv");
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }

    // Export PDF Feature
    const btnDownloadPdf = document.getElementById('btn-download-pdf');
    if (btnDownloadPdf) {
        btnDownloadPdf.addEventListener('click', () => {
            if (window.jspdf && window.jspdf.jsPDF) {
                const doc = new window.jspdf.jsPDF();
                
                // Header
                doc.setFontSize(18);
                doc.text("StockIQ Inventory Report", 14, 22);
                doc.setFontSize(11);
                doc.setTextColor(100);
                doc.text("Generated on: " + new Date().toLocaleDateString(), 14, 30);
                
                // Table
                doc.autoTable({
                    startY: 40,
                    head: [['SKU', 'Product Name', 'Category', 'Price (INR)', 'Stock', 'Status']],
                    body: inventoryData,
                    theme: 'grid',
                    headStyles: { fillColor: [0, 119, 182] } // Corporate Blue
                });
                
                doc.save('StockIQ_Inventory_Report.pdf');
            } else {
                alert("PDF library is not loaded.");
            }
        });
    }

    // --- Database Integration ---
    function fetchProducts() {
        if (!document.getElementById('critical-stock-tbody') && !document.getElementById('inventory-tbody') && !document.getElementById('manage-products-tbody')) return;
        
        fetch('api/get_products.php')
            .then(res => {
                if (!res.ok) throw new Error("HTTP error " + res.status);
                // Check if response is actually JSON and not raw PHP
                const contentType = res.headers.get("content-type");
                if (!contentType || !contentType.includes("application/json")) {
                    return res.text().then(text => {
                        throw new TypeError("Did not receive JSON. Are you running this via XAMPP? Original response: " + text.substring(0, 50) + "...");
                    });
                }
                return res.json();
            })
            .then(data => {
                if(data.error) {
                    showErrorInTables(data.error);
                    return;
                }
                
                // Update inventoryData for PDF/CSV exports
                inventoryData = data.map(item => [
                    item.sku, item.name, item.category, item.price, item.stock, item.status
                ]);

                renderDashboardTables(data);
                renderManageProductsTable(data);
            })
            .catch(err => {
                showErrorInTables(err.message + "<br><b>Tip: Ensure you are running via XAMPP (http://localhost/...) and MySQL is active.</b>");
                console.error('Error fetching products:', err);
            });
    }

    function showErrorInTables(msg) {
        const errorHtml = `<tr><td colspan="10" style="color: var(--alert-red); text-align: center; padding: 20px;"><b>Connection Failed:</b><br>${msg}</td></tr>`;
        ['critical-stock-tbody', 'inventory-tbody', 'manage-products-tbody'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = errorHtml;
        });
    }

    function renderDashboardTables(data) {
        const critTbody = document.getElementById('critical-stock-tbody');
        const invTbody = document.getElementById('inventory-tbody');

        if (critTbody) {
            const criticalItems = data.filter(item => item.status === 'Critical' || item.status === 'Low');
            critTbody.innerHTML = criticalItems.map(item => `
                <tr class="${item.status === 'Critical' ? 'row-alert' : ''}">
                    <td>${item.sku}</td>
                    <td>${item.name}</td>
                    <td>${item.category}</td>
                    <td style="font-weight: 600; color: var(--corporate-blue);">₹ ${parseFloat(item.price).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    <td>Warehouse</td>
                    <td class="${item.status === 'Critical' ? 'stock-critical' : 'stock-warning'}">${item.stock}</td>
                    <td>10</td>
                    <td><span class="status-badge ${item.status.toLowerCase()}">${item.status}</span></td>
                    <td><button class="btn-text">Reorder</button></td>
                </tr>
            `).join('') || `<tr><td colspan="9" style="text-align:center;">No critical stock</td></tr>`;
        }

        if (invTbody) {
            invTbody.innerHTML = data.map(item => `
                <tr>
                    <td>${item.sku}</td>
                    <td>${item.name}</td>
                    <td>${item.category}</td>
                    <td style="font-weight: 600; color: var(--corporate-blue);">₹ ${parseFloat(item.price).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    <td class="${item.status === 'Critical' ? 'stock-critical' : item.status === 'Low' ? 'stock-warning' : ''}">${item.stock}</td>
                    <td><span class="status-badge ${item.status.toLowerCase().replace(' ', '-')}">${item.status}</span></td>
                    <td><a href="manage-products.html" class="btn-text" style="text-decoration: none;">Edit</a></td>
                </tr>
            `).join('') || `<tr><td colspan="7" style="text-align:center;">No products found</td></tr>`;
        }
    }

    function renderManageProductsTable(data) {
        const manageTbody = document.getElementById('manage-products-tbody');
        if (!manageTbody) return;

        manageTbody.innerHTML = data.map(item => `
            <tr>
                <td style="font-weight: 500;">${item.sku}</td>
                <td>${item.name}</td>
                <td style="color: var(--corporate-blue); font-weight: 600;">₹ ${parseFloat(item.price).toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                <td><span class="status-badge ${item.status.toLowerCase().replace(' ', '-')}">${item.stock}</span></td>
                <td style="display: flex; gap: 8px;">
                    <button class="btn-text edit-populate-btn" onclick="populateForm('${item.sku}', '${item.name}', '${item.category}', ${item.price}, ${item.stock}, '${item.status}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-danger"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('') || `<tr><td colspan="5" style="text-align:center;">No products found</td></tr>`;
    }

    // Handle form submission
    const form = document.getElementById('productForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const productData = {
                sku: document.getElementById('prodSku').value,
                name: document.getElementById('prodName').value,
                category: document.getElementById('prodCategory').value,
                price: parseFloat(document.getElementById('prodPrice').value),
                stock: parseInt(document.getElementById('prodStock').value),
                status: document.getElementById('prodStatus').value
            };

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

            fetch('api/add_product.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            })
            .then(res => res.json())
            .then(data => {
                if(data.success) {
                    alert('Product saved successfully!');
                    form.reset();
                    fetchProducts(); // refresh table
                } else {
                    alert('Error: ' + data.error);
                }
            })
            .catch(err => {
                console.error(err);
                alert('Failed to save product');
            })
            .finally(() => {
                submitBtn.innerHTML = originalText;
            });
        });
    }

    // Initial fetch on load
    fetchProducts();
});
