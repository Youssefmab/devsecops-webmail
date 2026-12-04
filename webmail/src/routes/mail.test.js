const request = require('supertest');
const app = require('../index');

// Helper: authenticated agent
async function loginAgent() {
  const agent = request.agent(app);
  await agent.post('/auth/login').send({ email: 'demo@webmail.local', password: 'Demo1234!' });
  return agent;
}

describe('Mail Routes', () => {

  describe('GET /mail/inbox', () => {
    it('redirects unauthenticated user to login', async () => {
      const res = await request(app).get('/mail/inbox');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/auth/login');
    });

    it('returns 200 for authenticated user', async () => {
      const agent = await loginAgent();
      const res = await agent.get('/mail/inbox');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Inbox');
    });
  });

  describe('GET /mail/compose', () => {
    it('returns 200 compose page for authenticated user', async () => {
      const agent = await loginAgent();
      const res = await agent.get('/mail/compose');
      expect(res.status).toBe(200);
      expect(res.text).toContain('New Email');
    });
  });

  describe('POST /mail/send', () => {
    it('sends email successfully with valid fields', async () => {
      const agent = await loginAgent();
      const res = await agent.post('/mail/send').send({
        to: 'recipient@example.com',
        subject: 'Test Subject',
        body: 'Test email body'
      });
      expect(res.status).toBe(200);
      expect(res.text).toContain('Email sent to');
    });

    it('returns error on missing fields', async () => {
      const agent = await loginAgent();
      const res = await agent.post('/mail/send').send({ to: 'test@example.com' });
      expect(res.status).toBe(200);
      expect(res.text).toContain('required');
    });

    it('returns error on invalid email address', async () => {
      const agent = await loginAgent();
      const res = await agent.post('/mail/send').send({
        to: 'not-an-email',
        subject: 'Test',
        body: 'Body'
      });
      expect(res.status).toBe(200);
      expect(res.text).toContain('Invalid recipient');
    });
  });

  describe('GET /mail/email/:id', () => {
    it('returns 200 for existing email', async () => {
      const agent = await loginAgent();
      const res = await agent.get('/mail/email/1');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Welcome');
    });

    it('returns 404 for unknown email id', async () => {
      const agent = await loginAgent();
      const res = await agent.get('/mail/email/9999');
      expect(res.status).toBe(404);
    });
  });

  describe('GET /mail/sent', () => {
    it('returns sent folder page', async () => {
      const agent = await loginAgent();
      const res = await agent.get('/mail/sent');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Sent Mail');
    });
  });
});
