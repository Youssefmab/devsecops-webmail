import http from 'k6/http';
import { check } from 'k6';

export const BASE_URL = __ENV.TARGET_URL || 'http://webmail:3000';

export const DEMO_USER = {
  email: 'demo@webmail.local',
  password: 'Demo1234!',
};

/**
 * Login and return session cookies.
 * Returns null if login fails.
 */
export function login(email = DEMO_USER.email, password = DEMO_USER.password) {
  const res = http.post(
    `${BASE_URL}/auth/login`,
    { email, password },
    { redirects: 0, tags: { name: 'login' } }
  );

  const ok = check(res, {
    'login: redirect on success': (r) => r.status === 302,
  });

  if (!ok) return null;
  return res.cookies;
}

export function getInbox(cookies) {
  return http.get(`${BASE_URL}/mail/inbox`, {
    cookies,
    tags: { name: 'inbox' },
  });
}

export function readEmail(cookies, id = '1') {
  return http.get(`${BASE_URL}/mail/email/${id}`, {
    cookies,
    tags: { name: 'read_email' },
  });
}

export function sendEmail(cookies, to = 'admin@webmail.local') {
  return http.post(
    `${BASE_URL}/mail/send`,
    {
      to,
      subject: `k6 test email ${Date.now()}`,
      body: 'Load test message from k6.',
    },
    { cookies, tags: { name: 'send_email' } }
  );
}

export function logout(cookies) {
  return http.get(`${BASE_URL}/auth/logout`, {
    cookies,
    redirects: 0,
    tags: { name: 'logout' },
  });
}

export function healthCheck() {
  return http.get(`${BASE_URL}/health`, { tags: { name: 'health' } });
}
