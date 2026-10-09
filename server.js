import express from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.SECRET_KEY || 'novashop-super-secret-jwt-key';

// Template engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: process.env.SECRET_KEY || 'novashop-session-secret-key-12345',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Static files
app.use('/static', express.static(path.join(__dirname, 'static')));
app.use('/css', express.static(path.join(__dirname, 'static', 'css')));

// ==========================================
// In-Memory Data Store (Seeded from fixtures)
// ==========================================
const siteSettings = {
  site_name: 'NovaShop',
  hero_title: 'Build, sell and scale with confidence',
  hero_subtitle: 'Production-ready e-commerce platform with catalog, cart, checkout, user authentication, blog, contact, and REST API.'
};

const categories = [
  { id: 1, name: 'Electronics', slug: 'electronics' },
  { id: 2, name: 'Accessories', slug: 'accessories' }
];

const products = [
  {
    id: 1,
    category_id: 1,
    name: 'Nova Headphones',
    slug: 'nova-headphones',
    description: 'Premium wireless headphones with clean sound, active noise cancellation, and modern ergonomic design.',
    price: 129.99,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
    stock: 25,
    is_active: true,
    is_featured: true,
    created_at: '2026-04-16T00:00:00Z'
  },
  {
    id: 2,
    category_id: 2,
    name: 'Nova Keyboard',
    slug: 'nova-keyboard',
    description: 'Minimal mechanical keyboard with hot-swappable switches designed for developers and creators.',
    price: 89.99,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80',
    stock: 40,
    is_active: true,
    is_featured: true,
    created_at: '2026-04-16T00:00:00Z'
  },
  {
    id: 3,
    category_id: 1,
    name: 'Nova Smartwatch Pro',
    slug: 'nova-smartwatch-pro',
    description: 'All-day battery life, optical heart rate sensor, fitness tracking, and high-resolution OLED display.',
    price: 199.99,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
    stock: 18,
    is_active: true,
    is_featured: true,
    created_at: '2026-04-17T00:00:00Z'
  },
  {
    id: 4,
    category_id: 2,
    name: 'Nova USB-C Hub 7-in-1',
    slug: 'nova-usbc-hub',
    description: 'Dual 4K HDMI, 100W Power Delivery charging, SD/TF card slot, and high-speed data transfer ports.',
    price: 49.99,
    image: 'https://images.unsplash.com/photo-1618424181497-157f25b6ddd5?w=600&q=80',
    stock: 30,
    is_active: true,
    is_featured: false,
    created_at: '2026-04-18T00:00:00Z'
  }
];

const blogPosts = [
  {
    id: 1,
    title: 'How to launch your first store',
    slug: 'launch-your-first-django-store',
    excerpt: 'A quick guide to customizing products, checkout, and deployment.',
    content: 'Learn how to manage products, customize templates for your brand, configure checkout workflows, and deploy securely. This guide walks you through the key modules of our platform: user authentication, session cart management, and seamless order fulfillment.',
    image: '',
    is_published: true,
    created_at: '2026-04-16T00:00:00Z'
  },
  {
    id: 2,
    title: 'Optimizing E-Commerce Conversion Rates',
    slug: 'optimizing-ecommerce-conversion-rates',
    excerpt: 'Tips for frictionless checkout, clear product imagery, and speed.',
    content: 'Discover key patterns to improve cart retention, streamline checkout flows, and deliver delightful shopping experiences for your customers. Learn why responsive design and rapid page loads directly translate into higher conversion rates.',
    image: '',
    is_published: true,
    created_at: '2026-04-18T00:00:00Z'
  }
];

const users = [
  {
    id: 1,
    username: 'demo_user',
    email: 'demo@example.com',
    passwordHash: bcrypt.hashSync('demo123', 10),
    first_name: 'Demo',
    last_name: 'User'
  }
];

const orders = [
  {
    id: 101,
    user_id: 1,
    full_name: 'Demo Customer',
    email: 'demo@example.com',
    phone: '+1 555-0142',
    address: '742 Evergreen Terrace',
    city: 'Springfield',
    postal_code: '97477',
    status: 'paid',
    total: 129.99,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    items: [
      { product_id: 1, name: 'Nova Headphones', price: 129.99, quantity: 1 }
    ]
  }
];

const contactMessages = [];

// ==========================================
// View State Middleware
// ==========================================
app.use((req, res, next) => {
  if (!req.session.cart) {
    req.session.cart = {};
  }
  
  // Flash messages
  res.locals.messages = req.session.flashMessages || [];
  req.session.flashMessages = [];

  // Calculate cart count
  const cartValues = Object.values(req.session.cart);
  res.locals.cartCount = cartValues.reduce((sum, q) => sum + q, 0);

  // Authenticated user
  if (req.session.userId) {
    res.locals.user = users.find(u => u.id === req.session.userId) || null;
  } else {
    res.locals.user = null;
  }

  res.locals.currentCategory = null;
  res.locals.site_settings = siteSettings;
  next();
});

