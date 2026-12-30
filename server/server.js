require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB, Product } = require('./db');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON Parsing
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Products Initial Seeder List
const initialProducts = [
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

const seedProducts = async () => {
    try {
        const mongoose = require('mongoose');
        if (mongoose.connection.readyState !== 1) {
            console.log('Database not connected. Skipping products database seeding.');
            return;
        }
        const count = await Product.countDocuments({});
        if (count === 0) {
            console.log('Seeding initial products database...');
            await Product.insertMany(initialProducts);
            console.log('Product database seeded successfully!');
        } else {
            console.log('Products database already contains products. Skipping seed.');
        }
    } catch (err) {
        console.error('Error seeding products:', err.message);
    }
};

// Start Server and Database
connectDB().then(() => {
    seedProducts();
    
    // API Routes
    app.use('/api', routes);

    // Serve Frontend Client static files
    app.use(express.static(path.join(__dirname, '../client')));

    // Serve Admin static files
    app.use('/admin', express.static(path.join(__dirname, '../admin')));

    // Catch-all redirects to client home
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../client/index.html'));
    });

    app.listen(PORT, () => {
        console.log(`DPS Labs server is running on http://localhost:${PORT}`);
    });
});
