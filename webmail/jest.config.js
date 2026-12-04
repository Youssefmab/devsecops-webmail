module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/*.test.js'],
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/tracing.js',
    '!src/public/**'
  ],
  coverageThresholds: {
    global: {
      lines: 60,
      functions: 60,
      branches: 50
    }
  },
  testTimeout: 15000,
  // Prevent OpenTelemetry from starting during tests
  setupFiles: ['./jest.setup.js']
};
