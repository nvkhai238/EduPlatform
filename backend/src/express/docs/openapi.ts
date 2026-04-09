export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'EduPlatform API',
    description: 'Express API documentation for EduPlatform',
    version: '1.0.0',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local development server',
    },
  ],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'AI' },
    { name: 'Courses' },
    { name: 'Enrollments' },
    { name: 'Videos' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['email', 'password', 'name'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 },
          name: { type: 'string' },
          role: {
            type: 'string',
            enum: ['STUDENT', 'TEACHER', 'ADMIN'],
          },
        },
      },
      GoogleAuthRequest: {
        type: 'object',
        required: ['token'],
        properties: {
          token: { type: 'string' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          access_token: { type: 'string' },
          user: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              email: { type: 'string' },
              name: { type: 'string' },
              role: {
                type: 'string',
                enum: ['STUDENT', 'TEACHER', 'ADMIN'],
              },
            },
          },
        },
      },
      UserProfile: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          email: { type: 'string' },
          name: { type: 'string' },
          role: {
            type: 'string',
            enum: ['STUDENT', 'TEACHER', 'ADMIN'],
          },
          avatar: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AiChatRequest: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string' },
        },
      },
      AiRecommendRequest: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string' },
        },
      },
      CourseCreateRequest: {
        type: 'object',
        required: ['title', 'description'],
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          thumbnail: { type: 'string', format: 'uri' },
          level: {
            type: 'string',
            enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
          },
          price: { type: 'number' },
          isPublished: { type: 'boolean' },
          categoryId: { type: 'string' },
        },
      },
      EnrollRequest: {
        type: 'object',
        required: ['courseId'],
        properties: {
          courseId: { type: 'string' },
        },
      },
    },
  },
  paths: {
    '/': {
      get: {
        tags: ['Health'],
        summary: 'API welcome message',
        responses: {
          '200': {
            description: 'Welcome string',
          },
        },
      },
    },
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          '200': {
            description: 'Server health details',
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RegisterRequest' },
            },
          },
        },
        responses: {
          '201': {
            description: 'User registered',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthResponse' },
              },
            },
          },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Authenticated',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthResponse' },
              },
            },
          },
        },
      },
    },
    '/api/auth/google': {
      post: {
        tags: ['Auth'],
        summary: 'Google login or signup',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GoogleAuthRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Authenticated',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthResponse' },
              },
            },
          },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current profile',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Current user profile',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserProfile' },
              },
            },
          },
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List users (admin only)',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'List users',
          },
        },
      },
    },
    '/api/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Get user profile by id',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '200': {
            description: 'User profile',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserProfile' },
              },
            },
          },
        },
      },
    },
    '/api/ai/chat': {
      post: {
        tags: ['AI'],
        summary: 'Chat with AI',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AiChatRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'AI chat response',
          },
        },
      },
    },
    '/api/ai/recommend': {
      post: {
        tags: ['AI'],
        summary: 'Recommend courses',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AiRecommendRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Recommendations',
          },
        },
      },
    },
    '/api/courses': {
      get: {
        tags: ['Courses'],
        summary: 'List published courses',
        responses: {
          '200': {
            description: 'Course list',
          },
        },
      },
      post: {
        tags: ['Courses'],
        summary: 'Create course (teacher/admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CourseCreateRequest' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Course created',
          },
        },
      },
    },
    '/api/courses/teacher/me': {
      get: {
        tags: ['Courses'],
        summary: 'List teacher owned courses',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Teacher course list',
          },
        },
      },
    },
    '/api/courses/{id}': {
      get: {
        tags: ['Courses'],
        summary: 'Get course detail',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '200': {
            description: 'Course detail',
          },
        },
      },
      patch: {
        tags: ['Courses'],
        summary: 'Update course (owner/admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CourseCreateRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Course updated',
          },
        },
      },
      delete: {
        tags: ['Courses'],
        summary: 'Delete course (owner/admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '204': {
            description: 'Course deleted',
          },
        },
      },
    },
    '/api/enrollments': {
      post: {
        tags: ['Enrollments'],
        summary: 'Enroll into a course',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/EnrollRequest' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Enrolled',
          },
        },
      },
    },
    '/api/enrollments/my': {
      get: {
        tags: ['Enrollments'],
        summary: 'List my enrollments',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Enrollment list',
          },
        },
      },
    },
    '/api/enrollments/{courseId}': {
      delete: {
        tags: ['Enrollments'],
        summary: 'Drop a course enrollment',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'courseId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '204': {
            description: 'Enrollment dropped',
          },
        },
      },
    },
    '/api/videos/upload': {
      post: {
        tags: ['Videos'],
        summary: 'Upload lesson video and create VIDEO lesson',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['video', 'title', 'sectionId', 'position'],
                properties: {
                  video: { type: 'string', format: 'binary' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  sectionId: { type: 'string' },
                  position: { type: 'integer' },
                  isFree: { type: 'boolean' },
                  duration: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Video uploaded',
          },
        },
      },
    },
    '/api/videos/stream/{filename}': {
      get: {
        tags: ['Videos'],
        summary: 'Stream uploaded video file',
        parameters: [
          {
            name: 'filename',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          '200': {
            description: 'Video stream',
          },
          '206': {
            description: 'Partial video stream',
          },
        },
      },
    },
  },
} as const;
