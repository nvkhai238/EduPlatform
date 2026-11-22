const openApiDocument = {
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
    { name: 'Curriculum' },
    { name: 'Articles' },
    { name: 'Progress' },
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
            enum: ['STUDENT', 'TEACHER'],
          },
          recaptchaToken: { type: 'string', description: 'Required only when RECAPTCHA_SECRET_KEY is set' },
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
          message: { type: 'string', maxLength: 4000 },
          courseId: { type: 'string', description: 'Optional course the learner is studying, scopes retrieval' },
        },
      },
      AiRecommendRequest: {
        type: 'object',
        properties: {
          interest: { type: 'string' },
          limit: { type: 'integer', minimum: 1, maximum: 20 },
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
          200: {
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
          200: {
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
          201: {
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
          200: {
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
          200: {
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
          200: {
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
          200: {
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
          200: {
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
          200: {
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
          200: {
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
          200: {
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
          201: {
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
          200: {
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
          200: {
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
          200: {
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
          204: {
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
          201: {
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
          200: {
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
          204: {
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
          201: {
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
          200: {
            description: 'Video stream',
          },
          206: {
            description: 'Partial video stream',
          },
        },
      },
    },
  },
};

// Endpoints added with the CMS, progress tracking and AI agent, declared compactly.
const bearer = [{ bearerAuth: [] }];
const idParam = (name = 'id') => ({ name, in: 'path', required: true, schema: { type: 'string' } });
const jsonBody = (properties, required = []) => ({
  required: true,
  content: { 'application/json': { schema: { type: 'object', required, properties } } },
});
function op(tag, summary, { auth = true, params = [], body, ok = 'OK' } = {}) {
  return {
    tags: [tag],
    summary,
    ...(auth ? { security: bearer } : {}),
    ...(params.length ? { parameters: params } : {}),
    ...(body ? { requestBody: body } : {}),
    responses: { 200: { description: ok } },
  };
}

const sectionBody = jsonBody({ title: { type: 'string' }, order: { type: 'integer' } }, ['title']);
const lessonBody = jsonBody(
  {
    title: { type: 'string' },
    description: { type: 'string' },
    content: { type: 'string', description: 'Lesson text, indexed for RAG' },
    videoUrl: { type: 'string' },
    duration: { type: 'integer', description: 'Minutes' },
    position: { type: 'integer' },
    isFree: { type: 'boolean' },
    type: { type: 'string', enum: ['VIDEO', 'TEXT', 'QUIZ'] },
  },
  ['title'],
);
const articleBody = jsonBody(
  {
    title: { type: 'string' },
    excerpt: { type: 'string' },
    content: { type: 'string' },
    coverImage: { type: 'string', format: 'uri' },
    status: { type: 'string', enum: ['DRAFT', 'PUBLISHED'] },
    categoryId: { type: 'string' },
  },
  ['title', 'content'],
);

Object.assign(openApiDocument.paths, {
  '/api/courses/categories': { get: op('Courses', 'List categories', { auth: false }) },
  '/api/courses/{id}/progress': {
    get: op('Progress', 'Completed lessons of the current user in a course', { params: [idParam()] }),
  },
  '/api/courses/{id}/sections': {
    post: op('Curriculum', 'Add a section (owner or admin)', { params: [idParam()], body: sectionBody }),
  },
  '/api/sections/{id}': {
    patch: op('Curriculum', 'Update a section', { params: [idParam()], body: sectionBody }),
    delete: op('Curriculum', 'Delete a section and its lessons', { params: [idParam()] }),
  },
  '/api/sections/{id}/lessons': {
    post: op('Curriculum', 'Add a text or video-link lesson', { params: [idParam()], body: lessonBody }),
  },
  '/api/lessons/{id}': {
    patch: op('Curriculum', 'Update a lesson', { params: [idParam()], body: lessonBody }),
    delete: op('Curriculum', 'Delete a lesson', { params: [idParam()] }),
  },
  '/api/articles': {
    get: op('Articles', 'List published articles (?q= search)', { auth: false }),
    post: op('Articles', 'Create an article (teacher or admin)', { body: articleBody }),
  },
  '/api/articles/mine': { get: op('Articles', 'Articles of the current author, drafts included (admin: all)') },
  '/api/articles/{idOrSlug}': {
    get: op('Articles', 'Read a published article by id or slug (drafts: author/admin only)', {
      auth: false,
      params: [idParam('idOrSlug')],
    }),
  },
  '/api/articles/{id}': {
    patch: op('Articles', 'Update or publish an article', { params: [idParam()], body: articleBody }),
    delete: op('Articles', 'Delete an article', { params: [idParam()] }),
  },
  '/api/progress/lessons/{lessonId}': {
    post: op('Progress', 'Mark a lesson completed or not (enrolled students)', {
      params: [idParam('lessonId')],
      body: jsonBody({ completed: { type: 'boolean', default: true } }),
    }),
  },
  '/api/dashboard': {
    get: op('Progress', 'Learning stats; teachers and admins also get teaching stats'),
  },
  '/api/users/{id}/role': {
    patch: op('Users', 'Change a user role (admin)', {
      params: [idParam()],
      body: jsonBody({ role: { type: 'string', enum: ['STUDENT', 'TEACHER', 'ADMIN'] } }, ['role']),
    }),
  },
  '/api/ai/status': { get: op('AI', 'Whether an LLM is configured') },
  '/api/ai/history': {
    get: op('AI', 'Chat history of the current user (?limit=)'),
    delete: op('AI', 'Clear chat history'),
  },
  '/api/ai/learning-path': {
    post: op('AI', 'Personalized learning path with weekly schedule', {
      body: jsonBody({ goal: { type: 'string' }, hoursPerWeek: { type: 'number', minimum: 1, maximum: 60 } }),
    }),
  },
  '/api/ai/search': {
    post: op('AI', 'Hybrid (BM25 + embedding) search over the knowledge base', {
      body: jsonBody({ query: { type: 'string' }, courseId: { type: 'string' } }, ['query']),
    }),
  },
  '/api/ai/insights': { get: op('AI', 'Class insights for the instructor courses (teacher or admin)') },
  '/api/ai/knowledge': { get: op('AI', 'Knowledge base statistics (admin)') },
  '/api/ai/knowledge/reindex': { post: op('AI', 'Rebuild the knowledge base from published content (admin)') },
});

openApiDocument.paths['/api/ai/chat'].post.summary =
  'Ask the AI agent (RAG + tools: search, progress, recommendations, learning path, class insights)';

module.exports = { openApiDocument };
