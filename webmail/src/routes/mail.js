const express = require('express');
const router = express.Router();
const { logger } = require('../utils/logger');
const { emailsSent } = require('../utils/metrics');
const { requireAuth } = require('../middleware/middleware');

// Mock inbox data for demo
const mockEmails = [
  {
    id: '1',
    from: 'admin@webmail.local',
    to: 'demo@webmail.local',
    subject: 'Welcome to Webmail',
    body: 'Welcome to the DevSecOps Webmail demonstration platform.',
    date: new Date(Date.now() - 86400000).toISOString(),
    read: false
  },
  {
    id: '2',
    from: 'security@webmail.local',
    to: 'demo@webmail.local',
    subject: 'Security Alert: Pipeline Scan Results',
    body: 'Your CI/CD pipeline completed. SAST scan found 0 critical vulnerabilities.',
    date: new Date(Date.now() - 3600000).toISOString(),
    read: true
  }
];

const sentEmails = [];

router.get('/inbox', requireAuth, (req, res) => {
  logger.info('Inbox accessed', { user: req.session.user.email });
  res.render('inbox', {
    user: req.session.user,
    emails: mockEmails,
    folder: 'inbox'
  });
});

router.get('/email/:id', requireAuth, (req, res) => {
  const email = mockEmails.find(e => e.id === req.params.id);
  if (!email) {
    return res.status(404).render('error', { message: 'Email not found.' });
  }
  email.read = true;
  logger.info('Email opened', { user: req.session.user.email, emailId: req.params.id });
  res.render('email', { user: req.session.user, email });
});

router.get('/compose', requireAuth, (req, res) => {
  res.render('compose', { user: req.session.user, error: null, success: null });
});

router.post('/send', requireAuth, (req, res) => {
  const { to, subject, body } = req.body;

  if (!to || !subject || !body) {
    emailsSent.inc({ status: 'validation_error' });
    return res.render('compose', {
      user: req.session.user,
      error: 'All fields are required.',
      success: null
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(to)) {
    emailsSent.inc({ status: 'invalid_recipient' });
    return res.render('compose', {
      user: req.session.user,
      error: 'Invalid recipient email address.',
      success: null
    });
  }

  const newEmail = {
    id: Date.now().toString(),
    from: req.session.user.email,
    to,
    subject,
    body,
    date: new Date().toISOString()
  };

  sentEmails.push(newEmail);
  emailsSent.inc({ status: 'success' });
  logger.info('Email sent', { from: req.session.user.email, to, subject });

  res.render('compose', {
    user: req.session.user,
    error: null,
    success: `Email sent to ${to}`
  });
});

router.get('/sent', requireAuth, (req, res) => {
  const userSent = sentEmails.filter(e => e.from === req.session.user.email);
  res.render('inbox', { user: req.session.user, emails: userSent, folder: 'sent' });
});

router.delete('/email/:id', requireAuth, (req, res) => {
  const idx = mockEmails.findIndex(e => e.id === req.params.id);
  if (idx !== -1) {
    mockEmails.splice(idx, 1);
    logger.info('Email deleted', { user: req.session.user.email, emailId: req.params.id });
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Email not found' });
});

module.exports = router;
