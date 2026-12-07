/**
 * Load test — realistic ramp-up simulating normal-to-peak usage.
 * Run: k6 run k6/load.js
 *
 * Stages:
 *   0 → 10 VUs over 2m  (ramp up)
 *   10 VUs for 5m        (steady load)
 *   10 → 20 VUs over 2m (peak)
 *   20 VUs for 3m        (sustained peak)
 *   20 → 0 VUs over 1m  (ramp down)
 */
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';
import { login, getInbox, readEmail, sendEmail, logout, healthCheck } from './lib/helpers.js';

export const options = {
  stages: [
    { duration: '2m', target: 10 },
    { duration: '5m', target: 10 },
    { duration: '2m', target: 20 },
    { duration: '3m', target: 20 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<3000', 'p(99)<5000'],
    checks: ['rate>0.95'],
    login_duration: ['p(95)<2000'],
    inbox_duration: ['p(95)<1500'],
  },
};

const loginDuration = new Trend('login_duration', true);
const inboxDuration = new Trend('inbox_duration', true);
const emailErrors = new Rate('email_errors');
const emailsSent = new Counter('emails_sent_total');

export default function () {
  // Random think time between actions (simulate real user)
  const thinkTime = () => sleep(Math.random() * 2 + 0.5);

  // Login
  const loginStart = Date.now();
  const cookies = login();
  loginDuration.add(Date.now() - loginStart);
  if (!cookies) {
    emailErrors.add(1);
    sleep(2);
    return;
  }
  thinkTime();

  // Browse inbox
  const inboxStart = Date.now();
  const inbox = getInbox(cookies);
  inboxDuration.add(Date.now() - inboxStart);
  emailErrors.add(!check(inbox, {
    'inbox: 200': (r) => r.status === 200,
  }));
  thinkTime();

  // Read an email
  const emailId = Math.random() > 0.5 ? '1' : '2';
  const emailRes = readEmail(cookies, emailId);
  emailErrors.add(!check(emailRes, {
    'read email: 200': (r) => r.status === 200,
  }));
  thinkTime();

  // 50% of users send an email
  if (Math.random() > 0.5) {
    const send = sendEmail(cookies);
    const sent = check(send, {
      'send email: 200': (r) => r.status === 200,
    });
    if (sent) emailsSent.add(1);
    emailErrors.add(!sent);
    thinkTime();
  }

  // Logout
  logout(cookies);
  sleep(1);
}
