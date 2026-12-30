const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { Product, Order, CustomOrder, Admin } = require('./db');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Razorpay = require('razorpay');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured before starting the server');
}
const OWNER_WHATSAPP = process.env.OWNER_WHATSAPP_NUMBER || '919390673193';

// Mock in-memory databases when MongoDB is offline
const mockProducts = [
    { id: 'hero-1', name: "OG Hero Car 3D Model", price: 2999, category: "Toys", image: "images/white_supercar.png", description: "Highly detailed 3D printed replica of the iconic hero car with underglow.", badge: { type: 'trending', text: 'Trending', icon: 'fa-fire' } },
    { id: 'lamp-1', name: "Moon Lamp XL", price: 1999, category: "Lamps", image: "images/moon_lamp.png", description: "NASA-accurate lunar surface lamp with touch dimming and warm LED.", badge: { type: 'bestseller', text: 'Bestseller', icon: 'fa-star' } },
    { id: 'lamp-2', name: "Geometric Pendant", price: 2299, category: "Lamps", image: "images/geometric_pendant.png", description: "Minimalist geometric pendant light with intricate shadow patterns.", badge: null },
    { id: 'lamp-3', name: "Crystal Tower Lamp", price: 1799, category: "Lamps", image: "images/crystal_lamp.png", description: "Crystalline structure lamp with RGB color changing and remote control.", badge: { type: 'new', text: 'New', icon: 'fa-sparkles' } },
    { id: 'toy-1', name: "Geometric Dragon", price: 1299, category: "Toys", image: "images/geometric_dragon.png", description: "Intricately designed low-poly dragon sculpture with articulated wings.", badge: { type: 'bestseller', text: 'Bestseller', icon: 'fa-star' } },
    { id: 'toy-2', name: "Robot Action Figure", price: 899, category: "Toys", image: "images/robot_figure.png", description: "Futuristic robot figurine with movable joints and metallic coating.", badge: null },
    { id: 'decor-1', name: "Minimalist Geometric Vase", price: 599, category: "Home Decor", image: "images/vase.png", description: "A sleek, modern 3D printed vase for dry flowers.", badge: null },
    { id: 'acc-1', name: "Cyberpunk Phone Stand", price: 450, category: "Desk Accessories", image: "images/phone_stand.png", description: "A futuristic phone stand with wire routing channels.", badge: { type: 'featured', text: 'Featured', icon: 'fa-star' } },
    { id: 'decor-2', name: "Parametric Wall Art", price: 3499, category: "Home Decor", image: "images/wall_art.png", description: "Set of 3 geometric parametric wall art panels.", badge: null },
    { id: 'cust-1', name: "LED Glow Name Plate", price: 1499, category: "Custom Products", image: "images/name_plate.png", description: "Customizable 3D printed desk name plate with LED backlight.", badge: { type: 'new', text: 'New', icon: 'fa-sparkles' } },
    { id: 'lamp-4', name: "Hexagon RGB Wall Lights", price: 2499, category: "Lamps", image: "images/hexagon_light.png", description: "Modular 3D printed hexagon lights for your gaming setup.", badge: { type: 'trending', text: 'Trending', icon: 'fa-fire' } },
    { id: 'util-1', name: "Premium Cable Organizer", price: 299, category: "Utility", image: "images/cable_organizer.png", description: "Sleek under-desk cable management system.", badge: null },
    { id: 'acc-2', name: "Headphone Stand Pro", price: 899, category: "Desk Accessories", image: "images/headphone_stand.png", description: "A sturdy, minimalist stand for over-ear headphones.", badge: null },
    { id: 'toy-3', name: "T-Rex Skull Replica", price: 1599, category: "Toys", image: "images/dinosaur_skull.png", description: "Museum-quality 3D printed T-Rex skull on a display base.", badge: { type: 'bestseller', text: 'Bestseller', icon: 'fa-star' } },
    { id: 'toy-4', name: "Mech Warrior Model", price: 1899, category: "Toys", image: "images/mech_model.png", description: "Highly articulated mechanical warrior 3D print.", badge: null },
    { id: 'decor-3', name: "Low-Poly Planter", price: 499, category: "Home Decor", image: "images/planter.png", description: "Geometric indoor planter, perfect for small succulents.", badge: null },
    { id: 'acc-3', name: "All-in-One Desk Organizer", price: 799, category: "Desk Accessories", image: "images/desk_organizer.png", description: "Modular storage for pens, clips, and office supplies.", badge: null }
];
let inMemoryOrders = [];
let inMemoryCustoms = [];

