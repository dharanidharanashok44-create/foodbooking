 import express from 'express';
import { createClient } from 'redis';
import bcrypt from 'bcrypt';

const app = express();
const PORT = 3000;

app.use(express.static('public'));
app.use(express.json());

const client = createClient();
client.on('error', (err) => console.error('Redis Client Error', err));
await client.connect();

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Sign-up route
app.post('/signup', async (req, res) => {
  const { hotel, name, email, password, phone } = req.body;
  const userKey = `user:${email}`;

  try {
    const exists = await client.exists(userKey);
    if (exists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await client.hSet(userKey, {
      hotel,
      name,
      email,
      password: hashedPassword,
      phone,
      bookings: JSON.stringify([]) // Initialize empty bookings array
    });
    res.json({ message: 'User registered successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login route
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const userKey = `user:${email}`;

  try {
    const user = await client.hGetAll(userKey);
    if (!user || Object.keys(user).length === 0) {
      return res.status(400).json({ message: 'User not found' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ message: 'Invalid password' });
    }

    res.json({ 
      message: 'Login successful',
      user: {
        name: user.name,
        email: user.email,
        hotel: user.hotel,
        phone: user.phone,
        bookings: JSON.parse(user.bookings || '[]')
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================================
// MENU ROUTES
// ============================================

app.get('/api/menu', async (req, res) => {
  try {
    const menuItems = await client.get('menu:items');
    
    if (!menuItems) {
      const defaultMenu = {
        breakfast: [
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
        ],
        lunch: [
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
        ],
        dinner: [
          { id: 21, name: 'Cheese Pizza', price: 299, category: 'Dinner' },
          { id: 22, name: 'Chicken Burger', price: 199, category: 'Dinner' },
          { id: 23, name: 'Pasta', price: 180, category: 'Dinner' },
          { id: 24, name: 'Noodles', price: 160, category: 'Dinner' },
          { id: 25, name: 'Shawarma', price: 200, category: 'Dinner' }
        ],
        snacks: [
          { id: 31, name: 'Samosa', price: 40, category: 'Snacks' },
          { id: 32, name: 'Pakora', price: 50, category: 'Snacks' },
          { id: 33, name: 'Bhel Puri', price: 60, category: 'Snacks' },
          { id: 34, name: 'Momos', price: 70, category: 'Snacks' },
          { id: 35, name: 'Pav Bhaji', price: 90, category: 'Snacks' }
        ]
      };
      
      await client.set('menu:items', JSON.stringify(defaultMenu));
      return res.json(defaultMenu);
    }
    
    res.json(JSON.parse(menuItems));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/menu/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const menuItems = await client.get('menu:items');
    
    if (!menuItems) {
      return res.status(404).json({ message: 'Menu not found' });
    }
    
    const menu = JSON.parse(menuItems);
    const categoryItems = menu[category.toLowerCase()];
    
    if (!categoryItems) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    res.json(categoryItems);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================================
// CART ROUTES
// ============================================

app.get('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const cartKey = `cart:${email}`;
    
    const cart = await client.get(cartKey);
    res.json(cart ? JSON.parse(cart) : []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const { name, price, qty } = req.body;
    const cartKey = `cart:${email}`;
    
    let cart = await client.get(cartKey);
    cart = cart ? JSON.parse(cart) : [];
    
    const existingItemIndex = cart.findIndex(item => item.name === name);
    
    if (existingItemIndex !== -1) {
      cart[existingItemIndex].qty += qty || 1;
    } else {
      cart.push({ name, price, qty: qty || 1 });
    }
    
    await client.set(cartKey, JSON.stringify(cart));
    res.json({ message: 'Item added to cart', cart });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

app.put('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const { name, qty } = req.body;
    const cartKey = `cart:${email}`;
    
    let cart = await client.get(cartKey);
    cart = cart ? JSON.parse(cart) : [];
    
    const itemIndex = cart.findIndex(item => item.name === name);
    
    if (itemIndex === -1) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }
    
    if (qty <= 0) {
      cart.splice(itemIndex, 1);
    } else {
      cart[itemIndex].qty = qty;
    }
    
    await client.set(cartKey, JSON.stringify(cart));
    res.json({ message: 'Cart updated', cart });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

app.delete('/api/cart/:email/:itemName', async (req, res) => {
  try {
    const { email, itemName } = req.params;
    const cartKey = `cart:${email}`;
    
    let cart = await client.get(cartKey);
    cart = cart ? JSON.parse(cart) : [];
    
    cart = cart.filter(item => item.name !== decodeURIComponent(itemName));
    
    await client.set(cartKey, JSON.stringify(cart));
    res.json({ message: 'Item removed from cart', cart });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

app.delete('/api/cart/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const cartKey = `cart:${email}`;
    
    await client.del(cartKey);
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================================
// BOOKING/ORDER ROUTES
// ============================================

app.post('/api/orders', async (req, res) => {
  try {
    const { email, items, total, deliveryAddress, phone } = req.body;
    
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }
    
    const userKey = `user:${email}`;
    const userExists = await client.exists(userKey);
    if (!userExists) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const orderCount = await client.incr('order:count');
    const orderId = `ORD${Date.now()}-${orderCount}`;
    
    const newOrder = {
      orderId,
      items,
      total,
      deliveryAddress: deliveryAddress || 'N/A',
      phone: phone || 'N/A',
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    const user = await client.hGetAll(userKey);
    const currentBookings = JSON.parse(user.bookings || '[]');
    currentBookings.push(newOrder);
    
    await client.hSet(userKey, 'bookings', JSON.stringify(currentBookings));
    const cartKey = `cart:${email}`;
    await client.del(cartKey);
    
    res.json({ message: 'Order placed successfully', order: newOrder });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/orders/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const userKey = `user:${email}`;
    const user = await client.hGetAll(userKey);
    
    if (!user || Object.keys(user).length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const bookings = JSON.parse(user.bookings || '[]');
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================================
// ✅ NEW CRUD ROUTES (ADDED HERE)
// ============================================

// Get all users
app.get('/api/users', async (req, res) => {
  try {
    const keys = await client.keys('user:*');
    const users = [];

    for (const key of keys) {
      const user = await client.hGetAll(key);
      if (Object.keys(user).length > 0) {
        delete user.password;
        users.push(user);
      }
    }

    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching users' });
  }
});

// Update user
app.put('/api/users/:email', async (req, res) => {
  const { email } = req.params;
  const { hotel, name, phone, password } = req.body;
  const userKey = `user:${email}`;

  try {
    const exists = await client.exists(userKey);
    if (!exists) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await client.hSet(userKey, { hotel, name, phone, password: hashedPassword });
    } else {
      await client.hSet(userKey, { hotel, name, phone });
    }

    const updatedUser = await client.hGetAll(userKey);
    delete updatedUser.password;

    res.json({ message: 'User updated successfully', updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating user' });
  }
});

// Delete user
app.delete('/api/users/:email', async (req, res) => {
  const { email } = req.params;
  const userKey = `user:${email}`;

  try {
    const exists = await client.exists(userKey);
    if (!exists) {
      return res.status(404).json({ message: 'User not found' });
    }

    await client.del(userKey);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error deleting user' });
  }
});
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});               
