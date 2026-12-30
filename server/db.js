const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/dps-labs', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.warn(`MongoDB Connection Warning: ${error.message}. Running in sandbox/in-memory mode.`);
    }
};

// Product Schema
const productSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String, required: true },
    image: { type: String, required: true },
    description: { type: String, required: true },
    badge: {
        type: { type: String },
        text: { type: String },
        icon: { type: String }
    }
});

// Order Schema
const orderSchema = new mongoose.Schema({
    orderId: { type: String, required: true, unique: true },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, required: true },
    deliveryAddress: { type: String, required: true },
    city: { type: String },
    state: { type: String },
    pincode: { type: String },
    specialInstructions: { type: String },
    items: [
        {
            id: { type: String },
            name: { type: String },
            price: { type: Number },
            quantity: { type: Number },
            image: { type: String },
            category: { type: String }
        }
    ],
    totalAmount: { type: Number, required: true },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    status: { type: String, enum: ['pending', 'packed', 'shipped', 'delivered'], default: 'pending' },
    createdAt: { type: Date, default: Date.now }
});

// Custom Order Schema
const customOrderSchema = new mongoose.Schema({
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    productIdea: { type: String, required: true },
    sizeRequirement: { type: String },
    colorPreference: { type: String },
    quantity: { type: Number, default: 1 },
    referenceImage: { type: String }, // Base64 or filename
    budgetRange: { type: String },
    deliveryAddress: { type: String },
    createdAt: { type: Date, default: Date.now }
});

// Admin Schema
const adminSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});

const Product = mongoose.model('Product', productSchema);
const Order = mongoose.model('Order', orderSchema);
const CustomOrder = mongoose.model('CustomOrder', customOrderSchema);
const Admin = mongoose.model('Admin', adminSchema);

module.exports = {
    connectDB,
    Product,
    Order,
    CustomOrder,
    Admin
};