// Helper: Verify JWT for admin routes
const authenticateAdmin = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.admin = decoded;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid or expired token.' });
    }
};

// ----------------------------------------------------
// 1. AI CHATBOT ROUTE: POST /api/chat
// ----------------------------------------------------
router.post('/chat', async (req, res) => {
    const { message, history } = req.body;
    if (!message) {
        return res.status(400).json({ error: 'Message is required' });
    }

    try {
        let catalog = [];
        let orderFound = null;
        const isDbConnected = mongoose.connection.readyState === 1;

        // Fetch products and order context from DB if connected
        if (isDbConnected) {
            try {
                catalog = await Product.find({});
                const orderIdMatch = message.match(/DPS-\d{6}/i);
                const phoneMatch = message.match(/\b\d{10}\b/);

                if (orderIdMatch) {
                    orderFound = await Order.findOne({ orderId: new RegExp(orderIdMatch[0], 'i') });
                } else if (phoneMatch) {
                    orderFound = await Order.findOne({ customerPhone: phoneMatch[0] }).sort({ createdAt: -1 });
                }
            } catch (err) {
                console.warn('DB query failed in chat, using fallback mode:', err.message);
            }
        }

        // In-memory fallbacks if DB is offline or empty
        if (catalog.length === 0) {
            catalog = mockProducts;
        }

        if (!orderFound) {
            const orderIdMatch = message.match(/DPS-\d{6}/i);
            const phoneMatch = message.match(/\b\d{10}\b/);
            if (orderIdMatch) {
                orderFound = inMemoryOrders.find(o => o.orderId.toLowerCase() === orderIdMatch[0].toLowerCase());
            } else if (phoneMatch) {
                const filtered = inMemoryOrders.filter(o => o.customerPhone === phoneMatch[0]);
                if (filtered.length > 0) {
                    orderFound = filtered[filtered.length - 1]; // latest
                }
            }
        }

        const productListString = catalog.map(p => 
            `- ID: ${p.id}, Name: ${p.name}, Price: ₹${p.price}, Category: ${p.category}, Description: ${p.description}`
        ).join('\n');

        let dbOrderContext = "";
        if (orderFound) {
            dbOrderContext = `\n[Database Lookup Info: We found a matching order. Order ID: ${orderFound.orderId}, Customer Name: ${orderFound.customerName}, Status: ${orderFound.status.toUpperCase()}, Payment Status: ${orderFound.paymentStatus.toUpperCase()}, Date: ${new Date(orderFound.createdAt).toLocaleDateString()}, Total Amount: ₹${orderFound.totalAmount}, Items: ${orderFound.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}.]`;
        }

        // Setup AI system prompt
        const systemPrompt = `You are a helpful, friendly AI customer support assistant for DPS Labs, an online e-commerce store selling premium 3D printed products like toys, lamps, desk organizers, utility items, and home decor.
Your goal is to answer user queries professionally and concisely.

DPS Labs Business Info:
- Website: DPS Labs
- Product Material: High-quality, durable, bio-degradable, eco-friendly PLA filament.
- Shipping/Delivery Time: 3-7 business days across India.
- Returns/Refund Policy: 7 days replacement for damaged/defective products. Since items are custom 3D printed, change-of-mind refunds are not accepted.
- Bulk/Custom Orders: We offer discounts on bulk orders. Customers can submit a "Custom Order Request" on the website's Custom Print page, or contact the owner directly on WhatsApp.
- Payment Methods: Razorpay (Cards, UPI, Net Banking, Wallets) and direct UPI QR transfer.
- Contact Details: Email is support@dpslabs.in, Phone/WhatsApp is +91 ${OWNER_WHATSAPP}.
- How to Place an Order: Add items to Cart -> View Cart -> Go to Checkout -> Enter delivery details -> Pay Securely -> View Order Invoice and get WhatsApp option.

Catalog of Available Products:
${productListString}

${dbOrderContext ? dbOrderContext + "\nUse the above order details to inform the user about their order status." : "If the customer asks about order status, prompt them to provide their 10-digit Phone Number or Order ID (e.g. DPS-123456) so you can look it up."}

If you cannot answer a question or if it is too complex, friendly reply with:
"Please contact us on WhatsApp for quick support." and encourage them to click the "Talk to Owner" button.

Keep answers concise, direct, and formatted in clean markdown. Output only the message content.`;

        const apiKey = process.env.AI_API_KEY;
        if (!apiKey || apiKey === 'AI_API_KEY' || apiKey.startsWith('YOUR_') || apiKey.startsWith('AI_')) {
            // Fallback mock responses if API key is not configured
            let mockResponse = "";
            const lowerMsg = message.toLowerCase();
            if (orderFound) {
                mockResponse = `I found your order **${orderFound.orderId}**! It was placed on ${new Date(orderFound.createdAt).toLocaleDateString()} for a total of **₹${orderFound.totalAmount}**. The payment status is **${orderFound.paymentStatus.toUpperCase()}** and the fulfillment status is **${orderFound.status.toUpperCase()}**.\n\nIs there anything else I can help you with?`;
            } else if (lowerMsg.includes('price') || lowerMsg.includes('cost') || lowerMsg.includes('how much')) {
                mockResponse = "Our prices range from ₹299 for desktop accessories up to ₹3,499 for premium home decor art. You can browse all pricing details in the store section above! Let me know if you want details on a specific product like the Moon Lamp XL (₹1,999) or Robot Action Figure (₹899).";
            } else if (lowerMsg.includes('material') || lowerMsg.includes('plastic')) {
                mockResponse = "All DPS Labs products are 3D printed using premium PLA (Polylactic Acid) filament. It is bio-degradable, eco-friendly, durable, and completely safe for home use.";
            } else if (lowerMsg.includes('delivery') || lowerMsg.includes('shipping') || lowerMsg.includes('time')) {
                mockResponse = "We ship all across India! Delivery usually takes **3 to 7 business days** depending on your location.";
            } else if (lowerMsg.includes('custom') || lowerMsg.includes('own design') || lowerMsg.includes('stl')) {
                mockResponse = "Yes! We specialize in custom 3D printing. Please navigate to our **Custom Order Form** on the website to submit your details, budget, and STL model file, or contact us directly on WhatsApp.";
            } else if (lowerMsg.includes('bulk') || lowerMsg.includes('wholesale')) {
                mockResponse = "We offer special discounts for bulk or wholesale orders. Please reach out to the owner on WhatsApp (+91 " + OWNER_WHATSAPP + ") with your requirements.";
            } else if (lowerMsg.includes('return') || lowerMsg.includes('replace') || lowerMsg.includes('refund')) {
                mockResponse = "We offer a 7-day replacement guarantee if your product arrives damaged or defective. Since our items are custom 3D printed, we do not support returns or refunds for changes of mind.";
            } else if (lowerMsg.includes('under 500') || lowerMsg.includes('gift under') || lowerMsg.includes('budget')) {
                mockResponse = "Here are some awesome choices under ₹500:\n1. **Cyberpunk Phone Stand** (₹450)\n2. **Premium Cable Organizer** (₹299)\n3. **Low-Poly Planter** (₹499)\n\nYou can add these to your cart right now!";
            } else {
                mockResponse = "Welcome to DPS Labs! I am your AI assistant. I can help you check product prices, details, order shipping status, return policies, and custom print files. Ask me anything, or select a quick-reply button!";
            }
            return res.json({ reply: mockResponse });
        }

        // Initialize Gemini client
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const contents = [];
        if (history && Array.isArray(history)) {
            history.forEach(item => {
                contents.push({
                    role: item.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: item.text }]
                });
            });
        }
        contents.push({
            role: 'user',
            parts: [{ text: message }]
        });

        const chatPrompt = `${systemPrompt}\n\nChat Session History & Query:\n` + JSON.stringify(contents);
        
        const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: chatPrompt }] }]
        });
        
        const response = await result.response;
        const text = response.text();
        res.json({ reply: text });

    } catch (err) {
        console.error('Gemini API Error:', err);
        res.status(500).json({ error: 'AI Agent is offline. Please try again or contact us via WhatsApp.' });
    }
});

