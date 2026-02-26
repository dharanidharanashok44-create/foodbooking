const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const cors = require('cors');
const path = require('path');
const app = express();

app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/foodbooking');

// ============================================
// SCHEMAS
// ============================================

// User Schema with bookings embedded
const UserSchema = new mongoose.Schema({
  hotel: String,
  name: String,
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  phone: String,
  bookings: [{
    orderId: String,
    items: [{
      name: String,
      price: Number,
      qty: Number
    }],
    total: Number,
    deliveryAddress: String,
    phone: String,
    status: { type: String, default: 'pending' },
    createdAt: { type: Date, default: Date.now }
  }]
});

const User = mongoose.model('User', UserSchema);

// Menu Schema
const MenuSchema = new mongoose.Schema({
  category: String,
  items: [{
    id: Number,
    name: String,
    price: Number,
    category: String
  }]
});

const Menu = mongoose.model('Menu', MenuSchema);

// Cart Schema (optional - can also use in-memory or session)
const CartSchema = new mongoose.Schema({
  email: { type: String, required: true },
  items: [{
    name: String,
    price: Number,
    qty: Number
  }],
  updatedAt: { type: Date, default: Date.now }
});

const Cart = mongoose.model('Cart', CartSchema);

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Signup route
app.post('/signup', async (req, res) => {
  try {
    const { hotel, name, email, password, phone } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user with empty bookings array
    const user = new User({ 
      hotel, 
      name, 
      email, 
      password: hashedPassword, 
      phone,
      bookings: []  // Initialize empty bookings
    });
    await user.save();

    res.json({ message: 'User registered successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Login route
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid password' });
    }

    // Successful login response with user data
    res.json({ 
      message: 'Login successful',
      user: {
        name: user.name,
        email: user.email,
        hotel: user.hotel,
        phone: user.phone,
        bookings: user.bookings
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// ============================================
// MENU ROUTES
// ============================================

// Get all menu items
app.get('/api/menu', async (req, res) => {
  try {
    let menuItems = await Menu.find();
    
    // If menu doesn't exist, initialize with default items
    if (menuItems.length === 0) {
      const defaultMenu = [
        {
          category: 'breakfast',
          items: [
            { id: 1, name: 'Dosa', price: 80, category: 'Breakfast' },
            { id: 2, name: 'Idli', price: 60, category: 'Breakfast' },
            { id: 3, name: 'Poha', price: 50, category: 'Breakfast' },
            { id: 4, name: 'Upma', price: 55, category: 'Breakfast' },
            { id: 5, name: 'Appam', price: 70, category: 'Breakfast' },
            { id: 6, name: 'Paratha', price: 80, category: 'Breakfast' },
            { id: 7, name: 'Pesarattu', price: 75, category: 'Breakfast' },
            { id: 8, name: 'Pongal', price: 65, category: 'Breakfast' },
            { id: 9, name: 'Chole Bhature', price: 120, category: 'Breakfast' },
            { id: 10, name: 'Medu Vada', price: 55, category: 'Breakfast' }
          ]
        },
        {
          category: 'lunch',
          items: [
            { id: 11, name: 'Biryani', price: 250, category: 'Lunch' },
            { id: 12, name: 'Fried Rice', price: 180, category: 'Lunch' },
            { id: 13, name: 'Curd Rice', price: 90, category: 'Lunch' },
            { id: 14, name: 'Sambar Rice', price: 120, category: 'Lunch' },
            { id: 15, name: 'Lemon Rice', price: 100, category: 'Lunch' },
            { id: 16, name: 'Tomato Rice', price: 110, category: 'Lunch' },
            { id: 17, name: 'Chicken Fried Rice', price: 200, category: 'Lunch' },
            { id: 18, name: 'Veg Fried Rice', price: 150, category: 'Lunch' },
            { id: 19, name: 'Veg Biryani', price: 200, category: 'Lunch' },
            { id: 20, name: 'Mutton Biryani', price: 280, category: 'Lunch' }
          ]
        },
        {
          category: 'dinner',
          items: [
            { id: 21, name: 'Cheese Pizza', price: 299, category: 'Dinner' },
            { id: 22, name: 'Chicken Burger', price: 199, category: 'Dinner' },
            { id: 23, name: 'Pasta', price: 180, category: 'Dinner' },
            { id: 24, name: 'Noodles', price: 160, category: 'Dinner' },
            { id: 25, name: 'Shawarma', price: 200, category: 'Dinner' }
          ]
        },
        {
          category: 'snacks',
          items: [
            { id: 31, name: 'Samosa', price: 40, category: 'Snacks' },
            { id: 32, name: 'Pakora', price: 50, category: 'Snacks' },
            { id: 33, name: 'Bhel Puri', price: 60, category: 'Snacks' },
            { id: 34, name: 'Momos', price: 70, category: 'Snacks' },
            { id: 35, name: 'Pav Bhaji', price: 90, category: 'Snacks' }
          ]
        }
      ];
      
      await Menu.insertMany(defaultMenu);
      menuItems = await Menu.find();
    }
    
    // Format response as object with categories
    const formattedMenu = {};
    menuItems.forEach(menu => {
      formattedMenu[menu.category] = menu.items;
    });
    
    res.json(formattedMenu);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get menu items by category
app.get('/api/menu/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const menu = await Menu.findOne({ category: category.toLowerCase() });
    
    if (!menu) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    res.json(menu.items);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================================
// CART ROUTES
// ============================================

// Get user's cart
app.get('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const cart = await Cart.findOne({ email });
    
    res.json(cart ? cart.items : []);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add item to cart
app.post('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const { name, price, qty } = req.body;
    
    let cart = await Cart.findOne({ email });
    
    if (!cart) {
      // Create new cart
      cart = new Cart({ email, items: [{ name, price, qty: qty || 1 }] });
    } else {
      // Update existing cart
      const existingItemIndex = cart.items.findIndex(item => item.name === name);
      
      if (existingItemIndex !== -1) {
        cart.items[existingItemIndex].qty += qty || 1;
      } else {
        cart.items.push({ name, price, qty: qty || 1 });
      }
    }
    
    cart.updatedAt = Date.now();
    await cart.save();
    
    res.json({ message: 'Item added to cart', cart: cart.items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update cart item quantity
app.put('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const { name, qty } = req.body;
    
    const cart = await Cart.findOne({ email });
    
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }
    
    const itemIndex = cart.items.findIndex(item => item.name === name);
    
    if (itemIndex === -1) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }
    
    if (qty <= 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].qty = qty;
    }
    
    cart.updatedAt = Date.now();
    await cart.save();
    
    res.json({ message: 'Cart updated', cart: cart.items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove item from cart
app.delete('/api/cart/:email/:itemName', async (req, res) => {
  try {
    const { email, itemName } = req.params;
    
    const cart = await Cart.findOne({ email });
    
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }
    
    cart.items = cart.items.filter(item => item.name !== decodeURIComponent(itemName));
    cart.updatedAt = Date.now();
    await cart.save();
    
    res.json({ message: 'Item removed from cart', cart: cart.items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Clear cart
app.delete('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    await Cart.deleteOne({ email });
    
    res.json({ message: 'Cart cleared' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================================
// BOOKING/ORDER ROUTES
// ============================================

// Place an order (stores in user's bookings array)
app.post('/api/orders', async (req, res) => {
  try {
    const { email, items, total, deliveryAddress, phone } = req.body;
    
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Generate order ID
    const orderId = `ORD${Date.now()}-${user.bookings.length + 1}`;
    
    const newOrder = {
      orderId,
      items,
      total,
      deliveryAddress: deliveryAddress || 'N/A',
      phone: phone || 'N/A',
      status: 'pending',
      createdAt: new Date()
    };
    
    // Add order to user's bookings
    user.bookings.push(newOrder);
    await user.save();
    
    // Clear user's cart
    await Cart.deleteOne({ email });
    
    res.json({ 
      message: 'Order placed successfully', 
      order: newOrder 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's orders
app.get('/api/orders/:email', async (req, res) => {
  try {
    const { email } = req.params;
    
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user.bookings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get specific order details
app.get('/api/orders/:email/:orderId', async (req, res) => {
  try {
    const { email, orderId } = req.params;
    
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const order = user.bookings.find(booking => booking.orderId === orderId);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update order status
app.put('/api/orders/:email/:orderId/status', async (req, res) => {
  try {
    const { email, orderId } = req.params;
    const { status } = req.body;
    
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const order = user.bookings.find(booking => booking.orderId === orderId);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    order.status = status;
    await user.save();
    
    res.json({ message: 'Order status updated', orderId, status });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});
// ============================================
// CRUD ROUTES (for managing users directly)
// ============================================

// 🔹 Get all users
app.get("/api/users", async (req, res) => {
  try {
    const users = await User.find({}, "-password -bookings"); // hide password & bookings
    res.json(users);
  } catch (error) {
    console.error("❌ Error fetching users:", error);
    res.status(500).json({ message: "Error fetching users" });
  }
});

// 🔹 Get user by email
app.get("/api/users/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const user = await User.findOne({ email }, "-password -bookings");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    console.error("❌ Error fetching user:", error);
    res.status(500).json({ message: "Error fetching user" });
  }
});

// 🔹 Update user (like updating name in Redis)
app.put("/api/users/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const { hotel, name, phone, password } = req.body;

    // Prepare updated data
    const updateData = { hotel, name, phone };
    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      updateData.password = hashed;
    }

    const updatedUser = await User.findOneAndUpdate(
      { email },
      updateData,
      { new: true }
    );

    if (!updatedUser)
      return res.status(404).json({ message: "User not found" });

    res.json({
      message: "User updated successfully",
      user: {
        hotel: updatedUser.hotel,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
      },
    });
  } catch (error) {
    console.error("❌ Error updating user:", error);
    res.status(500).json({ message: "Error updating user" });
  }
});

// 🔹 Delete user (like DEL user:email in Redis)
app.delete("/api/users/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const deletedUser = await User.findOneAndDelete({ email });
    if (!deletedUser)
      return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("❌ Error deleting user:", error);
    res.status(500).json({ message: "Error deleting user" });
  }
});
app.get("/api/users/:email/bookings", async (req, res) => {
  try {
    const { email } = req.params;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user.bookings);
  } catch (err) {
    console.error("❌ Error fetching bookings:", err);
    res.status(500).json({ message: "Server error" });
  }
});
// 🟢 Update booking
app.put("/api/bookings/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { total, status } = req.body;
    const updated = await Booking.findByIdAndUpdate(
      id,
      { total, status },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Failed to update booking" });
  }
});


// Delete a specific booking
app.delete("/api/users/:email/bookings/:orderId", async (req, res) => {
  try {
    const { email, orderId } = req.params;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.bookings = user.bookings.filter((b) => b.orderId !== orderId);
    await user.save();
    res.json({ message: "Booking deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting booking:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// Start server on port 8000
app.listen(8000, () => {
  console.log('Server is running on port 8000');
});
