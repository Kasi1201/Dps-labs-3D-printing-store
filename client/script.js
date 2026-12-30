// Cart Logic
let cart = JSON.parse(localStorage.getItem('dps_cart')) || [];

function updateCartCount() {
    const countEl = document.getElementById('cart-count');
    if(countEl) {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        countEl.textContent = totalItems;
    }
}

function addToCart(id, name, price, image, category) {
    const existingItem = cart.find(item => item.id === id);
    if(existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ id, name, price, image, category, quantity: 1 });
    }
    localStorage.setItem('dps_cart', JSON.stringify(cart));
    updateCartCount();
    
    // Feedback
    const btn = event.currentTarget;
    if(btn && btn.classList.contains('add-to-cart-btn')) {
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check"></i> Added';
        btn.style.background = '#10b981';
        btn.style.color = 'white';
        setTimeout(() => {
            btn.innerHTML = originalHTML;
            btn.style.background = '';
            btn.style.color = '';
        }, 2000);
    }
}

// 17 EXACT, Unique Product Images (No Duplicates, No Sceneries)
const products = [
    {
        id: 'hero-1', name: "OG Hero Car 3D Model", price: 2999, category: "Toys",
        image: "images/white_supercar.png", description: "Highly detailed 3D printed replica of the iconic hero car with underglow.",
        badge: { type: 'trending', text: 'Trending', icon: 'fa-fire' }
    },
    {
        id: 'lamp-1', name: "Moon Lamp XL", price: 1999, category: "Lamps",
        image: "images/moon_lamp.png", description: "NASA-accurate lunar surface lamp with touch dimming and warm LED.",
        badge: { type: 'bestseller', text: 'Bestseller', icon: 'fa-star' }
    },
    {
        id: 'lamp-2', name: "Geometric Pendant", price: 2299, category: "Lamps",
        image: "images/geometric_pendant.png", description: "Minimalist geometric pendant light with intricate shadow patterns.",
        badge: null
    },
    {
        id: 'lamp-3', name: "Crystal Tower Lamp", price: 1799, category: "Lamps",
        image: "images/crystal_lamp.png", description: "Crystalline structure lamp with RGB color changing and remote control.",
        badge: { type: 'new', text: 'New', icon: 'fa-sparkles' }
    },
    {
        id: 'toy-1', name: "Geometric Dragon", price: 1299, category: "Toys",
        image: "images/geometric_dragon.png", description: "Intricately designed low-poly dragon sculpture with articulated wings.",
        badge: { type: 'bestseller', text: 'Bestseller', icon: 'fa-star' }
    },
    {
        id: 'toy-2', name: "Robot Action Figure", price: 899, category: "Toys",
        image: "images/robot_figure.png", description: "Futuristic robot figurine with movable joints and metallic coating.",
        badge: null
    },
    {
        id: 'decor-1', name: "Minimalist Geometric Vase", price: 599, category: "Home Decor",
        image: "images/vase.png", description: "A sleek, modern 3D printed vase for dry flowers.",
        badge: null
    },
    {
        id: 'acc-1', name: "Cyberpunk Phone Stand", price: 450, category: "Desk Accessories",
        image: "images/phone_stand.png", description: "A futuristic phone stand with wire routing channels.",
        badge: { type: 'featured', text: 'Featured', icon: 'fa-star' }
    },
    {
        id: 'decor-2', name: "Parametric Wall Art", price: 3499, category: "Home Decor",
        image: "images/wall_art.png", description: "Set of 3 geometric parametric wall art panels.",
        badge: null
    },
    {
        id: 'cust-1', name: "LED Glow Name Plate", price: 1499, category: "Custom Products",
        image: "images/name_plate.png", description: "Customizable 3D printed desk name plate with LED backlight.",
        badge: { type: 'new', text: 'New', icon: 'fa-sparkles' }
    },
    {
        id: 'lamp-4', name: "Hexagon RGB Wall Lights", price: 2499, category: "Lamps",
        image: "images/hexagon_light.png", description: "Modular 3D printed hexagon lights for your gaming setup.",
        badge: { type: 'trending', text: 'Trending', icon: 'fa-fire' }
    },
    {
        id: 'util-1', name: "Premium Cable Organizer", price: 299, category: "Utility",
        image: "images/cable_organizer.png", description: "Sleek under-desk cable management system.",
        badge: null
    },
    {
        id: 'acc-2', name: "Headphone Stand Pro", price: 899, category: "Desk Accessories",
        image: "images/headphone_stand.png", description: "A sturdy, minimalist stand for over-ear headphones.",
        badge: null
    },
    {
        id: 'toy-3', name: "T-Rex Skull Replica", price: 1599, category: "Toys",
        image: "images/dinosaur_skull.png", description: "Museum-quality 3D printed T-Rex skull on a display base.",
        badge: { type: 'bestseller', text: 'Bestseller', icon: 'fa-star' }
    },
    {
        id: 'toy-4', name: "Mech Warrior Model", price: 1899, category: "Toys",
        image: "images/mech_model.png", description: "Highly articulated mechanical warrior 3D print.",
        badge: null
    },
    {
        id: 'decor-3', name: "Low-Poly Planter", price: 499, category: "Home Decor",
        image: "images/planter.png", description: "Geometric indoor planter, perfect for small succulents.",
        badge: null
    },
    {
        id: 'acc-3', name: "All-in-One Desk Organizer", price: 799, category: "Desk Accessories",
        image: "images/desk_organizer.png", description: "Modular storage for pens, clips, and office supplies.",
        badge: null
    }
];

