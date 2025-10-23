const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const mongoose = require('mongoose');

describe('Auth API', () => {
  let server;
  
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/building_mgmt_platform_test';
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    // Start server
    server = app.listen(process.env.PORT || 3001);
  });
  
  afterAll(async () => {
    // Close server connection
    await server.close();
    
    // Close database connection
    await mongoose.connection.close();
  });
  
  beforeEach(async () => {
    // Clear database before each test
    await User.deleteMany({});
    await Organization.deleteMany({});
  });
  
  describe('POST /api/auth/register', () => {
    it('should register a new user and create organization', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
          organizationName: 'Test Organization',
        });
      
      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.name).toBe('Test User');
      expect(res.body.data.user.email).toBe('test@example.com');
      expect(res.body.data.user.role).toBe('org_admin');
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      
      // Check if organization was created
      const organization = await Organization.findOne({ name: 'Test Organization' });
      expect(organization).toBeTruthy();
    });
    
    it('should return error for duplicate email', async () => {
      // Create a user first
      await User.create({
        name: 'Existing User',
        email: 'test@example.com',
        password: 'password123',
        organizationId: new mongoose.Types.ObjectId(),
      });
      
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
          organizationName: 'Test Organization',
        });
      
      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('User already exists');
    });
    
    it('should return error for invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'invalid-email',
          password: 'password123',
          organizationName: 'Test Organization',
        });
      
      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
      expect(res.body.details).toBeDefined();
    });
    
    it('should return error for short password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: '123',
          organizationName: 'Test Organization',
        });
      
      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
      expect(res.body.details).toBeDefined();
    });
  });
  
  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a user for login tests
      const organization = await Organization.create({
        name: 'Test Organization',
      });
      
      await User.create({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        organizationId: organization._id,
      });
    });
    
    it('should login a user with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        });
      
      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('test@example.com');
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    });
    
    it('should return error for invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123',
        });
      
      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Invalid credentials');
    });
    
    it('should return error for invalid password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword',
        });
      
      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Invalid credentials');
    });
    
    it('should return error for inactive user', async () => {
      // Deactivate user
      await User.findOneAndUpdate(
        { email: 'test@example.com' },
        { isActive: false }
      );
      
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        });
      
      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Account is disabled');
    });
  });
  
  describe('POST /api/auth/refresh-token', () => {
    let refreshToken;
    
    beforeEach(async () => {
      // Create a user and get refresh token
      const organization = await Organization.create({
        name: 'Test Organization',
      });
      
      const user = await User.create({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        organizationId: organization._id,
      });
      
      refreshToken = user.generateRefreshToken();
      user.refreshToken = refreshToken;
      await user.save();
    });
    
    it('should refresh token with valid refresh token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh-token')
        .send({
          refreshToken,
        });
      
      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    });
    
    it('should return error for invalid refresh token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh-token')
        .send({
          refreshToken: 'invalid-token',
        });
      
      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Invalid refresh token');
    });
  });
});