// ----------------------------------------------------
// 2. CHECKOUT ROUTE: POST /api/create-order
// ----------------------------------------------------
router.post('/create-order', async (req, res) => {
    const { name, email, phone, address, city, state, pincode, specialInstructions, items } = req.body;

    if (!items || items.length === 0) {
        return res.status(400).json({ error: 'Cart is empty' });
    }

    try {
        let total = 0;
        const itemsToSave = [];
        const isDbConnected = mongoose.connection.readyState === 1;

        // Calculate total
        for (const item of items) {
            let price = item.price;
            if (isDbConnected) {
                try {
                    const prod = await Product.findOne({ id: item.id });
                    if (prod) price = prod.price;
                } catch(e) {}
            } else {
                const prod = mockProducts.find(p => p.id === item.id);
                if (prod) price = prod.price;
            }
            total += price * item.quantity;
            itemsToSave.push({
                id: item.id,
                name: item.name,
                price: price,
                quantity: item.quantity,
                image: item.image,
                category: item.category
            });
        }

        const localOrderId = "DPS-" + Math.floor(100000 + Math.random() * 900000);
        const keyId = process.env.RAZORPAY_KEY_ID;
        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        let rzpOrderId = `mock_order_${Math.floor(100000 + Math.random() * 900000)}`;

        if (keyId && keyId !== 'RAZORPAY_KEY_ID' && !keyId.startsWith('rzp_test_placeholder')) {
            try {
                const razorpay = new Razorpay({
                    key_id: keyId,
                    key_secret: keySecret
                });

                const rzpOrder = await razorpay.orders.create({
                    amount: total * 100, // paise
                    currency: 'INR',
                    receipt: localOrderId
                });
                rzpOrderId = rzpOrder.id;
            } catch (err) {
                console.warn('Razorpay SDK Order creation failed, running in simulated order mode.', err.message);
            }
        }

        const orderData = {
            orderId: localOrderId,
            razorpayOrderId: rzpOrderId,
            customerName: name,
            customerEmail: email,
            customerPhone: phone,
            deliveryAddress: address,
            city,
            state,
            pincode,
            specialInstructions,
            items: itemsToSave,
            totalAmount: total,
            paymentStatus: 'pending',
            status: 'pending',
            createdAt: new Date()
        };

        // Save Order to DB or In-memory
        if (isDbConnected) {
            try {
                const newOrder = new Order(orderData);
                await newOrder.save();
            } catch (err) {
                console.warn('DB save failed, fallback to memory storage.');
                inMemoryOrders.push({ ...orderData, _id: `mem_${Date.now()}` });
            }
        } else {
            inMemoryOrders.push({ ...orderData, _id: `mem_${Date.now()}` });
        }

        res.json({
            success: true,
            orderId: localOrderId,
            razorpayOrderId: rzpOrderId,
            amount: total,
            key: keyId || 'rzp_test_placeholder'
        });

    } catch (err) {
        console.error('Order creation error:', err);
        res.status(500).json({ error: 'Failed to initiate order. Please try again.' });
    }
});

