const json = (schema: unknown) => ({
  content: { 'application/json': { schema } },
})

const body = (schema: string) => ({
  required: true,
  ...json({ $ref: `#/components/schemas/${schema}` }),
})

const error = (description: string) => ({
  description,
  ...json({ $ref: '#/components/schemas/ApiError' }),
})

const secured = { security: [{ bearerAuth: [] }] }

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Cours-Alygne — Auth API',
    version: '1.0.0',
    description:
      'Socle pédagogique complet : comptes, JWT, sessions, vérification email, récupération du mot de passe et RBAC.',
  },
  servers: [{ url: 'http://localhost:3000/api', description: 'Développement local' }],
  tags: [
    { name: 'System' },
    { name: 'Authentication' },
    { name: 'Profile' },
    { name: 'Sessions' },
    { name: 'Users administration' },
    { name: 'Authorization demos' },
    { name: 'Courses' },
    { name: 'Enrollments' },
    { name: 'Administration' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ApiError: {
        type: 'object',
        required: ['success', 'error', 'request_id'],
        properties: {
          success: { type: 'boolean', const: false },
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: {},
            },
          },
          request_id: { type: 'string', format: 'uuid' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
          is_active: { type: 'boolean' },
          email_verified: { type: 'boolean' },
          email_verified_at: { type: ['string', 'null'], format: 'date-time' },
          last_login_at: { type: ['string', 'null'], format: 'date-time' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      TokenPair: {
        type: 'object',
        properties: {
          access_token: { type: 'string' },
          refresh_token: { type: 'string' },
          token_type: { type: 'string', const: 'Bearer' },
          expires_in: { type: 'integer', example: 900 },
          session_id: { type: 'string', format: 'uuid' },
        },
      },
      Session: {
        type: 'object',
        properties: {
          session_id: { type: 'string', format: 'uuid' },
          ip_address: { type: ['string', 'null'] },
          user_agent: { type: ['string', 'null'] },
          last_used_at: { type: 'string', format: 'date-time' },
          expires_at: { type: 'string', format: 'date-time' },
          is_current: { type: 'boolean' },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password', 'password_confirmation'],
        properties: {
          name: { type: 'string', example: 'Awa Ndiaye' },
          email: { type: 'string', format: 'email', example: 'awa@example.com' },
          password: { type: 'string', format: 'password', example: 'Secret123!' },
          password_confirmation: {
            type: 'string',
            format: 'password',
            example: 'Secret123!',
          },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' },
        },
      },
      RefreshInput: {
        type: 'object',
        required: ['refresh_token'],
        properties: { refresh_token: { type: 'string' } },
      },
      ForgotPasswordInput: {
        type: 'object',
        required: ['email'],
        properties: { email: { type: 'string', format: 'email' } },
      },
      ResetPasswordInput: {
        type: 'object',
        required: ['token', 'password', 'password_confirmation'],
        properties: {
          token: { type: 'string' },
          password: { type: 'string', format: 'password' },
          password_confirmation: { type: 'string', format: 'password' },
        },
      },
      VerifyEmailInput: {
        type: 'object',
        required: ['token'],
        properties: { token: { type: 'string' } },
      },
      UpdateProfileInput: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' } },
      },
      ChangePasswordInput: {
        type: 'object',
        required: ['current_password', 'password', 'password_confirmation'],
        properties: {
          current_password: { type: 'string', format: 'password' },
          password: { type: 'string', format: 'password' },
          password_confirmation: { type: 'string', format: 'password' },
        },
      },
      ChangeEmailInput: {
        type: 'object',
        required: ['email', 'current_password'],
        properties: {
          email: { type: 'string', format: 'email' },
          current_password: { type: 'string', format: 'password' },
        },
      },
      DeactivateAccountInput: {
        type: 'object',
        required: ['current_password', 'confirmation'],
        properties: {
          current_password: { type: 'string', format: 'password' },
          confirmation: { type: 'string', const: 'DESACTIVER' },
        },
      },
      UpdateUserRoleInput: {
        type: 'object',
        required: ['role'],
        properties: {
          role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
        },
      },
      UpdateUserActiveInput: {
        type: 'object',
        required: ['is_active'],
        properties: {
          is_active: { type: 'boolean' },
        },
      },
      CreateUserInput: {
        allOf: [
          { $ref: '#/components/schemas/RegisterInput' },
          {
            type: 'object',
            required: ['role'],
            properties: {
              role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
              is_active: { type: 'boolean', default: true },
              email_verified: { type: 'boolean', default: false },
            },
          },
        ],
      },
      CourseInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 255 },
          description: { type: ['string', 'null'], maxLength: 10000 },
          image: { type: ['string', 'null'], format: 'uri', maxLength: 500 },
        },
      },
      CourseUpdateInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 255 },
          description: { type: ['string', 'null'], maxLength: 10000 },
          image: { type: ['string', 'null'], format: 'uri', maxLength: 500 },
        },
      },
      ModuleInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 255 },
          order: { type: 'integer', minimum: 0 },
        },
      },
      LessonInput: {
        type: 'object',
        required: ['title', 'content'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 255 },
          content: { type: 'string', minLength: 1 },
          order: { type: 'integer', minimum: 0 },
          videos: { type: 'array', items: { $ref: '#/components/schemas/LessonVideoInput' } },
        },
      },
      LessonVideoInput: {
        type: 'object',
        required: ['url'],
        properties: {
          title: { type: ['string', 'null'], minLength: 1, maxLength: 255 },
          url: { type: 'string', format: 'uri', maxLength: 500 },
          order: { type: 'integer', minimum: 0 },
        },
      },
      EnrollLearnerInput: {
        type: 'object',
        required: ['userId'],
        properties: { userId: { type: 'string', format: 'uuid' } },
      },
      LessonProgressInput: {
        type: 'object',
        required: ['isCompleted'],
        properties: { isCompleted: { type: 'boolean' } },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        operationId: 'health',
        summary: 'Vérifie le processus HTTP',
        responses: { '200': { description: 'API disponible' } },
      },
    },
    '/health/database': {
      get: {
        tags: ['System'],
        operationId: 'databaseHealth',
        summary: 'Vérifie la connexion MySQL',
        responses: { '200': { description: 'MySQL disponible' }, '500': error('MySQL indisponible') },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        operationId: 'register',
        summary: 'Crée un compte apprenant et une première session',
        requestBody: body('RegisterInput'),
        responses: {
          '201': { description: 'Compte créé' },
          '400': error('Données invalides'),
          '409': error('Email déjà utilisé'),
          '429': error('Trop de tentatives'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        operationId: 'login',
        summary: 'Ouvre une session',
        requestBody: body('LoginInput'),
        responses: {
          '200': { description: 'Utilisateur et paire de jetons' },
          '401': error('Identifiants invalides'),
          '429': error('Compte ou IP limité'),
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Authentication'],
        operationId: 'refresh',
        summary: 'Effectue la rotation du refresh token',
        requestBody: body('RefreshInput'),
        responses: {
          '200': { description: 'Nouvelle paire de jetons' },
          '401': error('Jeton invalide, expiré ou réutilisé'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Authentication'],
        operationId: 'logout',
        summary: 'Révoque la session du refresh token',
        requestBody: body('RefreshInput'),
        responses: { '200': { description: 'Déconnexion idempotente' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'forgotPassword',
        summary: 'Demande un lien sans révéler si le compte existe',
        requestBody: body('ForgotPasswordInput'),
        responses: { '202': { description: 'Demande acceptée' }, '429': error('Limite atteinte') },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'resetPassword',
        summary: 'Consomme un token et remplace le mot de passe',
        requestBody: body('ResetPasswordInput'),
        responses: { '200': { description: 'Mot de passe modifié' }, '410': error('Token expiré ou utilisé') },
      },
    },
    '/auth/email/verify': {
      post: {
        tags: ['Authentication'],
        operationId: 'verifyEmail',
        summary: 'Vérifie une adresse avec un token à usage unique',
        requestBody: body('VerifyEmailInput'),
        responses: { '200': { description: 'Adresse vérifiée' }, '410': error('Token expiré ou utilisé') },
      },
    },
    '/auth/me': {
      get: {
        ...secured,
        tags: ['Profile'],
        operationId: 'me',
        summary: 'Retourne le profil courant',
        responses: { '200': { description: 'Profil' }, '401': error('Non authentifié') },
      },
    },
    '/auth/profile': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'updateProfile',
        summary: 'Modifie le nom du profil',
        requestBody: body('UpdateProfileInput'),
        responses: { '200': { description: 'Profil modifié' }, '401': error('Non authentifié') },
      },
    },
    '/auth/password': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changePassword',
        summary: 'Change le mot de passe et révoque toutes les sessions',
        requestBody: body('ChangePasswordInput'),
        responses: { '200': { description: 'Mot de passe modifié' }, '401': error('Mot de passe actuel incorrect') },
      },
    },
    '/auth/email/change': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changeEmail',
        summary: 'Change l’email, révoque les sessions et demande une vérification',
        requestBody: body('ChangeEmailInput'),
        responses: { '200': { description: 'Adresse modifiée' }, '409': error('Adresse déjà utilisée') },
      },
    },
    '/auth/email/verification-notification': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'resendVerification',
        summary: 'Renvoie le lien de vérification',
        responses: { '202': { description: 'Demande acceptée' }, '429': error('Limite atteinte') },
      },
    },
    '/auth/logout-all': {
      post: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'logoutAll',
        summary: 'Révoque toutes les sessions',
        responses: { '200': { description: 'Toutes les sessions sont révoquées' } },
      },
    },
    '/auth/sessions': {
      get: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'listSessions',
        summary: 'Liste, recherche, filtre et pagine les appareils connectés',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'ip_address', in: 'query', schema: { type: 'string', maxLength: 45 } },
          { name: 'is_current', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { '200': { description: 'Sessions actives paginées' } },
      },
    },
    '/auth/sessions/{sessionId}': {
      delete: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'revokeSession',
        summary: 'Révoque une session appartenant au compte',
        parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Session révoquée' }, '404': error('Session introuvable') },
      },
    },
    '/auth/account': {
      delete: {
        ...secured,
        tags: ['Profile'],
        operationId: 'deactivateAccount',
        summary: 'Désactive le compte après confirmation',
        requestBody: body('DeactivateAccountInput'),
        responses: {
          '200': { description: 'Compte désactivé' },
          '400': error('Confirmation invalide'),
          '401': error('Mot de passe actuel incorrect'),
          '403': error('Action interdite'),
        },
      },
    },
    '/users': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listUsers',
        summary: 'Liste, filtre et pagine les utilisateurs',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          {
            name: 'role',
            in: 'query',
            schema: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
          },
          { name: 'is_active', in: 'query', schema: { type: 'boolean' } },
          { name: 'is_verified', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { '200': { description: 'Liste paginée' }, '403': error('Admin requis') },
      },
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'createUser',
        summary: 'Crée un utilisateur avec un rôle',
        requestBody: body('CreateUserInput'),
        responses: { '201': { description: 'Utilisateur créé' }, '409': error('Email utilisé') },
      },
    },
    '/users/{id}': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'showUser',
        summary: 'Affiche un utilisateur',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Utilisateur' }, '404': error('Introuvable') },
      },
    },
    '/users/{id}/role': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserRole',
        summary: 'Modifie le rôle et révoque les sessions',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('UpdateUserRoleInput'),
        responses: { '200': { description: 'Rôle modifié' }, '403': error('Dernier admin protégé') },
      },
    },
    '/users/{id}/active': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserStatus',
        summary: 'Active ou désactive un compte',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('UpdateUserActiveInput'),
        responses: { '200': { description: 'Statut modifié' }, '403': error('Action interdite') },
      },
    },
    '/users/{id}/revoke-sessions': {
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'adminRevokeSessions',
        summary: 'Révoque toutes les sessions d’un utilisateur',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Sessions révoquées' } },
      },
    },
    '/users/{id}/security-events': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listSecurityEvents',
        summary: 'Liste, recherche, filtre et pagine les événements d’authentification',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['success', 'failure'] } },
          { name: 'event_type', in: 'query', schema: { type: 'string', maxLength: 64 } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { '200': { description: 'Événements paginés' } },
      },
    },
    '/courses': {
      get: {
        tags: ['Courses'],
        operationId: 'listCourses',
        summary: 'Liste, recherche, filtre et pagine les cours publiés',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'teacher_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'has_image', in: 'query', schema: { type: 'boolean' } },
          {
            name: 'status',
            in: 'query',
            schema: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] },
          },
          { name: 'scope', in: 'query', schema: { type: 'string', enum: ['mine', 'all'] } },
        ],
        responses: { '200': { description: 'Cours paginés selon la portée autorisée' } },
      },
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createCourse',
        summary: 'Crée un cours',
        requestBody: body('CourseInput'),
        responses: { '201': { description: 'Cours créé' }, '403': error('Accès refusé') },
      },
    },
    '/courses/{id}': {
      get: {
        tags: ['Courses'],
        operationId: 'showCourse',
        summary: 'Affiche un cours et son programme',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Cours et modules avec leçons' }, '404': error('Cours introuvable') },
      },
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateCourse',
        summary: 'Modifie un cours',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('CourseUpdateInput'),
        responses: { '200': { description: 'Cours modifié' }, '403': error('Accès refusé') },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteCourse',
        summary: 'Supprime un cours',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Cours supprimé' }, '403': error('Accès refusé') },
      },
    },
    '/courses/{id}/publish': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'publishCourse',
        summary: 'Publie un cours',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Cours publié' }, '403': error('Accès refusé') },
      },
    },
    '/courses/{id}/unpublish': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'unpublishCourse',
        summary: 'Dépublie un cours',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Cours dépublié' }, '403': error('Accès refusé') },
      },
    },
    '/courses/{id}/archive': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'archiveCourse',
        summary: 'Archive un cours (admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Cours archivé' }, '403': error('Réservé aux administrateurs') },
      },
    },
    '/courses/{courseId}/modules': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createCourseModule',
        summary: 'Administrateur : ajoute un module au cours',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('ModuleInput'),
        responses: { '201': { description: 'Module créé' }, '403': error('Accès refusé') },
      },
    },
    '/courses/modules/{moduleId}': {
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateCourseModule',
        summary: 'Administrateur : modifie un module',
        parameters: [{ name: 'moduleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            minProperties: 1,
            properties: {
              title: { type: 'string', minLength: 1, maxLength: 255 },
              order: { type: 'integer', minimum: 0 },
            },
          }),
        },
        responses: { '200': { description: 'Module modifié' }, '403': error('Accès refusé') },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteCourseModule',
        summary: 'Administrateur : supprime un module',
        parameters: [{ name: 'moduleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Module supprimé' }, '403': error('Accès refusé') },
      },
    },
    '/courses/modules/{moduleId}/lessons': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createModuleLesson',
        summary: 'Ajoute une leçon au module',
        parameters: [{ name: 'moduleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('LessonInput'),
        responses: { '201': { description: 'Leçon créée' }, '403': error('Accès refusé') },
      },
    },
    '/courses/lessons/{lessonId}': {
      get: {
        ...secured,
        tags: ['Courses'],
        operationId: 'showLessonContent',
        summary: 'Affiche le contenu protégé d’une leçon',
        parameters: [{ name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Contenu accessible au propriétaire, admin ou apprenant inscrit' }, '403': error('Inscription requise') },
      },
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateLesson',
        summary: 'Modifie une leçon',
        parameters: [{ name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            minProperties: 1,
            properties: {
              title: { type: 'string', minLength: 1, maxLength: 255 },
              content: { type: 'string', minLength: 1 },
              order: { type: 'integer', minimum: 0 },
            },
          }),
        },
        responses: { '200': { description: 'Leçon modifiée' }, '403': error('Accès refusé') },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteLesson',
        summary: 'Supprime une leçon',
        parameters: [{ name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Leçon supprimée' }, '403': error('Accès refusé') },
      },
    },
    '/courses/lessons/{lessonId}/videos/{videoId}': {
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateLessonVideo',
        summary: 'Modifie une vidéo de leçon',
        parameters: [
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'videoId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            minProperties: 1,
            properties: {
              title: { type: ['string', 'null'], minLength: 1, maxLength: 255 },
              url: { type: 'string', format: 'uri', maxLength: 500 },
              order: { type: 'integer', minimum: 0 },
            },
          }),
        },
        responses: { '200': { description: 'Vidéo modifiée' }, '403': error('Accès refusé') },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteLessonVideo',
        summary: 'Supprime une vidéo de leçon',
        parameters: [
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'videoId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Vidéo supprimée' }, '403': error('Accès refusé') },
      },
    },
    '/courses/lessons/{lessonId}/videos': {
      get: {
        tags: ['Courses'],
        operationId: 'listLessonVideos',
        summary: 'Liste, recherche, filtre et pagine les vidéos d’une leçon',
        parameters: [
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'has_title', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { '200': { description: 'Vidéos paginées' }, '404': error('Leçon introuvable') },
      },
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'addLessonVideo',
        summary: 'Ajoute une vidéo à une leçon',
        parameters: [{ name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('LessonVideoInput'),
        responses: { '201': { description: 'Vidéo créée' }, '403': error('Accès refusé') },
      },
    },
    '/courses/{courseId}/enrollments': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'listCourseEnrollments',
        summary: 'Liste, recherche, filtre et pagine les inscriptions d’un cours',
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'user_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { '200': { description: 'Inscriptions paginées' }, '403': error('Accès refusé') },
      },
      post: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'enrollLearner',
        summary: 'Inscrit un apprenant à un cours',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('EnrollLearnerInput'),
        responses: { '201': { description: 'Inscription créée' }, '403': error('Accès refusé') },
      },
    },
    '/enrollments/me': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'listMyEnrollments',
        summary: 'Liste, recherche, filtre et pagine mes inscriptions',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'course_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          {
            name: 'course_status',
            in: 'query',
            schema: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] },
          },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { '200': { description: 'Mes inscriptions paginées' } },
      },
    },
    '/enrollments': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'listAllEnrollments',
        summary: 'Liste toutes les inscriptions (admin)',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'per_page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'course_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'user_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { '200': { description: 'Inscriptions globales paginées' }, '403': error('Réservé aux administrateurs') },
      },
    },
    '/enrollments/{enrollmentId}/progress': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'listEnrollmentProgress',
        summary: 'Affiche la progression de sa propre inscription',
        parameters: [{ name: 'enrollmentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Progression par leçon et résumé' }, '403': error('Accès refusé') },
      },
    },
    '/enrollments/{enrollmentId}': {
      delete: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'unenrollFromCourse',
        summary: 'Quitte une inscription (apprenant ou administrateur)',
        parameters: [{ name: 'enrollmentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Inscription supprimée' }, '403': error('Accès refusé') },
      },
    },
    '/enrollments/{enrollmentId}/lessons/{lessonId}/progress': {
      put: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'updateLessonProgress',
        summary: 'Met à jour la progression d’une leçon',
        parameters: [
          { name: 'enrollmentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: body('LessonProgressInput'),
        responses: { '200': { description: 'Progression enregistrée' }, '403': error('Accès refusé') },
      },
    },
    '/courses/{courseId}/progress': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'listCourseProgress',
        summary: 'Affiche la progression des apprenants d’un cours',
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'per_page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
        ],
        responses: { '200': { description: 'Progression paginée' }, '403': error('Accès refusé') },
      },
    },
    '/courses/{courseId}/enroll': {
      post: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'selfEnroll',
        summary: 'Inscrit l’utilisateur au cours publié',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '201': { description: 'Inscription créée' }, '409': error('Déjà inscrit') },
      },
    },
    '/admin/activity': {
      get: {
        ...secured,
        tags: ['Administration'],
        operationId: 'listAdminActivity',
        summary: 'Liste les événements d’authentification, d’administration et métier',
        description:
          'Inclut les mutations sur utilisateurs, cours, modules, leçons, inscriptions et progression.',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'per_page', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
          { name: 'user_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'event_type', in: 'query', schema: { type: 'string', maxLength: 64 } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['success', 'failure'] } },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { '200': { description: 'Activité paginée' }, '403': error('Réservé aux administrateurs') },
      },
    },
    '/demo/authenticated': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAuthenticated',
        summary: 'Démontre authenticate',
        responses: { '200': { description: 'Autorisé' }, '401': error('Non authentifié') },
      },
    },
    '/demo/verified': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoVerified',
        summary: 'Démontre requireVerifiedEmail',
        responses: { '200': { description: 'Autorisé' }, '403': error('Email non vérifié') },
      },
    },
    '/demo/admin': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAdmin',
        summary: 'Démontre authorize(admin)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
    '/demo/teaching-team': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoTeachingTeam',
        summary: 'Démontre authorize(admin, teacher)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
  },
} as const
