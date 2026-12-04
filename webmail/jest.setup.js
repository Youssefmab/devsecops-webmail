// Suppress OpenTelemetry and Loki output during tests
process.env.NODE_ENV = 'test';
process.env.OTEL_SDK_DISABLED = 'true';

// Mock the tracing module so it doesn't start OTel in tests
jest.mock('./src/tracing', () => {});
