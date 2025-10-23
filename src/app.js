const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const logger = require('./utils/logger');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const buildingRoutes = require('./routes/buildings');
const amcRoutes = require('./routes/amcContracts');
const inventoryRoutes = require('./routes/inventory');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const tenantRoutes = require('./routes/tenants');
const invoiceRoutes = require('./routes/invoices');
const workOrderRoutes = require('./routes/workOrders');
const greenProjectRoutes = require('./routes/greenProjects');
const documentRoutes = require('./routes/documents');
const calculationRoutes = require('./routes/calculations');
const boqRoutes = require('./routes/boqs');
const vendorRoutes = require('./routes/vendors');
const productRoutes = require('./routes/products');
const rfqRoutes = require('./routes/rfqs');
const bidRoutes = require('./routes/bids');
const uploadRoutes = require('./routes/upload');
const marketplaceRoutes = require('./routes/marketplace'); // Add this line


// Create Express app
const app = express();

// Security middleware
app.use(helmet());

const allowedOrigins = (process.env.FRONTEND_URL)
  ? process.env.FRONTEND_URL.split(',')
  : ['http://localhost:8080', 'http://localhost:8081'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/buildings', buildingRoutes);
app.use('/api/amc-contracts', amcRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/green-projects', greenProjectRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/calculations', calculationRoutes);
app.use('/api/boqs', boqRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/products', productRoutes);
app.use('/api/rfqs', rfqRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/marketplace', marketplaceRoutes); 


// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
