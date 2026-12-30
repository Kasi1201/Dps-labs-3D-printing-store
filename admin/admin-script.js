// Ensure admin is logged in
const token = localStorage.getItem('dps_admin_token');
if (!token) {
    window.location.href = 'index.html';
}

// Global Headers setup
const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
};

// Logout functionality
document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('dps_admin_token');
    window.location.href = 'index.html';
});

// Tab Switching logic
const tabOrders = document.getElementById('tab-orders');
const tabCustom = document.getElementById('tab-custom');
const panelOrders = document.getElementById('panel-orders');
const panelCustom = document.getElementById('panel-custom');

tabOrders.addEventListener('click', () => {
    tabOrders.classList.add('active');
    tabCustom.classList.remove('active');
    panelOrders.style.display = 'block';
    panelCustom.style.display = 'none';
});

tabCustom.addEventListener('click', () => {
    tabCustom.classList.add('active');
    tabOrders.classList.remove('active');
    panelOrders.style.display = 'none';
    panelCustom.style.display = 'block';
});

// Load stats summary cards
async function loadStats() {
    try {
        const res = await fetch('/api/admin/stats', { headers });
        if (res.status === 401) handleAuthError();
        
        const data = await res.json();
        if (res.ok) {
            document.getElementById('stat-revenue').textContent = `₹${data.totalRevenue}`;
            document.getElementById('stat-orders').textContent = data.totalOrders;
            document.getElementById('stat-paid').textContent = data.paidOrders;
            document.getElementById('stat-pending').textContent = data.pendingOrders;
            document.getElementById('stat-customs').textContent = data.customRequests;
        }
    } catch (err) {
        console.error('Error fetching stats:', err);
    }
}

