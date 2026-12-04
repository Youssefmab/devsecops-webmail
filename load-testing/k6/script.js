import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('error_rate');
const loginDuration = new Trend('login_duration', true);
const pageLoadDuration = new Trend('page_load_duration', true);
const emailSent = new Counter('emails_sent');

// Load test configuration
export const options = {
  scenarios: {
    // Smoke test: basic health check
    smoke: {
      executor: 'constant-vus',
      vus: 1,
      duration: '30s',
      tags: { scenario: 'smoke' },
      startTime: '0s',
    },
    // Load test: normal expected load
    load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 10 },
        { duration: '3m', target: 10 },
        { duration: '1m', target: 0 },
      ],
      tags: { scenario: 'load' },
      startTime: '1m',
    },
    // Stress test: beyond normal load
    stress: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 50 },
        { duration: '5m', target: 50 },
        { duration: '2m', target: 100 },
        { duration: '5m', target: 100 },
        { duration: '3m', target: 0 },
      ],
      tags: { scenario: 'stress' },
      startTime: '7m',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
    http_req_failed: ['rate<0.05'],
    error_rate: ['rate<0.1'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  group('Homepage / Redirect', () => {
    const res = http.get(BASE_URL + '/');
    check(res, {
      'redirect to login': (r) => r.status === 302 || r.status === 200,
    });
    errorRate.add(res.status >= 500);
    pageLoadDuration.add(res.timings.duration);
  });

  sleep(1);

  group('Login Flow', () => {
    const loginStart = Date.now();
    const res = http.post(BASE_URL + '/auth/login', {
      email: 'demo@webmail.local',
      password: 'Demo1234!',
    }, {
      redirects: 0,
    });
    loginDuration.add(Date.now() - loginStart);
    const success = check(res, {
      'login redirects': (r) => r.status === 302,
    });
    errorRate.add(!success);
  });

  sleep(1);

  group('Inbox', () => {
    const jar = http.cookieJar();
    // Re-login to get session
    const loginRes = http.post(BASE_URL + '/auth/login', {
      email: 'demo@webmail.local',
      password: 'Demo1234!',
    });

    const inboxRes = http.get(BASE_URL + '/mail/inbox');
    check(inboxRes, {
      'inbox loads': (r) => r.status === 200 || r.status === 302,
    });
    errorRate.add(inboxRes.status >= 500);
    pageLoadDuration.add(inboxRes.timings.duration);
  });

  sleep(2);

  group('Health Check', () => {
    const res = http.get(BASE_URL + '/health');
    check(res, {
      'health ok': (r) => r.status === 200,
      'health response time < 200ms': (r) => r.timings.duration < 200,
    });
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    'k6-summary.json': JSON.stringify(data, null, 2),
    'k6-summary.txt': textSummary(data),
  };
}

function textSummary(data) {
  const { metrics } = data;
  return `
=== K6 Load Test Summary ===
Duration:         ${new Date(data.state.testRunDurationMs).toISOString().substr(11, 8)}
Virtual Users:    ${metrics.vus?.values?.value || 0} (max: ${metrics.vus_max?.values?.max || 0})

HTTP Requests:    ${metrics.http_reqs?.values?.count || 0}
Failed Requests:  ${(metrics.http_req_failed?.values?.rate * 100 || 0).toFixed(2)}%
Error Rate:       ${(metrics.error_rate?.values?.rate * 100 || 0).toFixed(2)}%

Request Duration:
  avg:  ${(metrics.http_req_duration?.values?.avg || 0).toFixed(2)}ms
  p50:  ${(metrics.http_req_duration?.values?.['p(50)'] || 0).toFixed(2)}ms
  p95:  ${(metrics.http_req_duration?.values?.['p(95)'] || 0).toFixed(2)}ms
  p99:  ${(metrics.http_req_duration?.values?.['p(99)'] || 0).toFixed(2)}ms
  max:  ${(metrics.http_req_duration?.values?.max || 0).toFixed(2)}ms
`;
}
