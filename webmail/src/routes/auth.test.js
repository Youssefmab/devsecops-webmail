const request = require('supertest');
const app = require('../index');

describe('Auth Routes', () => {

  describe('GET /auth/login', () => {
    it('returns 200 and login page', async () => {
      const res = await request(app).get('/auth/login');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Sign In');
    });

    it('redirects to inbox if already logged in', async () => {
      const agent = request.agent(app);
      await agent.post('/auth/login').send({ email: 'demo@webmail.local', password: 'Demo1234!' });
      const res = await agent.get('/auth/login');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/mail/inbox');
    });
  });

  describe('POST /auth/login', () => {
    it('redirects to inbox on valid credentials', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'demo@webmail.local', password: 'Demo1234!' });
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/mail/inbox');
    });

    it('returns 200 with error on wrong password', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'demo@webmail.local', password: 'wrongpass' });
      expect(res.status).toBe(200);
      expect(res.text).toContain('Invalid credentials');
    });

    it('returns 200 with error on unknown email', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'unknown@webmail.local', password: 'Demo1234!' });
      expect(res.status).toBe(200);
      expect(res.text).toContain('Invalid credentials');
    });

    it('returns error when fields are missing', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'demo@webmail.local' });
      expect(res.status).toBe(200);
      expect(res.text).toContain('required');
    });
  });

  describe('GET /auth/logout', () => {
    it('destroys session and redirects to login', async () => {
      const agent = request.agent(app);
      await agent.post('/auth/login').send({ email: 'demo@webmail.local', password: 'Demo1234!' });
      const res = await agent.get('/auth/logout');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/auth/login');
    });
  });

  describe('POST /auth/register', () => {
    it('registers a new user and redirects to login', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ name: 'Test User', email: `test${Date.now()}@webmail.local`, password: 'SecurePass1!' });
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/auth/login');
    });

    it('rejects short password', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ name: 'Test', email: 'test@webmail.local', password: 'short' });
      expect(res.status).toBe(200);
      expect(res.text).toContain('8 characters');
    });

    it('rejects duplicate email', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ name: 'Demo', email: 'demo@webmail.local', password: 'Demo1234!' });
      expect(res.status).toBe(200);
      expect(res.text).toContain('already registered');
    });
  });
});