// ----------------------------------------------------
// 3. PAYMENT VERIFICATION ROUTE: POST /api/verify-payment
// ----------------------------------------------------
router.post('/verify-payment', async (req, res) => {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    try {
        let order = null;
        const isDbConnected = mongoose.connection.readyState === 1;

        if (isDbConnected) {
            try {
                order = await Order.findOne({ orderId: orderId });
            } catch(e) {}
        }
        if (!order) {
            order = inMemoryOrders.find(o => o.orderId === orderId);
        }

        if (!order) {
            return res.status(404).json({ error: 'Order details not found.' });
        }

        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        // Verify Signature
        if (!razorpaySignature || razorpayOrderId.startsWith('mock_order_') || !keySecret || keySecret === 'RAZORPAY_KEY_SECRET') {
            order.paymentStatus = 'paid';
            order.razorpayPaymentId = razorpayPaymentId || `mock_pay_${Math.floor(100000 + Math.random() * 900000)}`;
            
            if (isDbConnected) {
                try {
                    await Order.findOneAndUpdate({ orderId }, { paymentStatus: 'paid', razorpayPaymentId: order.razorpayPaymentId });
                } catch(e) {}
            }
            return res.json({ success: true, message: 'Sandbox payment simulated successfully.', order });
        }

        const hmac = crypto.createHmac('sha256', keySecret);
        hmac.update(razorpayOrderId …19679 tokens truncated…lementById('custom-requests-list');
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
