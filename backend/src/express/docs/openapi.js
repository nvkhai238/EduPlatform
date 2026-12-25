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
    { name: 'Quiz' },
    { name: 'Payments' },
    { name: 'Contact' },
    { name: 'Community' },
    { name: 'Study' },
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
      ForgotPasswordRequest: {
        type: 'object',
        required: ['email'],
        properties: { email: { type: 'string', format: 'email' } },
      },
      ResetPasswordRequest: {
        type: 'object',
        required: ['token', 'password'],
        properties: {
          token: { type: 'string', description: 'Token from the emailed link' },
          password: { type: 'string', minLength: 6, maxLength: 128 },
        },
      },
      ContactRequest: {
        type: 'object',
        required: ['name', 'email', 'message'],
        properties: {
          name: { type: 'string', maxLength: 100 },
          email: { type: 'string', format: 'email' },
          message: { type: 'string', maxLength: 4000 },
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
          lessonId: { type: 'string', description: 'Lesson widget: the open lesson (access is checked)' },
          conversationId: { type: 'string', description: 'Continue a conversation; omitted starts a new one' },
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
    '/api/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Email a password reset link',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ForgotPasswordRequest' } } },
        },
        responses: {
          204: { description: 'Accepted, whether or not the account exists' },
          429: { description: 'Too many requests' },
          503: { description: 'Email is not configured' },
        },
      },
    },
    '/api/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Set a new password with an emailed token',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ResetPasswordRequest' } } },
        },
        responses: {
          204: { description: 'Password changed' },
          400: { description: 'Invalid, used or expired link' },
        },
      },
    },
    '/api/contact': {
      post: {
        tags: ['Contact'],
        summary: 'Send a message to the support mailbox',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ContactRequest' } } },
        },
        responses: {
          204: { description: 'Sent' },
          429: { description: 'Too many requests' },
          502: { description: 'The mail server refused the message' },
          503: { description: 'Email is not configured' },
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
    type: { type: 'string', enum: ['VIDEO', 'TEXT', 'QUIZ', 'ASSIGNMENT'] },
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
  '/api/users/me': {
    patch: op('Users', 'Update your own name and bio', { body: jsonBody({ name: { type: 'string' }, bio: { type: 'string' } }, ['name', 'bio']) }),
  },
  '/api/users/me/password': {
    post: op('Users', 'Change your own password', {
      body: jsonBody({ currentPassword: { type: 'string' }, password: { type: 'string', minLength: 6 } }, ['currentPassword', 'password']),
    }),
  },
  '/api/courses/{id}/reviews': { get: op('Community', 'Average rating and latest reviews', { auth: false, params: [idParam()] }) },
  '/api/courses/{id}/reviews/mine': {
    put: op('Community', 'Create or change your review (enrolled learners)', {
      params: [idParam()],
      body: jsonBody({ rating: { type: 'integer', minimum: 1, maximum: 5 }, comment: { type: 'string' } }, ['rating']),
    }),
  },
  '/api/reviews/{id}': { delete: op('Community', 'Delete a review (its author or admin)', { params: [idParam()] }) },
  '/api/lessons/{id}/comments': {
    get: op('Community', 'Lesson questions with replies (whoever may view the lesson)', { params: [idParam()] }),
    post: op('Community', 'Ask a question, or reply with parentId; notifies the instructor or the asker', {
      params: [idParam()],
      body: jsonBody({ content: { type: 'string' }, parentId: { type: 'string' } }, ['content']),
    }),
  },
  '/api/comments/{id}': { delete: op('Community', 'Delete a comment and its replies (author, course owner or admin)', { params: [idParam()] }) },
  '/api/courses/{id}/announcements': {
    get: op('Community', 'Course announcements (enrolled learners, course owner, admin)', { params: [idParam()] }),
    post: op('Community', 'Announce to every enrolled learner (course owner or admin)', {
      params: [idParam()],
      body: jsonBody({ title: { type: 'string' }, content: { type: 'string' } }, ['title', 'content']),
    }),
  },
  '/api/announcements/{id}': { delete: op('Community', 'Delete an announcement and its notifications', { params: [idParam()] }) },
  '/api/notifications': { get: op('Community', 'Latest 30 notifications and the unread count') },
  '/api/notifications/read': { post: op('Community', 'Mark all notifications as read') },
  '/api/certificates': { get: op('Community', 'Your certificates') },
  '/api/certificates/{code}': { get: op('Community', 'Verify a certificate by its code', { auth: false, params: [idParam('code')] }) },
  '/api/notes': { get: op('Study', 'All your lesson notes') },
  '/api/lessons/{id}/note': {
    get: op('Study', 'Your note on a lesson', { params: [idParam()] }),
    put: op('Study', 'Save your note; empty content deletes it', { params: [idParam()], body: jsonBody({ content: { type: 'string' } }, ['content']) }),
  },
  '/api/flashcards': {
    get: op('Study', 'Your flashcards, soonest due first'),
    post: op('Study', 'Create a flashcard', {
      body: jsonBody({ front: { type: 'string' }, back: { type: 'string' }, lessonId: { type: 'string' } }, ['front', 'back']),
    }),
  },
  '/api/flashcards/{id}': { delete: op('Study', 'Delete a flashcard', { params: [idParam()] }) },
  '/api/flashcards/{id}/review': {
    post: op('Study', 'Grade a review; schedules the next one', {
      params: [idParam()],
      body: jsonBody({ grade: { type: 'string', enum: ['again', 'good', 'easy'] } }, ['grade']),
    }),
  },
  '/api/lessons/{id}/flashcards/draft': {
    post: op('Study', 'Add AI-written flashcards from the lesson to your deck (counts towards the AI quota)', { params: [idParam()] }),
  },
  '/api/saved-courses': { get: op('Study', 'Courses you saved for later') },
  '/api/saved-courses/{courseId}': {
    put: op('Study', 'Save a course', { params: [idParam('courseId')] }),
    delete: op('Study', 'Remove a saved course', { params: [idParam('courseId')] }),
  },
  '/api/practice': {
    get: op('Practice', 'Lessons you answer wrong most often, past sets and an unfinished set'),
    post: op('Practice', 'AI writes 5 questions from your recent mistakes, or from one course', { body: jsonBody({ courseId: { type: 'string' } }) }),
  },
  '/api/practice/{id}/submit': {
    post: op('Practice', 'Grade a practice set once; returns the right answers and lessons to review', {
      params: [idParam()],
      body: jsonBody({ answers: { type: 'array', items: { type: 'integer' } } }, ['answers']),
    }),
  },
  '/api/interviews': {
    get: op('Practice', 'Your mock interviews, newest first'),
    post: op('Practice', 'Start a mock interview and get the first question', {
      body: jsonBody(
        {
          topic: { type: 'string', enum: ['frontend', 'backend', 'database', 'git', 'algorithms', 'behavioral'] },
          level: { type: 'string', enum: ['intern', 'junior', 'middle'] },
          language: { type: 'string', enum: ['vi', 'en'] },
          jobDescription: { type: 'string', maxLength: 4000 },
        },
        ['topic', 'level', 'language'],
      ),
    }),
  },
  '/api/interviews/{id}': {
    get: op('Practice', 'One interview with scored answers and the report', { params: [idParam()] }),
    delete: op('Practice', 'Delete an interview', { params: [idParam()] }),
  },
  '/api/interviews/{id}/answers': {
    post: op('Practice', 'Answer the open question; returns the score and the next question, or the report after the fifth', {
      params: [idParam()],
      body: jsonBody({ turn: { type: 'integer', description: 'Index of the open question' }, answer: { type: 'string', maxLength: 4000 } }, ['turn', 'answer']),
    }),
  },
  '/api/interviews/{id}/finish': { post: op('Practice', 'Write the report again if it failed after the last answer', { params: [idParam()] }) },
  '/api/lessons/{id}/assignment': {
    get: op('Assignments', 'Task settings and your last 10 submissions', { params: [idParam()] }),
    put: op('Assignments', 'Set type, starter code, tests and rubric (course owner or admin)', {
      params: [idParam()],
      body: jsonBody(
        {
          kind: { type: 'string', enum: ['ESSAY', 'CODE'] },
          starterCode: { type: 'string', nullable: true },
          tests: { type: 'array', maxItems: 20, items: { type: 'object', properties: { call: { type: 'string', example: 'sum([1, 2])' }, expected: { description: 'Any JSON value' } } } },
          rubric: { type: 'array', minItems: 1, maxItems: 8, items: { type: 'object', properties: { name: { type: 'string' }, points: { type: 'integer', minimum: 1, maximum: 100 } } } },
        },
        ['kind', 'rubric'],
      ),
    }),
  },
  '/api/lessons/{id}/submissions': {
    post: op('Assignments', 'Submit work for AI grading; 70 completes the lesson. Without AI it waits for the instructor', {
      params: [idParam()],
      body: jsonBody({ content: { type: 'string', maxLength: 12000 } }, ['content']),
    }),
  },
  '/api/submissions': { get: op('Assignments', 'Submissions in your courses, ungraded first (instructor or admin)') },
  '/api/submissions/{id}': {
    patch: op('Assignments', 'Override the score and leave a note; notifies the learner', {
      params: [idParam()],
      body: jsonBody({ score: { type: 'integer', minimum: 0, maximum: 100 }, note: { type: 'string' } }, ['score']),
    }),
  },
  '/api/ai/courses': {
    post: op('AI', 'Outline a document into an unpublished course (instructor or admin)', { body: jsonBody({ text: { type: 'string', minLength: 300, maxLength: 40000 } }, ['text']) }),
  },
  '/api/lessons/{id}/rewrite': { post: op('AI', "Rewrite a lesson's text into teaching prose (course owner or admin)", { params: [idParam()] }) },
  '/api/sections/{id}/quiz': { post: op('AI', 'Append an AI-written quiz lesson to a section (course owner or admin)', { params: [idParam()] }) },
  '/api/auth/verify-email': { post: op('Auth', 'Confirm an email address with the token from the mail', { auth: false, body: jsonBody({ token: { type: 'string' } }, ['token']) }) },
  '/api/auth/verify-email/resend': { post: op('Auth', 'Send the verification mail again (3 per 15 minutes)') },
  '/api/ai/usage': { get: op('AI', 'Your AI tokens used today, the daily limit, and whether verifying your email would raise it') },
  '/api/ai/status': { get: op('AI', 'Whether an LLM is configured') },
  '/api/ai/chat/stream': {
    post: op('AI', 'Same as /api/ai/chat, streamed as server-sent events: conversation, tool, delta, done, error', {
      body: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AiChatRequest' } } } },
      ok: 'text/event-stream',
    }),
  },
  '/api/ai/conversations': {
    get: op('AI', 'Conversations of the current user, newest first (?lessonId= for the lesson widget)'),
    post: op('AI', 'Create an empty conversation', { body: jsonBody({ title: { type: 'string', maxLength: 120 } }) }),
  },
  '/api/ai/conversations/{id}': {
    patch: op('AI', 'Rename a conversation', { params: [idParam()], body: jsonBody({ title: { type: 'string' } }, ['title']) }),
    delete: op('AI', 'Delete a conversation and its messages', { params: [idParam()] }),
  },
  '/api/ai/conversations/{id}/messages': {
    get: op('AI', 'Messages of one conversation (?limit=)', { params: [idParam()] }),
  },
  '/api/lessons/{id}/video-url': {
    get: op('Videos', 'Signed 4-hour link for an uploaded video (only for viewers who may watch the lesson)', {
      auth: false,
      params: [idParam()],
    }),
  },
  '/api/lessons/{id}/quiz': {
    get: op('Quiz', 'Quiz questions; the answer key is only included for the course owner', { auth: false, params: [idParam()] }),
    put: op('Quiz', 'Replace all questions (course owner or admin)', {
      params: [idParam()],
      body: jsonBody(
        {
          questions: {
            type: 'array',
            maxItems: 50,
            items: {
              type: 'object',
              required: ['prompt', 'options', 'correctIndex'],
              properties: {
                prompt: { type: 'string' },
                options: { type: 'array', minItems: 2, maxItems: 6, items: { type: 'string' } },
                correctIndex: { type: 'integer', minimum: 0 },
                explanation: { type: 'string', nullable: true },
              },
            },
          },
        },
        ['questions'],
      ),
    }),
  },
  '/api/lessons/{id}/quiz/draft': {
    post: op('Quiz', 'AI-drafted questions from the course material, not saved (course owner or admin)', { params: [idParam()] }),
  },
  '/api/lessons/{id}/quiz/attempts': {
    post: op('Quiz', 'Submit answers; graded on the server, 70% passes and completes the lesson', {
      params: [idParam()],
      body: jsonBody({ answers: { type: 'array', items: { type: 'integer' } } }, ['answers']),
      ok: 'Graded attempt',
    }),
  },
  '/api/payments/config': { get: op('Payments', 'Whether online payment is configured', { auth: false }) },
  '/api/payments/checkout': {
    post: op('Payments', 'Enroll in a free course, or create a PENDING order and a signed VNPay payment URL', {
      body: jsonBody({ courseId: { type: 'string' } }, ['courseId']),
    }),
  },
  '/api/payments/vnpay/ipn': {
    get: op('Payments', 'VNPay server-to-server callback (signature-checked, idempotent); marks the order PAID and enrolls', { auth: false }),
  },
  '/api/payments/orders': { get: op('Payments', 'All orders (admin, ?status=)') },
  '/api/payments/orders/{txnRef}': {
    get: op('Payments', 'One order by its VNPay reference (its buyer or admin)', { params: [idParam('txnRef')] }),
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
