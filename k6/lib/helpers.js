import http from 'k6/http';
import { check } from 'k6';

export const BASE_URL = __ENV.TARGET_URL || 'http://webmail:3000';

export const DEMO_USER = {
  email: 'demo@webmail.local',
  password: 'Demo1234!',
};

// k6 manages a per-VU cookie jar automatically — session cookies are sent on
// every subsequent request without needing to pass them explicitly.

export function login(email = DEMO_USER.email, password = DEMO_USER.password) {
  const res = http.post(
    `${BASE_URL}/auth/login`,
    { email, password },
    { redirects: 0, tags: { name: 'login' } }
  );

  return check(res, {
    'login: redirect on success': (r) => r.status === 302,
  });
}

export function getInbox() {
  return http.get(`${BASE_URL}/mail/inbox`, { tags: { name: 'inbox' } });
}

export function readEmail(id = '1') {
  return http.get(`${BASE_URL}/mail/email/${id}`, { tags: { name: 'read_email' } });
}

export function sendEmail(to = 'admin@webmail.local') {
  return http.post(
    `${BASE_URL}/mail/send`,
    {
      to,
      subject: `k6 test email ${Date.now()}`,
      body: 'Load test message from k6.',
    },
    { tags: { name: 'send_email' } }
  );
}

export function logout() {
  return http.get(`${BASE_URL}/auth/logout`, {
    redirects: 0,
    tags: { name: 'logout' },
  });
}

export function healthCheck() {
  return http.get(`${BASE_URL}/health`, { tags: { name: 'health' } });
}