// Fetch and render standard orders list
async function loadOrders(searchQuery = '') {
    const tbody = document.getElementById('orders-tbody');
    tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;"><i class="fas fa-spinner fa-spin"></i> Loading orders...</td></tr>';

    try {
        const url = searchQuery ? `/api/admin/orders?search=${encodeURIComponent(searchQuery)}` : '/api/admin/orders';
        const res = await fetch(url, { headers });
        if (res.status === 401) handleAuthError();

        const data = await res.json();
        if (res.ok) {
            tbody.innerHTML = '';
            if (data.orders.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="no-records">No orders found.</td></tr>';
                return;
            }

            data.orders.forEach(order => {
                const tr = document.createElement('tr');
                
                // Format Items List
                const itemsList = order.items.map(i => `• ${i.quantity}x ${i.name} (₹${i.price})`).join('<br>');
                
                // Format Payment Badge
                const payBadge = `<span class="status-badge ${order.paymentStatus}">${order.paymentStatus}</span>`;
                
                // Formulate dropdown for Order Fulfillment Status
                const statuses = ['pending', 'packed', 'shipped', 'delivered'];
                const dropdownOptions = statuses.map(s => 
                    `<option value="${s}" ${order.status === s ? 'selected' : ''}>${s.toUpperCase()}</option>`
                ).join('');
                
                const selectDropdown = `
                    <select class="status-select" onchange="updateOrderStatus('${order._id}', this.value)">
                        ${dropdownOptions}
                    </select>
                `;

                // Render Dates & Reference Numbers
                const dateStr = new Date(order.createdAt).toLocaleDateString();
                const timeStr = new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                tr.innerHTML = `
                    <td>
                        <strong>${order.orderId}</strong><br>
                        <span style="color: var(--text-secondary); font-size: 0.8rem;">${dateStr} ${timeStr}</span><br>
                        <span style="color: var(--text-secondary); font-size: 0.75rem; word-break: break-all;">Pay ID: ${order.razorpayPaymentId || 'N/A'}</span>
                    </td>
                    <td>
                        <strong>${order.customerName}</strong><br>
                        <span style="color: var(--text-secondary); font-size: 0.85rem;"><i class="fas fa-phone"></i> ${order.customerPhone}</span><br>
                        <span style="color: var(--text-secondary); font-size: 0.85rem;"><i class="fas fa-envelope"></i> ${order.customerEmail}</span>
                    </td>
                    <td style="font-size: 0.85rem; line-height: 1.4;">${itemsList}</td>
                    <td style="font-weight: 700; color: var(--accent-cyan);">₹${order.totalAmount}</td>
                    <td>${payBadge}</td>
                    <td style="font-size: 0.8rem; max-width: 200px; line-height: 1.4;">
                        ${order.deliveryAddress}, ${order.city}, ${order.state} - ${order.pincode}
                        ${order.specialInstructions ? `<br><em style="color: var(--badge-orange);">Note: ${order.specialInstructions}</em>` : ''}
                    </td>
                    <td>${selectDropdown}</td>
                `;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error('Error fetching orders:', err);
        tbody.innerHTML = '<tr><td colspan="7" class="no-records" style="color: var(--badge-red);">Error loading orders from server.</td></tr>';
    }
}

// Fetch and render custom requests
async function loadCustomRequests() {
    const listContainer = document.getElementById('custom-requests-list');
    listContainer.innerHTML = '<div style="text-align: center; padding: 4rem;"><i class="fas fa-spinner fa-spin fa-2x"></i><br><br>Loading custom requests...</div>';

    try {
        const res = await fetch('/api/admin/customs', { headers });
        if (res.status === 401) handleAuthError();

        const data = await res.json();
        if (res.ok) {
            listContainer.innerHTML = '';
            if (data.customRequests.length === 0) {
                listContainer.innerHTML = '<div class="no-records">No custom printing requests received.</div>';
                return;
            }

            data.customRequests.forEach(req => {
                const card = document.createElement('div');
                card.className = 'custom-card';
                
                const dateStr = new Date(req.createdAt).toLocaleDateString();
                
                // Check if file upload is provided (Base64)
                let imageHTML = '<div style="color: var(--text-secondary); text-align: center; padding: 2rem; background: var(--bg-main); border-radius: 8px;">No image/STL provided</div>';
                if (req.referenceImage) {
                    if (req.referenceImage.startsWith('data:image')) {
                        imageHTML = `<img src="${req.referenceImage}" alt="Reference Image">`;
                    } else {
                        // File metadata fallback / file list
                        imageHTML = `<div style="padding: 2rem; background: var(--bg-main); border-radius: 8px; font-size: 0.8rem; color: var(--accent-cyan); text-align: center;">
                            <i class="fas fa-file-alt fa-2x" style="margin-bottom: 0.5rem; display: block;"></i>
                            Uploaded file:<br><strong>${req.referenceImage.substring(0, 50)}</strong>
                        </div>`;
                    }
                }

                // WhatsApp follow-up link
                const formattedName = encodeURIComponent(req.name);
                const formattedIdea = encodeURIComponent(req.productIdea);
                const whatsappUrl = `https://wa.me/91${req.phone}?text=Hi%20${formattedName},%20this%20is%20DPS%20Labs%20regarding%20your%20custom%203D%20printing%20request%20for%20'${formattedIdea.substring(0, 50)}'.%20We%20reviewed%20your%20budget%20of%20${encodeURIComponent(req.budgetRange)}%20and%20can%20share%20a%20quote...`;

                card.innerHTML = `
                    <div>
                        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                            <div>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">${dateStr}</span>
                                <h3 style="margin-top: 0.2rem; font-size: 1.3rem;">${req.name}</h3>
                            </div>
                            <span class="status-badge" style="background: rgba(0, 229, 255, 0.15); color: var(--accent-cyan);">Qty: ${req.quantity}</span>
                        </div>
                        
                        <div style="font-size: 0.9rem; line-height: 1.5; margin-bottom: 1rem; color: white;">
                            <strong>Idea:</strong> ${req.productIdea}
                        </div>
                        
                        <div style="font-size: 0.85rem; line-height: 1.6; color: var(--text-secondary); margin-bottom: 1.5rem;">
                            <strong>Contact:</strong> ${req.phone} / ${req.email}<br>
                            <strong>Priced Budget:</strong> ${req.budgetRange}<br>
                            <strong>Preferred Color:</strong> ${req.colorPreference || 'Any'}<br>
                            <strong>Dimensions:</strong> ${req.sizeRequirement || 'N/A'}<br>
                            <strong>Address:</strong> ${req.deliveryAddress || 'N/A'}
                        </div>

                        <a href="${whatsappUrl}" target="_blank" class="btn btn-outline-green">
                            <i class="fab fa-whatsapp"></i> Review & Follow Up on WhatsApp
                        </a>
                    </div>
                    <div class="custom-image-box" style="display: flex; align-items: center; justify-content: center;">
                        ${imageHTML}
                    </div>
                `;
                listContainer.appendChild(card);
            });
        }
    } catch (err) {
        console.error('Error fetching customs:', err);
        listContainer.innerHTML = '<div class="no-records" style="color: var(--badge-red);">Error loading requests from server.</div>';
    }
}

// Update Order fulfillment status dynamically
async function updateOrderStatus(orderId, newStatus) {
    try {
        const res = await fetch(`/api/admin/orders/${orderId}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({ status: newStatus })
        });
        
        if (res.status === 401) handleAuthError();
        
        if (res.ok) {
            loadStats(); // Reload stats count
        } else {
            const data = await res.json();
            alert(data.error || 'Failed to update order status.');
        }
    } catch (err) {
        console.error('Update status error:', err);
        alert('Server communication error.');
    }
}

// Search orders handlers
document.getElementById('search-btn').addEventListener('click', () => {
    const q = document.getElementById('search-input').value.trim();
    loadOrders(q);
});

document.getElementById('search-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const q = document.getElementById('search-input').value.trim();
        loadOrders(q);
    }
});

document.getElementById('reset-btn').addEventListener('click', () => {
    document.getElementById('search-input').value = '';
    loadOrders();
});

// Unauthorized redirect helper
function handleAuthError() {
    localStorage.removeItem('dps_admin_token');
    window.location.href = 'index.html';
}

// Initial page startup
document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadOrders();
    loadCustomRequests();
});
