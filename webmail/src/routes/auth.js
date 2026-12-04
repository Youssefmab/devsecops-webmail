const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { logger } = require('../utils/logger');
const { loginAttempts, activeUsers } = require('../utils/metrics');

// In-memory user store (demo only — replace with real DB in production)
const users = new Map();

// Seed a demo user
(async () => {
  const hash = await bcrypt.hash('Demo1234!', 12);
  users.set('demo@webmail.local', { email: 'demo@webmail.local', password: hash, name: 'Demo User' });
})();

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/mail/inbox');
  res.render('login', { error: null, csrfToken: req.session.csrfToken });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    loginAttempts.inc({ status: 'invalid_input' });
    return res.render('login', { error: 'Email and password are required.' });
  }

  const user = users.get(email.toLowerCase());
  if (!user) {
    loginAttempts.inc({ status: 'user_not_found' });
    logger.warn('Login failed: user not found', { email });
    return res.render('login', { error: 'Invalid credentials.' });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    loginAttempts.inc({ status: 'wrong_password' });
    logger.warn('Login failed: wrong password', { email });
    return res.render('login', { error: 'Invalid credentials.' });
  }

  loginAttempts.inc({ status: 'success' });
  req.session.user = { email: user.email, name: user.name };
  activeUsers.inc();
  logger.info('User logged in', { email: user.email });
  res.redirect('/mail/inbox');
});

router.get('/logout', (req, res) => {
  if (req.session.user) {
    logger.info('User logged out', { email: req.session.user.email });
    activeUsers.dec();
  }
  req.session.destroy(() => {
    res.redirect('/auth/login');
  });
});

router.get('/register', (req, res) => {
  res.render('register', { error: null });
});

router.post('/register', async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    return res.render('register', { error: 'All fields are required.' });
  }

  if (password.length < 8) {
    return res.render('register', { error: 'Password must be at least 8 characters.' });
  }

  if (users.has(email.toLowerCase())) {
    return res.render('register', { error: 'Email already registered.' });
  }

  const hash = await bcrypt.hash(password, 12);
  users.set(email.toLowerCase(), { email: email.toLowerCase(), password: hash, name });
  logger.info('New user registered', { email });
  res.redirect('/auth/login');
});

module.exports = router;
