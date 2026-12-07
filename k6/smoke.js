/**
 * Smoke test — verify the app is reachable and core flows work.
 * Run: k6 run k6/smoke.js
 * Duration: ~30s, 1 VU
 */
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
import { login, getInbox, readEmail, sendEmail, logout, healthCheck, BASE_URL } from './lib/helpers.js';

export const options = {
  vus: 1,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<2000'],
    checks: ['rate>0.99'],
  },
};

const errors = new Rate('smoke_errors');

export default function () {
  // Health
  const health = healthCheck();
  errors.add(!check(health, {
    'health: status 200': (r) => r.status === 200,
    'health: ok body': (r) => r.json('status') === 'ok',
  }));
  sleep(0.5);

  // Login
  const cookies = login();
  errors.add(cookies === null);
  if (!cookies) return;
  sleep(0.5);

  // Inbox
  const inbox = getInbox(cookies);
  errors.add(!check(inbox, {
    'inbox: status 200': (r) => r.status === 200,
    'inbox: has content': (r) => r.body.includes('inbox') || r.body.includes('Inbox'),
  }));
  sleep(0.5);

  // Read email
  const email = readEmail(cookies, '1');
  errors.add(!check(email, {
    'read email: status 200': (r) => r.status === 200,
  }));
  sleep(0.5);

  // Send email
  const send = sendEmail(cookies);
  errors.add(!check(send, {
    'send email: status 200': (r) => r.status === 200,
  }));
  sleep(0.5);

  // Logout
  const lo = logout(cookies);
  errors.add(!check(lo, {
    'logout: redirect': (r) => r.status === 302 || r.status === 200,
  }));

  sleep(1);
}
