/**
 * Brute-force demo — triggers the BruteForceLoginDetected Prometheus alert.
 * Run: k6 run k6/brute-force-demo.js
 *
 * This deliberately sends rapid failed logins to trigger the alert rule:
 *   rate(webmail_login_attempts_total{status=~"wrong_password|user_not_found"}[5m]) > 5
 *
 * Watch in Grafana: the login failure counter spikes and the alert fires.
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { BASE_URL } from './lib/helpers.js';

export const options = {
  vus: 10,
  duration: '2m',
  thresholds: {
    // We EXPECT failures — this is a demo attack scenario
    failed_logins: ['count>50'],
  },
};

const failedLogins = new Counter('failed_logins');

const attackTargets = [
  'admin@webmail.local',
  'root@webmail.local',
  'user@webmail.local',
  'demo@webmail.local',
];

const passwords = ['password', '123456', 'admin', 'letmein', 'qwerty', 'abc123'];

export default function () {
  const email = attackTargets[Math.floor(Math.random() * attackTargets.length)];
  const password = passwords[Math.floor(Math.random() * passwords.length)];

  const res = http.post(
    `${BASE_URL}/auth/login`,
    { email, password },
    { redirects: 0, tags: { name: 'brute_force' } }
  );

  // A redirect means accidental success (unlikely with random passwords)
  const failed = res.status !== 302;
  if (failed) failedLogins.add(1);

  check(res, {
    'brute force: got blocked (non-302)': (r) => r.status !== 302,
  });

  // No think time — maximise attack rate to trigger the alert
  sleep(0.1);
}
