export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Qxoo API',
    version: '1.0.0',
    description: `
RESTful API for URL shortening and postal office search.

Authentication flow:
1. Register an account
2. Log in to the dashboard
3. Get your API key from the dashboard or \`GET /api/user/api-key\`
4. Send the API key in either:
   - \`Authorization: Bearer qxoo_your_api_key\`
   - \`X-API-Key: qxoo_your_api_key\`

Postal office search:
- Search by exact \`pincode\`
- Search by partial \`district\`
- Search by partial \`name\`
- Optionally combine with \`state\`

Example:
\`\`\`bash
curl -X GET "https://qxoo.in/api/v1/postal-offices?pincode=504273" \\
  -H "Authorization: Bearer qxoo_your_api_key"
\`\`\`
`,
    contact: {
      name: 'Qxoo Support',
      url: 'https://qxoo.in',
    },
  },
  servers: [
    {
      url: 'https://qxoo.in/api/v1',
      description: 'Production server',
    },
    {
      url: 'http://localhost:3000/api/v1',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'API Key',
        description: 'Enter your API key as: Bearer qxoo_your_api_key',
      },
      apiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
        description: 'Enter your API key',
      },
    },
    schemas: {
      ShortUrl: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          shortCode: { type: 'string', example: 'abc123' },
          shortUrl: { type: 'string', example: 'https://qxoo.in/abc123' },
          longUrl: { type: 'string', format: 'uri' },
          clicks: { type: 'integer', example: 0 },
          maxClicks: { type: 'integer', nullable: true },
          expiresAt: { type: 'string', format: 'date-time', nullable: true },
          isActive: { type: 'boolean', example: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      PostalOffice: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          pincode: { type: 'string', example: '504273' },
          name: { type: 'string', example: 'Rechini' },
          branchType: { type: 'string', example: 'Sub Post Office' },
          deliveryStatus: { type: 'string', example: 'Delivery' },
          circle: { type: 'string', example: 'Telangana' },
          district: { type: 'string', example: 'Adilabad' },
          division: { type: 'string', example: 'Adilabad' },
          region: { type: 'string', example: 'Hyderabad' },
          block: { type: 'string', nullable: true, example: null },
          state: { type: 'string', example: 'Telangana' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: { type: 'string' },
          code: { type: 'string' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          email: { type: 'string', format: 'email' },
        },
      },
      Analytics: {
        type: 'object',
        properties: {
          summary: {
            type: 'object',
            properties: {
              totalUrls: { type: 'integer' },
              activeUrls: { type: 'integer' },
              totalClicks: { type: 'integer' },
              averageClicksPerUrl: { type: 'number' },
              period: {
                type: 'object',
                properties: {
                  start: { type: 'string', format: 'date-time' },
                  end: { type: 'string', format: 'date-time' },
                },
              },
            },
          },
          topUrls: {
            type: 'array',
            items: { $ref: '#/components/schemas/ShortUrl' },
          },
          clicksOverTime: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                date: { type: 'string' },
                clicks: { type: 'integer' },
              },
            },
          },
          clicksByCountry: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                country: { type: 'string' },
                clicks: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    '/shorten': {
      post: {
        summary: 'Create a short URL',
        description: 'Create a new short URL. Custom codes require authentication and must be at least 6 characters.',
        tags: ['URLs'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['url'],
                properties: {
                  url: {
                    type: 'string',
                    format: 'uri',
                    description: 'The URL to shorten',
                    example: 'https://example.com/very-long-url',
                  },
                  customCode: {
                    type: 'string',
                    description: 'Custom short code (min 6 chars, requires auth)',
                    example: 'mylink',
                    minLength: 6,
                    maxLength: 32,
                  },
                  expiresInDays: {
                    type: 'integer',
                    description: 'Days until expiration',
                    example: 30,
                  },
                  maxClicks: {
                    type: 'integer',
                    description: 'Maximum allowed clicks',
                    example: 1000,
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Short URL created successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/ShortUrl' },
                  },
                },
              },
            },
          },
          '400': {
            description: 'Bad request',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
          '401': {
            description: 'Authentication required for custom codes',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
          '409': {
            description: 'Custom code already in use',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
          },
        },
      },
      get: {
        summary: 'Get short URL info',
        description: 'Get information about a short URL by its code',
        tags: ['URLs'],
        parameters: [
          {
            name: 'code',
            in: 'query',
            required: true,
            schema: { type: 'string' },
            description: 'The short code to lookup',
            example: 'abc123',
          },
        ],
        responses: {
          '200': {
            description: 'URL information retrieved',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: { $ref: '#/components/schemas/ShortUrl' },
                  },
                },
              },
            },
          },
          '404': {
            description: 'Short URL not found',
          },
        },
      },
    },
    '/urls': {
      get: {
        summary: 'List user URLs',
        description: 'Get all short URLs created by the authenticated user',
        tags: ['URLs'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        parameters: [
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', default: 1 },
            description: 'Page number',
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 20, maximum: 100 },
            description: 'Items per page',
          },
          {
            name: 'active',
            in: 'query',
            schema: { type: 'boolean' },
            description: 'Filter by active status',
          },
        ],
        responses: {
          '200': {
            description: 'List of URLs',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        urls: {
                          type: 'array',
                          items: { $ref: '#/components/schemas/ShortUrl' },
                        },
                        pagination: {
                          type: 'object',
                          properties: {
                            page: { type: 'integer' },
                            limit: { type: 'integer' },
                            total: { type: 'integer' },
                            totalPages: { type: 'integer' },
                            hasMore: { type: 'boolean' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          '401': {
            description: 'Unauthorized',
          },
        },
      },
      delete: {
        summary: 'Bulk delete URLs',
        description: 'Delete multiple URLs at once (max 100)',
        tags: ['URLs'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['ids'],
                properties: {
                  ids: {
                    type: 'array',
                    items: { type: 'string' },
                    maxItems: 100,
                    description: 'Array of URL IDs to delete',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'URLs deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        deleted: { type: 'integer' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/urls/{id}': {
      get: {
        summary: 'Get URL details',
        description: 'Get detailed information about a specific URL',
        tags: ['URLs'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            description: 'URL ID',
          },
        ],
        responses: {
          '200': {
            description: 'URL details',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: { $ref: '#/components/schemas/ShortUrl' },
                  },
                },
              },
            },
          },
          '404': {
            description: 'URL not found',
          },
        },
      },
      patch: {
        summary: 'Update URL',
        description: 'Update URL settings (active status, expiry, max clicks)',
        tags: ['URLs'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            description: 'URL ID',
          },
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  isActive: { type: 'boolean' },
                  expiresAt: { type: 'string', format: 'date-time', nullable: true },
                  maxClicks: { type: 'integer', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'URL updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: { $ref: '#/components/schemas/ShortUrl' },
                  },
                },
              },
            },
          },
        },
      },
      delete: {
        summary: 'Delete URL',
        description: 'Delete a specific URL',
        tags: ['URLs'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            description: 'URL ID',
          },
        ],
        responses: {
          '200': {
            description: 'URL deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        message: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/analytics': {
      get: {
        summary: 'Get analytics',
        description: 'Get click analytics for your URLs',
        tags: ['Analytics'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        parameters: [
          {
            name: 'urlId',
            in: 'query',
            schema: { type: 'string' },
            description: 'Filter by specific URL ID',
          },
          {
            name: 'startDate',
            in: 'query',
            schema: { type: 'string', format: 'date-time' },
            description: 'Start date (ISO format)',
          },
          {
            name: 'endDate',
            in: 'query',
            schema: { type: 'string', format: 'date-time' },
            description: 'End date (ISO format)',
          },
        ],
        responses: {
          '200': {
            description: 'Analytics data',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: { $ref: '#/components/schemas/Analytics' },
                  },
                },
              },
            },
          },
          '401': {
            description: 'Unauthorized',
          },
        },
      },
    },
    '/user': {
      get: {
        summary: 'Get user info',
        description: 'Get current user information and stats',
        tags: ['User'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        responses: {
          '200': {
            description: 'User information',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        user: { $ref: '#/components/schemas/User' },
                        stats: {
                          type: 'object',
                          properties: {
                            totalUrls: { type: 'integer' },
                            totalClicks: { type: 'integer' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          '401': {
            description: 'Unauthorized',
          },
        },
      },
    },
    '/postal-offices': {
      get: {
        summary: 'Search postal offices',
        description: 'Search imported postal office data by exact pincode, partial district, partial office name, and optional state. This endpoint requires an API key.',
        tags: ['Postal'],
        security: [{ bearerAuth: [] }, { apiKeyAuth: [] }],
        parameters: [
          {
            name: 'pincode',
            in: 'query',
            required: false,
            schema: { type: 'string', pattern: '^\\d{6}$' },
            description: 'Exact 6-digit pincode',
            example: '504273',
          },
          {
            name: 'district',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Partial district match, case-insensitive',
            example: 'Adilabad',
          },
          {
            name: 'name',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Partial post office name match, case-insensitive',
            example: 'Rechini',
          },
          {
            name: 'state',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Optional state filter, case-insensitive',
            example: 'Telangana',
          },
          {
            name: 'page',
            in: 'query',
            required: false,
            schema: { type: 'integer', default: 1, minimum: 1 },
            description: 'Page number',
          },
          {
            name: 'limit',
            in: 'query',
            required: false,
            schema: { type: 'integer', default: 20, minimum: 1, maximum: 100 },
            description: 'Records per page',
          },
        ],
        responses: {
          '200': {
            description: 'Postal office search results',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        postalOffices: {
                          type: 'array',
                          items: { $ref: '#/components/schemas/PostalOffice' },
                        },
                        pagination: {
                          type: 'object',
                          properties: {
                            page: { type: 'integer', example: 1 },
                            limit: { type: 'integer', example: 20 },
                            total: { type: 'integer', example: 14 },
                            totalPages: { type: 'integer', example: 1 },
                            hasMore: { type: 'boolean', example: false },
                          },
                        },
                        filters: {
                          type: 'object',
                          properties: {
                            pincode: { type: 'string', nullable: true, example: '504273' },
                            district: { type: 'string', nullable: true, example: null },
                            name: { type: 'string', nullable: true, example: null },
                            state: { type: 'string', nullable: true, example: null },
                          },
                        },
                      },
                    },
                  },
                },
                examples: {
                  byPincode: {
                    summary: 'Search by pincode',
                    value: {
                      success: true,
                      data: {
                        postalOffices: [
                          {
                            id: '3e53c8a5-9f59-4d58-9129-7bfeb3c91a72',
                            pincode: '504273',
                            name: 'Rechini',
                            branchType: 'Sub Post Office',
                            deliveryStatus: 'Delivery',
                            circle: 'Telangana',
                            district: 'Adilabad',
                            division: 'Adilabad',
                            region: 'Hyderabad',
                            block: null,
                            state: 'Telangana',
                            createdAt: '2026-03-12T10:00:00.000Z',
                            updatedAt: '2026-03-12T10:00:00.000Z',
                          },
                        ],
                        pagination: {
                          page: 1,
                          limit: 20,
                          total: 14,
                          totalPages: 1,
                          hasMore: false,
                        },
                        filters: {
                          pincode: '504273',
                          district: null,
                          name: null,
                          state: null,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          '400': {
            description: 'Missing or invalid filters',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
          '401': {
            description: 'Missing or invalid API key',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Error' },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
          },
        },
      },
    },
  },
  tags: [
    { name: 'URLs', description: 'URL shortening and management' },
    { name: 'Analytics', description: 'Click analytics and statistics' },
    { name: 'User', description: 'User management' },
    { name: 'Postal', description: 'Postal office lookup APIs' },
  ],
}