const categories = ["All Products", "Toys", "Lamps", "Home Decor", "Desk Accessories", "Utility", "Custom Products"];
let currentFilter = "All Products";

const productGrid = document.getElementById('product-grid');
const filterContainer = document.getElementById('category-filters');

function renderFilters() {
    if(!filterContainer) return;
    filterContainer.innerHTML = '';
    categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = `filter-btn ${currentFilter === cat ? 'active' : ''}`;
        btn.textContent = cat;
        btn.onclick = () => {
            currentFilter = cat;
            renderFilters();
            renderProducts();
        };
        filterContainer.appendChild(btn);
    });
}

function renderProducts() {
    if(!productGrid) return;
    productGrid.innerHTML = '';
    
    const filtered = currentFilter === "All Products" 
        ? products 
        : products.filter(p => p.category === currentFilter);
        
    filtered.forEach(p => {
        const card = document.createElement('div');
        card.className = 'product-card gs-reveal-up';
        
        let badgeHTML = '';
        if(p.badge) {
            badgeHTML = `<div class="badge badge-${p.badge.type}"><i class="fas ${p.badge.icon}"></i> ${p.badge.text}</div>`;
        }

        card.innerHTML = `
            <div class="product-image-container">
                ${badgeHTML}
                <img src="${p.image}" alt="${p.name}" loading="lazy">
            </div>
            <div class="product-category">${p.category}</div>
            <div class="product-info-top">
                <h3>${p.name}</h3>
                <div class="product-price">₹${p.price}</div>
            </div>
            <p class="product-desc">${p.description}</p>
            <button class="add-to-cart-btn" onclick="addToCart('${p.id}', '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${p.image}', '${p.category}')">
                <i class="fas fa-shopping-cart"></i> Add to Cart
            </button>
        `;
        productGrid.appendChild(card);
    });
    
    if(typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.refresh();
    }
}

// GSAP Animations
function initAnimations() {
    if(typeof gsap === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);
    
    gsap.from(".gs-reveal", {
        y: 30,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: "power2.out"
    });
    
    // Rotating hero rings
    gsap.to(".hero-bg", {
        rotation: 360,
        duration: 60,
        repeat: -1,
        ease: "none"
    });

    window.addEventListener('scroll', () => {
        const nav = document.getElementById('navbar');
        if(nav) {
            if(window.scrollY > 50) {
                nav.style.background = 'rgba(5, 5, 5, 0.95)';
            } else {
                nav.style.background = 'rgba(5, 5, 5, 0.8)';
            }
        }
    });
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    updateCartCount();
    initAIChatbot();
    if(document.getElementById('product-grid')) {
        renderFilters();
        renderProducts();
        setTimeout(initAnimations, 100);
    }
});

// AI Support Chat Widget Logic
let chatHistory = [];

