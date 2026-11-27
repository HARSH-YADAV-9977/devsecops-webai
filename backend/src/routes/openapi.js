export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'E-Commerce AI Support & Refund API',
    version: '1.0.0',
    description:
      'REST API for customer support tickets, multi-turn AI agent chat, deterministic refund validation, and human escalation review.',
  },
  servers: [{ url: 'http://localhost:4000', description: 'Local Development Server' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/health': {
      get: { summary: 'Health check', security: [], responses: { 200: { description: 'OK' } } },
    },
    '/api/auth/register': {
      post: { summary: 'Register a customer account', security: [], responses: { 201: { description: 'Created' } } },
    },
    '/api/auth/login': {
      post: { summary: 'Sign in and receive JWT', security: [], responses: { 200: { description: 'OK' } } },
    },
    '/api/auth/me': {
      get: { summary: 'Get current user profile', responses: { 200: { description: 'OK' } } },
    },
    '/api/orders': {
      get: { summary: 'List orders (customer sees own; staff sees all)', responses: { 200: { description: 'OK' } } },
    },
    '/api/orders/{id}': {
      get: { summary: 'Get order details and refund history', responses: { 200: { description: 'OK' } } },
    },
    '/api/tickets': {
      get: { summary: 'List support tickets with optional search/filter', responses: { 200: { description: 'OK' } } },
      post: { summary: 'Create a support ticket and trigger initial AI response', responses: { 201: { description: 'Created' } } },
    },
    '/api/tickets/{id}': {
      get: { summary: 'Get ticket details, messages, order, refunds, escalations', responses: { 200: { description: 'OK' } } },
      patch: { summary: 'Update ticket status/priority (staff only)', responses: { 200: { description: 'OK' } } },
    },
    '/api/tickets/{id}/messages': {
      post: { summary: 'Send a message and receive AI agent response', responses: { 201: { description: 'Created' } } },
    },
    '/api/refunds': {
      get: { summary: 'List refunds', responses: { 200: { description: 'OK' } } },
      post: { summary: 'Request a refund with Idempotency-Key support', responses: { 201: { description: 'Created' } } },
    },
    '/api/escalations': {
      get: { summary: 'List escalated cases (staff only)', responses: { 200: { description: 'OK' } } },
    },
    '/api/escalations/{id}/review': {
      post: { summary: 'Approve, reject, or request more info on an escalation (staff only)', responses: { 200: { description: 'OK' } } },
    },
  },
};
