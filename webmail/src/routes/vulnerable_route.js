/**
 * DEMO ONLY — INTENTIONALLY VULNERABLE CODE
 * This file demonstrates vulnerabilities that SAST tools should detect.
 * DO NOT deploy in production. Used for validation scenario in the cahier de charges.
 *
 * To trigger the pipeline demo:
 *   1. Copy this file into webmail/src/routes/
 *   2. Register the route in index.js
 *   3. Commit and push — observe pipeline BLOCK
 */

const express = require('express');
const router = express.Router();
const { exec } = require('child_process');

// VULNERABILITY 1: Command Injection (CWE-78)
// Semgrep rule: command-injection will catch this
router.get('/ping', (req, res) => {
  const host = req.query.host;
  exec(`ping -c 1 ${host}`, (err, stdout) => {  // UNSAFE: user input in exec()
    res.send(`<pre>${stdout}</pre>`);
  });
});

// VULNERABILITY 2: XSS via res.send (CWE-79)
// Semgrep rule: xss-res-send will catch this
router.get('/search', (req, res) => {
  const q = req.query.q;
  res.send(`<h1>Results for: ${q}</h1>`);  // UNSAFE: unescaped output
});

// VULNERABILITY 3: Hardcoded secret (CWE-798)
// Semgrep + GitLeaks will catch this
const api_key = "sk-prod-1234567890abcdef";  // UNSAFE: hardcoded

// VULNERABILITY 4: Path traversal (CWE-22)
const fs = require('fs');
router.get('/file', (req, res) => {
  const filename = req.query.name;
  const data = fs.readFileSync('/app/' + filename);  // UNSAFE: no path validation
  res.send(data);
});

// VULNERABILITY 5: Eval injection (CWE-95)
router.post('/calc', (req, res) => {
  const expr = req.body.expression;
  const result = eval(expr);  // UNSAFE: eval with user input
  res.json({ result });
});

module.exports = router;