function flash(req, type, text) {
  if (!req.session.flashMessages) {
    req.session.flashMessages = [];
  }
  req.session.flashMessages.push({ type, text });
}

// ==========================================
// Core Routes
// ==========================================
app.get('/', (req, res) => {
  const featured = products.filter(p => p.is_active && p.is_featured);
  const latest = blogPosts.filter(p => p.is_published).slice(0, 3);
  res.render('core/home', {
    featured_products: featured,
    latest_posts: latest
  });
});

app.get('/about', (req, res) => {
  res.render('core/about');
});

// ==========================================
// Shop Routes
// ==========================================
app.get('/shop', (req, res) => {
  const categorySlug = req.query.category;
  let filteredProducts = products.filter(p => p.is_active);

  if (categorySlug) {
    const category = categories.find(c => c.slug === categorySlug);
    if (category) {
      filteredProducts = filteredProducts.filter(p => p.category_id === category.id);
    }
  }

  res.render('shop/product_list', {
    products: filteredProducts,
    categories,
    currentCategory: categorySlug || null
  });
});

app.get('/shop/product/:slug', (req, res) => {
  const product = products.find(p => p.slug === req.params.slug && p.is_active);
  if (!product) {
    return res.status(404).redirect('/shop');
  }
  const category = categories.find(c => c.id === product.category_id) || null;
  res.render('shop/product_detail', { product, category });
});

app.get('/shop/cart', (req, res) => {
  const cart = req.session.cart || {};
  const items = [];
  let total = 0;

  for (const [productId, quantity] of Object.entries(cart)) {
    const product = products.find(p => p.id === parseInt(productId));
    if (product) {
      const subtotal = product.price * quantity;
      total += subtotal;
      items.push({
        product,
        quantity,
        subtotal
      });
    }
  }

  res.render('shop/cart', { items, total });
});

app.get('/shop/cart/add/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  const product = products.find(p => p.id === productId && p.is_active);

  if (product) {
    const cart = req.session.cart || {};
    cart[productId] = (cart[productId] || 0) + 1;
    req.session.cart = cart;
    flash(req, 'success', `"${product.name}" added to your cart.`);
  }

  res.redirect('/shop/cart');
});

app.get('/shop/cart/remove/:id', (req, res) => {
  const productId = parseInt(req.params.id);
  if (req.session.cart && req.session.cart[productId]) {
    delete req.session.cart[productId];
    flash(req, 'info', 'Item removed from your cart.');
  }
  res.redirect('/shop/cart');
});

app.get('/shop/checkout', (req, res) => {
  const cart = req.session.cart || {};
  const items = [];
  let total = 0;

  for (const [productId, quantity] of Object.entries(cart)) {
    const product = products.find(p => p.id === parseInt(productId));
    if (product) {
      const subtotal = product.price * quantity;
      total += subtotal;
      items.push({ product, quantity, subtotal });
    }
  }

  if (items.length === 0) {
    flash(req, 'warning', 'Your shopping cart is empty.');
    return res.redirect('/shop');
  }

  res.render('shop/checkout', { items, total });
});

app.post('/shop/checkout', (req, res) => {
  const cart = req.session.cart || {};
  const { full_name, email, phone, address, city, postal_code } = req.body;

  const items = [];
  let total = 0;

  for (const [productId, quantity] of Object.entries(cart)) {
    const product = products.find(p => p.id === parseInt(productId));
    if (product) {
      const subtotal = product.price * quantity;
      total += subtotal;
      items.push({
        product_id: product.id,
        name: product.name,
        price: product.price,
        quantity
      });

      // Update in-memory stock
      if (product.stock >= quantity) {
        product.stock -= quantity;
      }
    }
  }

  if (items.length === 0) {
    flash(req, 'warning', 'Your cart is empty.');
    return res.redirect('/shop');
  }

  const orderId = orders.length + 101;
  const newOrder = {
    id: orderId,
    user_id: req.session.userId || null,
    full_name: full_name || 'Guest Customer',
    email: email || '',
    phone: phone || '',
    address: address || '',
    city: city || '',
    postal_code: postal_code || '',
    status: 'paid', // Immediately confirmed in test environment
    total,
    created_at: new Date().toISOString(),
    items
  };

  orders.push(newOrder);

  // Clear cart
  req.session.cart = {};
  flash(req, 'success', `Order #${orderId} placed successfully!`);
  res.redirect(`/shop/checkout/success/${orderId}`);
});

app.get('/shop/checkout/success/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  const order = orders.find(o => o.id === orderId);

  if (!order) {
    return res.redirect('/shop');
  }

  res.render('shop/checkout_success', { order });
});

// ==========================================
// Blog Routes
// ==========================================
app.get('/blog', (req, res) => {
  const posts = blogPosts.filter(p => p.is_published);
  res.render('blog/post_list', { posts });
});

app.get('/blog/:slug', (req, res) => {
  const post = blogPosts.find(p => p.slug === req.params.slug && p.is_published);
  if (!post) {
    return res.status(404).redirect('/blog');
  }
  res.render('blog/post_detail', { post });
});

