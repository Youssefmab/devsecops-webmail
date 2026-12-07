/**
 * Stress test — push beyond normal capacity to find the breaking point.
 * Run: k6 run k6/stress.js
 *
 * Stages: ramp up aggressively to 100 VUs, hold, then spike to 200.
 * Expected: error rate and latency will degrade; thresholds are intentionally looser.
 */
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { login, getInbox, readEmail, sendEmail, logout, healthCheck } from './lib/helpers.js';

export const options = {
  stages: [
    { duration: '1m', target: 20 },
    { duration: '2m', target: 50 },
    { duration: '3m', target: 100 },
    { duration: '2m', target: 100 },
    { duration: '1m', target: 200 },
    { duration: '2m', target: 200 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    // Warn, don't fail — goal is observation
    http_req_failed: ['rate<0.3'],
    http_req_duration: ['p(95)<10000'],
  },
};

const errors = new Rate('stress_errors');
const latency = new Trend('stress_latency', true);

export default function () {
  const start = Date.now();

  const health = healthCheck();
  const alive = check(health, { 'app alive': (r) => r.status === 200 });
  if (!alive) {
    errors.add(1);
    sleep(1);
    return;
  }

  const cookies = login();
  if (!cookies) {
    errors.add(1);
    sleep(1);
    return;
  }

  const inbox = getInbox(cookies);
  errors.add(!check(inbox, { 'inbox ok': (r) => r.status === 200 }));

  readEmail(cookies, '1');

  if (Math.random() > 0.7) {
    sendEmail(cookies);
  }

  logout(cookies);

  latency.add(Date.now() - start);
  sleep(0.5);
}
