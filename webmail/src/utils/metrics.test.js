const { register, httpRequestDuration, httpRequestTotal, emailsSent, loginAttempts } = require('./metrics');

describe('Metrics', () => {

  it('prometheus registry is defined', () => {
    expect(register).toBeDefined();
  });

  it('httpRequestDuration is a histogram', () => {
    expect(httpRequestDuration).toBeDefined();
    httpRequestDuration.observe({ method: 'GET', route: '/test', status_code: 200 }, 0.1);
  });

  it('httpRequestTotal is a counter', () => {
    expect(httpRequestTotal).toBeDefined();
    httpRequestTotal.inc({ method: 'GET', route: '/test', status_code: 200 });
  });

  it('emailsSent is a counter', () => {
    expect(emailsSent).toBeDefined();
    emailsSent.inc({ status: 'success' });
  });

  it('loginAttempts is a counter', () => {
    expect(loginAttempts).toBeDefined();
    loginAttempts.inc({ status: 'success' });
  });

  it('metrics endpoint returns prometheus format', async () => {
    const output = await register.metrics();
    expect(output).toContain('webmail_http_requests_total');
    expect(output).toContain('webmail_http_request_duration_seconds');
    expect(output).toContain('webmail_emails_sent_total');
    expect(output).toContain('webmail_login_attempts_total');
  });
});