// ==========================================
// Contact Routes
// ==========================================
app.get('/contact', (req, res) => {
  res.render('contact/contact');
});

app.post('/contact', (req, res) => {
  const { name, email, subject, message } = req.body;
  contactMessages.push({
    id: contactMessages.length + 1,
    name,
    email,
    subject,
    message,
    created_at: new Date().toISOString()
  });

  flash(req, 'success', 'Thank you! Your message has been sent successfully.');
  res.redirect('/contact');
});

// ==========================================
// Accounts Routes
// ==========================================
app.get('/accounts/login', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/accounts/dashboard');
  }
  res.render('accounts/login');
});

app.post('/accounts/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username || u.email === username);

  if (user && bcrypt.compareSync(password, user.passwordHash)) {
    req.session.userId = user.id;
    flash(req, 'success', `Welcome back, ${user.username}!`);
    return res.redirect('/accounts/dashboard');
  }

  flash(req, 'warning', 'Invalid username or password.');
  res.redirect('/accounts/login');
});

app.get('/accounts/register', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/accounts/dashboard');
  }
  res.render('accounts/register');
});

app.post('/accounts/register', (req, res) => {
  const { username, email, first_name, last_name, password } = req.body;

  if (!username || !password || !email) {
    flash(req, 'warning', 'Please provide username, email, and password.');
    return res.redirect('/accounts/register');
  }

  const existing = users.find(u => u.username === username || u.email === email);
  if (existing) {
    flash(req, 'warning', 'Username or email already in use.');
    return res.redirect('/accounts/register');
  }

  const newUser = {
    id: users.length + 1,
    username,
    email,
    first_name: first_name || '',
    last_name: last_name || '',
    passwordHash: bcrypt.hashSync(password, 10)
  };

  users.push(newUser);
  req.session.userId = newUser.id;

  flash(req, 'success', 'Account created successfully!');
  res.redirect('/accounts/dashboard');
});

app.post('/accounts/logout', (req, res) => {
  req.session.userId = null;
  flash(req, 'info', 'You have been logged out.');
  res.redirect('/');
});

app.get('/accounts/logout', (req, res) => {
  req.session.userId = null;
  flash(req, 'info', 'You have been logged out.');
  res.redirect('/');
});

app.get('/accounts/dashboard', (req, res) => {
  if (!req.session.userId) {
    flash(req, 'info', 'Please sign in to access your dashboard.');
    return res.redirect('/accounts/login');
  }

  const user = users.find(u => u.id === req.session.userId);
  const userOrders = orders.filter(o => o.user_id === req.session.userId);

  res.render('accounts/dashboard', {
    user,
    orders: userOrders
  });
});

// ==========================================
// REST API Routes
// ==========================================
app.get('/api/products', (req, res) => {
  const activeProducts = products.filter(p => p.is_active);
  res.json(activeProducts);
});

app.get('/api/products/:slug', (req, res) => {
  const product = products.find(p => p.slug === req.params.slug && p.is_active);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

app.get('/api/blog', (req, res) => {
  const activePosts = blogPosts.filter(p => p.is_published);
  res.json(activePosts);
});

app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const existing = users.find(u => u.username === username);
  if (existing) {
    return res.status(400).json({ error: 'User already exists' });
  }

  const newUser = {
    id: users.length + 1,
    username,
    email: email || '',
    passwordHash: bcrypt.hashSync(password, 10),
    first_name: '',
    last_name: ''
  };

  users.push(newUser);
  res.status(201).json({
    id: newUser.id,
    username: newUser.username,
    email: newUser.email
  });
});

app.post('/api/token', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username || u.email === username);

  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ detail: 'No active account found with the given credentials' });
  }

  const access = jwt.sign({ user_id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
  const refresh = jwt.sign({ user_id: user.id }, JWT_SECRET, { expiresIn: '7d' });

  res.json({ access, refresh });
});

app.post('/api/token/refresh', (req, res) => {
  const { refresh } = req.body;
  if (!refresh) {
    return res.status(400).json({ detail: 'Refresh token required' });
  }

  try {
    const decoded = jwt.verify(refresh, JWT_SECRET);
    const user = users.find(u => u.id === decoded.user_id);
    if (!user) {
      return res.status(401).json({ detail: 'User not found' });
    }
    const access = jwt.sign({ user_id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ access });
  } catch (err) {
    return res.status(401).json({ detail: 'Token is invalid or expired' });
  }
});

app.get('/api/orders', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const userOrders = orders.filter(o => o.user_id === decoded.user_id);
      return res.json(userOrders);
    } catch {
      return res.status(401).json({ detail: 'Authentication credentials were not provided or invalid.' });
    }
  }

  if (req.session.userId) {
    const userOrders = orders.filter(o => o.user_id === req.session.userId);
    return res.json(userOrders);
  }

  res.status(401).json({ detail: 'Authentication credentials were not provided.' });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`NovaShop server running on http://0.0.0.0:${PORT}`);
});