function initAIChatbot() {
    // 1. Create and inject chat widget HTML
    const widget = document.createElement('div');
    widget.className = 'ai-chat-widget';
    widget.innerHTML = `
        <button class="ai-chat-btn" id="ai-chat-toggle" title="Chat with AI Support">
            <i class="fas fa-comment-dots"></i>
        </button>
        <div class="ai-chat-window" id="ai-chat-window">
            <div class="ai-chat-header">
                <div class="ai-chat-header-info">
                    <div class="ai-avatar"><i class="fas fa-robot"></i></div>
                    <div>
                        <h4 style="margin: 0; color: white;">DPS Labs Agent</h4>
                        <span class="ai-status"><span class="status-dot"></span> Online</span>
                    </div>
                </div>
                <button class="ai-chat-close" id="ai-chat-close">&times;</button>
            </div>
            <div class="ai-chat-messages" id="ai-chat-messages">
                <div class="chat-message assistant">
                    Welcome to DPS Labs! I am your AI assistant. Ask me about our 3D printed products, pricing, custom orders, returns, or track your order status!
                </div>
            </div>
            <div class="ai-chat-typing" id="ai-chat-typing" style="display: none;">
                <span class="dot"></span>
                <span class="dot"></span>
                <span class="dot"></span>
            </div>
            <div class="ai-chat-quick-replies" id="ai-chat-quick-replies">
                <button class="quick-reply-btn" data-reply="Track my order">Track my order</button>
                <button class="quick-reply-btn" data-reply="Custom 3D print">Custom 3D print</button>
                <button class="quick-reply-btn" data-reply="Bulk order">Bulk order</button>
                <button class="quick-reply-btn" data-reply="Payment help">Payment help</button>
                <button class="quick-reply-btn" data-reply="Talk to owner">Talk to owner</button>
            </div>
            <form class="ai-chat-input-area" id="ai-chat-form">
                <input type="text" id="ai-chat-input" placeholder="Ask about products, orders..." autocomplete="off" required>
                <button type="submit" class="ai-chat-send-btn"><i class="fas fa-paper-plane"></i></button>
            </form>
        </div>
    `;
    document.body.appendChild(widget);

    const toggleBtn = document.getElementById('ai-chat-toggle');
    const closeBtn = document.getElementById('ai-chat-close');
    const chatWindow = document.getElementById('ai-chat-window');
    const chatForm = document.getElementById('ai-chat-form');
    const chatInput = document.getElementById('ai-chat-input');
    const chatMessages = document.getElementById('ai-chat-messages');
    const typingIndicator = document.getElementById('ai-chat-typing');

    // Toggle window
    toggleBtn.addEventListener('click', () => {
        chatWindow.classList.toggle('open');
        if(chatWindow.classList.contains('open')) {
            chatInput.focus();
        }
    });

    closeBtn.addEventListener('click', () => {
        chatWindow.classList.remove('open');
    });

    // Quick replies helper
    document.body.addEventListener('click', (e) => {
        if(e.target.classList.contains('quick-reply-btn')) {
            const query = e.target.getAttribute('data-reply');
            handleUserQuery(query);
        }
    });

    // Form submission
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = chatInput.value.trim();
        if(!query) return;
        chatInput.value = '';
        handleUserQuery(query);
    });

    async function handleUserQuery(messageText) {
        // Render user message
        appendMessage(messageText, 'user');
        
        // Show typing indicator
        typingIndicator.style.display = 'flex';
        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            // Call Backend API
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: messageText,
                    history: chatHistory
                })
            });

            const data = await response.json();
            typingIndicator.style.display = 'none';

            if(response.ok && data.reply) {
                // Append AI reply to message log
                appendMessage(data.reply, 'assistant');
                
                // Add to history
                chatHistory.push({ role: 'user', text: messageText });
                chatHistory.push({ role: 'assistant', text: data.reply });
                if (chatHistory.length > 20) chatHistory.shift(); // limit history size
            } else {
                appendMessage("I'm having trouble connecting right now. Please try again or talk to us on WhatsApp.", 'assistant');
            }
        } catch(err) {
            console.error('Chat error:', err);
            typingIndicator.style.display = 'none';
            appendMessage("Please contact us on WhatsApp for quick support.", 'assistant');
        }
    }

    function appendMessage(text, sender) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-message ${sender}`;
        msgDiv.innerHTML = text.replace(/\n/g, '<br>');
        chatMessages.appendChild(msgDiv);

        // rich scans for assistant messages
        if(sender === 'assistant') {
            // 1. Scan for product matches
            products.forEach(p => {
                const idRegex = new RegExp(p.id, 'i');
                const nameRegex = new RegExp(p.name, 'i');
                if(text.match(idRegex) || text.match(nameRegex)) {
                    // Check if recommendation is already displayed recently
                    const recId = `rec-${p.id}`;
                    if(!document.getElementById(recId)) {
                        const recDiv = document.createElement('div');
                        recDiv.className = 'chat-product-recommendation';
                        recDiv.id = recId;
                        recDiv.innerHTML = `
                            <img src="${p.image}" alt="${p.name}">
                            <div class="chat-product-info">
                                <h5 style="margin: 0; font-size: 0.85rem; color: white;">${p.name}</h5>
                                <div class="chat-product-price">₹${p.price}</div>
                                <a href="index.html#store" class="chat-product-btn" onclick="document.getElementById('ai-chat-window').classList.remove('open')">View in Store</a>
                            </div>
                        `;
                        chatMessages.appendChild(recDiv);
                    }
                }
            });

            // 2. Scan for WhatsApp CTA or Fallback
            if(text.toLowerCase().includes('whatsapp') || text.toLowerCase().includes('talk to owner')) {
                const waDiv = document.createElement('a');
                waDiv.className = 'chat-whatsapp-btn';
                waDiv.href = `https://wa.me/919390673193?text=Hi%20DPS%20Labs%20owner,%20I%20need%20assistance!`;
                waDiv.target = '_blank';
                waDiv.innerHTML = `<i class="fab fa-whatsapp"></i> Chat on WhatsApp`;
                chatMessages.appendChild(waDiv);
            }
        }

        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}
