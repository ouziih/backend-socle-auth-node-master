'use strict'

const bcrypt = require('bcryptjs')
const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    const now = new Date()
    const passwordHash = await bcrypt.hash('Password123!', 10)

    // =========================================================================
    // 1. PROFESSEURS & APPRENANTS
    // =========================================================================
    const teachers = [
      {
        id: randomUUID(),
        name: 'Moussa Diop',
        email: 'moussa.diop@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Sophie Martin',
        email: 'sophie.martin@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Pr. Cheikh Ndiaye',
        email: 'cheikh.ndiaye@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Aminata Touré',
        email: 'aminata.toure@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
    ]

    const learners = [
      {
        id: randomUUID(),
        name: 'Fatou Sow',
        email: 'fatou.sow@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Alexandre Dubois',
        email: 'alexandre.dubois@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Mariam Koné',
        email: 'mariam.kone@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Ibrahima Ba',
        email: 'ibrahima.ba@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Claire Leroy',
        email: 'claire.leroy@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Omar Fall',
        email: 'omar.fall@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Sarah Diallo',
        email: 'sarah.diallo@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Julien Moreau',
        email: 'julien.moreau@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
    ]

    // Vérifier les utilisateurs existants pour réutiliser leur ID ou les insérer sans erreur
    const demoEmails = [...teachers, ...learners].map((u) => `'${u.email}'`).join(',')
    const [existingUsers] = await queryInterface.sequelize.query(
      `SELECT id, email FROM users WHERE email IN (${demoEmails})`,
    )
    const existingMap = new Map(existingUsers.map((u) => [u.email, u.id]))

    teachers.forEach((t) => {
      if (existingMap.has(t.email)) {
        t.id = existingMap.get(t.email)
      }
    })
    learners.forEach((l) => {
      if (existingMap.has(l.email)) {
        l.id = existingMap.get(l.email)
      }
    })

    const usersToInsert = [...teachers, ...learners].filter((u) => !existingMap.has(u.email))
    if (usersToInsert.length > 0) {
      await queryInterface.bulkInsert('users', usersToInsert)
    }

    // =========================================================================
    // 2. DÉFINITION DES 10 COURS, MODULES, LEÇONS & VIDÉOS
    // =========================================================================
    const rawCourses = [
      // -----------------------------------------------------------------------
      // TECH (4 Cours)
      // -----------------------------------------------------------------------
      {
        teacherId: teachers[0].id,
        title: 'Architecture Backend avec Node.js, TypeScript & Clean Architecture',
        description:
          'Maîtrisez la conception d’API REST résilientes et hautement évolutives. Au programme : Domain-Driven Design, Sequelize ORM, pipeline de middlewares, authentification JWT/Refresh Tokens avec rotation, et suite complète de tests Vitest.',
        image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'Fondations TypeScript & Bonnes Pratiques Backend',
            lessons: [
              {
                title: 'Configuration du runtime Node.js et du tsconfig strict',
                content: 'Installation des outils, flags strict, tsx pour le watch mode et scripts npm de validation.',
                videos: [
                  { title: 'Setup de projet Node 22 & TypeScript', url: 'https://assets.cours-alygne.test/videos/tech/node-setup.mp4', order: 0 },
                  { title: 'Comprendre tsconfig.json et ESM', url: 'https://assets.cours-alygne.test/videos/tech/tsconfig-deep-dive.mp4', order: 1 },
                ],
              },
              {
                title: 'Architecture modulaire en couches (Controller, Service, Repository)',
                content: 'Séparation stricte des responsabilités pour garantir la testabilité et la maintenabilité du code.',
                videos: [
                  { title: 'Pattern Repository et inversion de dépendance', url: 'https://assets.cours-alygne.test/videos/tech/clean-arch-overview.mp4', order: 0 },
                ],
              },
              {
                title: 'Validation des entrées avec Zod',
                content: 'Création de schémas de validation stricts pour params, query strings et payloads HTTP.',
                videos: [
                  { title: 'Tutoriel Zod et typage inféré', url: 'https://assets.cours-alygne.test/videos/tech/zod-validation.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Persistance de Données avec MySQL et Sequelize',
            lessons: [
              {
                title: 'Modélisation relationnelle et contraintes d’intégrité',
                content: 'Gestion des clés étrangères, indexes d’optimisation, contraintes d’unicité et cascades.',
                videos: [
                  { title: 'Conception relationnelle avec Sequelize', url: 'https://assets.cours-alygne.test/videos/tech/sequelize-models.mp4', order: 0 },
                  { title: 'Pièges courants des contraintes MySQL', url: 'https://assets.cours-alygne.test/videos/tech/mysql-constraints.mp4', order: 1 },
                ],
              },
              {
                title: 'Gestion des Migrations et Seeders en équipe',
                content: 'Cycle de vie des migrations : up, down, transactions DDL et synchronisation des schémas.',
                videos: [
                  { title: 'Automatiser les migrations en CI/CD', url: 'https://assets.cours-alygne.test/videos/tech/migrations-best-practices.mp4', order: 0 },
                ],
              },
              {
                title: 'Optimisation des requêtes et pagination par curseur',
                content: 'Techniques de pagination efficace avec LIMIT/OFFSET et pagination par identifiant pour grosses volumétries.',
                videos: [],
              },
            ],
          },
          {
            title: 'Sécurité Avancée, Authentification et Tokens',
            lessons: [
              {
                title: 'Hachage sécurisé avec bcrypt et salage adaptatif',
                content: 'Pourquoi le salage aléatoire est essentiel contre les tables arc-en-ciel et comment calibrer le cost factor.',
                videos: [
                  { title: 'Bcrypt sous le capot', url: 'https://assets.cours-alygne.test/videos/tech/bcrypt-security.mp4', order: 0 },
                ],
              },
              {
                title: 'Rotation des Refresh Tokens & Détection de vol',
                content: 'Mise en place d’une chaîne de tokens avec invalidation immédiate de la session en cas de replay attack.',
                videos: [
                  { title: 'Implémentation de la rotation de tokens', url: 'https://assets.cours-alygne.test/videos/tech/jwt-refresh-rotation.mp4', order: 0 },
                  { title: 'Audit de sécurité des tokens en direct', url: 'https://assets.cours-alygne.test/videos/tech/tokens-audit-demo.mp4', order: 1 },
                ],
              },
              {
                title: 'Traçabilité et journalisation structurée avec Pino & Request ID',
                content: 'Corrélation des requêtes HTTP à l’aide du header x-request-id et formats de log JSON pour ELK/Grafana.',
                videos: [
                  { title: 'Logs structurés et traçabilité', url: 'https://assets.cours-alygne.test/videos/tech/pino-request-id.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Tests Automatisés et Assurance Qualité',
            lessons: [
              {
                title: 'Tests unitaires rapides et isolés avec Vitest',
                content: 'Techniques de mock sans dépendance de base de données réelle pour tester la logique métier.',
                videos: [
                  { title: 'Vitest pour les services backend', url: 'https://assets.cours-alygne.test/videos/tech/vitest-unit-testing.mp4', order: 0 },
                ],
              },
              {
                title: 'Tests d’intégration d’API avec Supertest',
                content: 'Test de bout en bout des endpoints, codes de statut HTTP, en-têtes et formats de réponse JSON.',
                videos: [
                  { title: 'Supertest en action sur les routes Express', url: 'https://assets.cours-alygne.test/videos/tech/supertest-endpoints.mp4', order: 0 },
                ],
              },
            ],
          },
        ],
      },
      {
        teacherId: teachers[1].id,
        title: 'DevOps & Conteneurisation : De Docker à Kubernetes',
        description:
          'Construisez des environnements reproductibles et automatisés. Apprenez le packaging de vos microservices, la composition multi-conteneurs, l’orchestration avec Kubernetes et le monitoring en production.',
        image: 'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'Fondamentaux de Docker & Multi-stage Builds',
            lessons: [
              {
                title: 'Anatomie d’un Dockerfile optimisé pour Node.js',
                content: 'Utilisation des images Alpine, mise en cache des couches et construction multi-étapes pour réduire la taille.',
                videos: [
                  { title: 'Créer un Dockerfile léger et sécurisé', url: 'https://assets.cours-alygne.test/videos/tech/dockerfile-best-practices.mp4', order: 0 },
                ],
              },
              {
                title: 'Docker Compose pour les environnements de développement',
                content: 'Orchestrer application web, base MySQL, Redis et serveur SMTP local en une seule commande docker compose up.',
                videos: [
                  { title: 'Docker compose pour les devs', url: 'https://assets.cours-alygne.test/videos/tech/docker-compose-stack.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Orchestration avec Kubernetes (K8s)',
            lessons: [
              {
                title: 'Pods, Deployments et Services',
                content: 'Comprendre l’architecture de Kubernetes et les primitives indispensables au déploiement sans interruption.',
                videos: [
                  { title: 'Introduction à Kubernetes', url: 'https://assets.cours-alygne.test/videos/tech/k8s-basics.mp4', order: 0 },
                  { title: 'Déployer son premier service K8s', url: 'https://assets.cours-alygne.test/videos/tech/k8s-deployments.mp4', order: 1 },
                ],
              },
              {
                title: 'Ingress Controllers, Secrets et ConfigMaps',
                content: 'Routage externe avec Nginx Ingress et gestion sécurisée des identifiants et variables d’environnement.',
                videos: [
                  { title: 'Gestion des secrets en cluster K8s', url: 'https://assets.cours-alygne.test/videos/tech/k8s-secrets.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Pipelines CI/CD et Déploiement Continu',
            lessons: [
              {
                title: 'Automatisation avec GitHub Actions',
                content: 'Création d’un workflow CI/CD complet : linting, test, build de conteneur et push vers un registry privé.',
                videos: [
                  { title: 'GitHub Actions pour le backend', url: 'https://assets.cours-alygne.test/videos/tech/github-actions-pipeline.mp4', order: 0 },
                ],
              },
              {
                title: 'Stratégies de déploiement Blue/Green et Canary',
                content: 'Limiter les risques de mise en production avec des rollouts progressifs et retours arrière instantanés.',
                videos: [],
              },
            ],
          },
        ],
      },
      {
        teacherId: teachers[0].id,
        title: 'Intelligence Artificielle & Deep Learning avec Python',
        description:
          'Plongez au cœur des réseaux de neurones, de la vision par ordinateur et du traitement du langage naturel (NLP). De la théorie mathématique aux modèles fondateurs et LLMs modernes.',
        image: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'Mathématiques & Fondamentaux du Machine Learning',
            lessons: [
              {
                title: 'Algèbre linéaire, calcul matriciel et descente de gradient',
                content: 'Comprendre mathématiquement la rétropropagation du gradient et l’optimisation des poids synaptiques.',
                videos: [
                  { title: 'Intuition géométrique de la descente de gradient', url: 'https://assets.cours-alygne.test/videos/tech/gradient-descent.mp4', order: 0 },
                ],
              },
              {
                title: 'Préparation des données avec Pandas et NumPy',
                content: 'Nettoyage des données, normalisation, encodage one-hot et division train/validation/test.',
                videos: [
                  { title: 'Manipulation avancée avec Pandas', url: 'https://assets.cours-alygne.test/videos/tech/pandas-preprocessing.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Réseaux de Neurones avec PyTorch',
            lessons: [
              {
                title: 'Construire son premier Perceptron Multicouche (MLP)',
                content: 'Définir des couches fully-connected, fonctions d’activation ReLU et calcul de perte cross-entropy.',
                videos: [
                  { title: 'Coder un réseau de neurones en PyTorch', url: 'https://assets.cours-alygne.test/videos/tech/pytorch-mlp.mp4', order: 0 },
                ],
              },
              {
                title: 'Vision par ordinateur avec les CNN (Convolutional Neural Networks)',
                content: 'Filtres de convolution, pooling et classification d’images avec transfert learning sur ResNet.',
                videos: [
                  { title: 'CNN et traitement d’image', url: 'https://assets.cours-alygne.test/videos/tech/cnn-architecture.mp4', order: 0 },
                  { title: 'Fine-tuning de modèles pré-entraînés', url: 'https://assets.cours-alygne.test/videos/tech/transfer-learning.mp4', order: 1 },
                ],
              },
            ],
          },
          {
            title: 'Architecture Transformer & LLM',
            lessons: [
              {
                title: 'Mécanismes d’attention : Self-Attention et Multi-Head Attention',
                content: 'Décryptage de l’article Attention is All You Need et révolution des modèles de langage.',
                videos: [
                  { title: 'Comprendre l’attention en 20 minutes', url: 'https://assets.cours-alygne.test/videos/tech/attention-mechanism.mp4', order: 0 },
                ],
              },
              {
                title: 'Fine-Tuning et RAG (Retrieval-Augmented Generation)',
                content: 'Enrichir les LLMs avec des embeddings vectoriels, recherche sémantique et bases vectorielles.',
                videos: [
                  { title: 'Architecture RAG complète de A à Z', url: 'https://assets.cours-alygne.test/videos/tech/rag-architecture.mp4', order: 0 },
                ],
              },
            ],
          },
        ],
      },
      {
        teacherId: teachers[1].id,
        title: 'Sécurité Offensive, Hacking Éthique & Pentest',
        description:
          'Formation pratique à l’audit de sécurité technique. Découvrez les vulnérabilités du Top 10 OWASP, l’ingénierie sociale et les méthodes de défense en profondeur.',
        image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&auto=format&fit=crop&q=80',
        status: 'DRAFT', // SCÉNARIO BROUILLON (non visible des élèves)
        modules: [
          {
            title: 'Méthodologie d’un Pentest & Reconnaissance',
            lessons: [
              {
                title: 'Cadre légal et règles d’engagement',
                content: 'Ce qui distingue le pentest éthique de l’intrusion illégale : contrats, périmètre et déontologie.',
                videos: [
                  { title: 'Éthique et cadre juridique du hacker', url: 'https://assets.cours-alygne.test/videos/tech/ethical-hacking-legal.mp4', order: 0 },
                ],
              },
              {
                title: 'OSINT : Collecte passive et active de renseignements',
                content: 'Énumération DNS, scan Shodan, cartographie des sous-domaines et analyse de surface d’attaque.',
                videos: [
                  { title: 'Outils et astuces OSINT', url: 'https://assets.cours-alygne.test/videos/tech/osint-recon.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Exploitation des Vulnérabilités Web (OWASP Top 10)',
            lessons: [
              {
                title: 'Injections SQL et contournements d’authentification',
                content: 'Comprendre les injections SQL aveugles, basées sur le temps et prévention par requêtes paramétrées.',
                videos: [
                  { title: 'Démonstration SQL Injection en lab', url: 'https://assets.cours-alygne.test/videos/tech/sqli-demo.mp4', order: 0 },
                ],
              },
              {
                title: 'Cross-Site Scripting (XSS) et CSRF',
                content: 'Différences entre XSS stockée, réfléchie et DOM-based, utilisation de Content Security Policy (CSP).',
                videos: [],
              },
            ],
          },
        ],
      },

      // -----------------------------------------------------------------------
      // HISTOIRE (3 Cours)
      // -----------------------------------------------------------------------
      {
        teacherId: teachers[2].id,
        title: 'L’Épopée des Grands Empires d’Afrique de l’Ouest',
        description:
          'Une traversée fascinante de l’histoire médiévale et moderne africaine. Explorez l’Empire du Ghana, l’Empire du Mali de Kankan Moussa, la puissance de l’Empire Songhaï et leurs universités florissantes.',
        image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'Le Wagadou : L’Empire du Ghana (IVe - XIIIe siècle)',
            lessons: [
              {
                title: 'Aux origines de l’or du Soudan et du commerce transsaharien',
                content: 'Organisation politique des rois de Koumbi Saleh, exploitation du sel et des mines d’or de Bambouk.',
                videos: [
                  { title: 'Le Wagadou et la route de l’or', url: 'https://assets.cours-alygne.test/videos/histoire/empire-ghana.mp4', order: 0 },
                ],
              },
              {
                title: 'Société, coutumes et déclin sous les assauts almoravides',
                content: 'Analyse critique des sources arabes (Al-Bakri) et archéologie moderne des cités fortifiées.',
                videos: [],
              },
            ],
          },
          {
            title: 'L’Empire du Mali et la Charte de Kouroukan Fouga',
            lessons: [
              {
                title: 'Soundiata Keïta et la bataille de Kirina (1235)',
                content: 'L’unification des clans mandingues et l’une des premières déclarations des droits humains.',
                videos: [
                  { title: 'Soundiata Keïta : du mythe à l’histoire', url: 'https://assets.cours-alygne.test/videos/histoire/soundiata-keita.mp4', order: 0 },
                  { title: 'Analyse de la charte de Kouroukan Fouga', url: 'https://assets.cours-alygne.test/videos/histoire/charte-mandingue.mp4', order: 1 },
                ],
              },
              {
                title: 'Mansa Moussa et le pèlerinage légendaire de 1324',
                content: 'L’homme le plus riche de l’histoire, le passage au Caire et le rayonnement culturel de Tombouctou.',
                videos: [
                  { title: 'Mansa Moussa et le rayonnement du Mali', url: 'https://assets.cours-alygne.test/videos/histoire/mansa-moussa.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'L’Empire Songhaï et les Savoirs de Tombouctou',
            lessons: [
              {
                title: 'Sonni Ali Ber et l’expansion territoriale foudroyante',
                content: 'Stratégies militaires navales sur le fleuve Niger et rivalités avec les villes commerçantes.',
                videos: [
                  { title: 'Sonni Ali Ber, conquérant du Niger', url: 'https://assets.cours-alygne.test/videos/histoire/sonni-ali-ber.mp4', order: 0 },
                ],
              },
              {
                title: 'Askia Mohammed et l’Université de Sankoré',
                content: 'L’âge d’or des manuscrits scientifiques, théologiques, médicaux et astronomiques de Tombouctou.',
                videos: [
                  { title: 'Les manuscrits oubliés de Tombouctou', url: 'https://assets.cours-alygne.test/videos/histoire/manuscrits-tombouctou.mp4', order: 0 },
                ],
              },
            ],
          },
        ],
      },
      {
        teacherId: teachers[2].id,
        title: 'La Révolution Industrielle & les Mutations du Monde Moderne',
        description:
          'Comprendre le basculement technologique, démographique et économique du XVIIIe au début du XXe siècle. De la machine à vapeur aux luttes sociales et à l’urbanisation accélérée.',
        image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'La Première Révolution Industrielle (1760-1840)',
            lessons: [
              {
                title: 'La machine à vapeur de James Watt et le règne du charbon',
                content: 'Révolution des transports, essor du chemin de fer et mécanisation fulgurante du textile.',
                videos: [
                  { title: 'Le charbon et la vapeur : genèse industrielle', url: 'https://assets.cours-alygne.test/videos/histoire/machine-vapeur.mp4', order: 0 },
                ],
              },
              {
                title: 'L’exode rural et la naissance du prolétariat urbain',
                content: 'Conditions de vie ouvrières, travail des enfants et transformation radicale des paysages urbains.',
                videos: [
                  { title: 'Villes usines et quotidien ouvrier', url: 'https://assets.cours-alygne.test/videos/histoire/exode-rural.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'La Seconde Révolution Industrielle : Électricité & Chimie',
            lessons: [
              {
                title: 'Le pétrole, le moteur à explosion et la fée électricité',
                content: 'Fordisme, taylorisme, production de masse et mutations des échanges internationaux.',
                videos: [
                  { title: 'Électricité et taylorisme', url: 'https://assets.cours-alygne.test/videos/histoire/taylorisme-fordisme.mp4', order: 0 },
                ],
              },
              {
                title: 'Luttes ouvrières, syndicalisme et lois sociales',
                content: 'Grandes grèves du XIXe siècle, conquête de la journée de 8 heures et protection sociale.',
                videos: [
                  { title: 'Histoire des luttes syndicales', url: 'https://assets.cours-alygne.test/videos/histoire/luttes-sociales.mp4', order: 0 },
                ],
              },
            ],
          },
        ],
      },
      {
        teacherId: teachers[2].id,
        title: 'La Guerre Froide : Espionnage, Dissuasion et Crises (1947-1991)',
        description:
          'L’affrontement géopolitique, idéologique et culturel entre les deux superpuissances USA et URSS. De la doctrine Truman à la chute du Mur de Berlin.',
        image: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=1200&auto=format&fit=crop&q=80',
        status: 'ARCHIVED', // SCÉNARIO ARCHIVÉ
        modules: [
          {
            title: 'La Rupture et la Constitution des Blocs (1947-1953)',
            lessons: [
              {
                title: 'Plan Marshall, Doctrine Jdanov et Rideau de Fer',
                content: 'La division de l’Europe et les premiers traités militaires (OTAN vs Pacte de Varsovie).',
                videos: [
                  { title: 'La naissance des deux blocs', url: 'https://assets.cours-alygne.test/videos/histoire/doctrine-truman-jdanov.mp4', order: 0 },
                ],
              },
              {
                title: 'Le Blocus de Berlin et la Guerre de Corée',
                content: 'Le pont aérien allié au-dessus de Berlin et l’internationalisation du conflit en Asie.',
                videos: [
                  { title: 'Le blocus de Berlin de 1948', url: 'https://assets.cours-alygne.test/videos/histoire/blocus-berlin.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Paroxysme et Crises Nucléaires',
            lessons: [
              {
                title: 'La Crise des Missiles de Cuba (Octobre 1962)',
                content: 'Les 13 jours au bord de l’holocauste nucléaire entre Kennedy et Khrouchtchev.',
                videos: [
                  { title: 'Les 13 jours de Cuba', url: 'https://assets.cours-alygne.test/videos/histoire/crise-cuba-1962.mp4', order: 0 },
                  { title: 'Le rôle de l’espionnage soviétique', url: 'https://assets.cours-alygne.test/videos/histoire/espionnage-cuba.mp4', order: 1 },
                ],
              },
              {
                title: 'Course à l’espace et propagande idéologique',
                content: 'De Spoutnik et Youri Gagarine jusqu’au premier pas d’Apollo 11 sur la Lune.',
                videos: [
                  { title: 'La conquête spatiale comme vitrine politique', url: 'https://assets.cours-alygne.test/videos/histoire/course-espace.mp4', order: 0 },
                ],
              },
            ],
          },
        ],
      },

      // -----------------------------------------------------------------------
      // DÉVELOPPEMENT PERSONNEL (3 Cours)
      // -----------------------------------------------------------------------
      {
        teacherId: teachers[3].id,
        title: 'Productivité Extrême, Deep Work & Gestion du Temps',
        description:
          'Reprenez le contrôle de votre attention à l’ère des distractions constantes. Techniques de Time Blocking, méthode Getting Things Done (GTD) et rituels d’hyperfocus.',
        image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'Diagnostic de son Attention et Psychologie de la Distraction',
            lessons: [
              {
                title: 'La boucle de la dopamine et l’économie de l’attention',
                content: 'Comprendre pourquoi le cerveau cède aux notifications et comment reprogrammer ses circuits de récompense.',
                videos: [
                  { title: 'Neurosciences de l’attention', url: 'https://assets.cours-alygne.test/videos/devperso/neurosciences-attention.mp4', order: 0 },
                ],
              },
              {
                title: 'Audit chronométrique : où partent réellement vos 168 heures hebdomadaires ?',
                content: 'Méthode pratique d’enregistrement de l’activité pendant 7 jours pour identifier les fuites d’énergie.',
                videos: [
                  { title: 'Comment faire son audit hebdomadaire', url: 'https://assets.cours-alygne.test/videos/devperso/time-tracking-audit.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Systèmes Opérationnels de Haute Productivité',
            lessons: [
              {
                title: 'Le Time-Blocking & la règle des 90 minutes',
                content: 'Planifier son agenda par blocs incompressibles selon ses cycles ultradiens naturels.',
                videos: [
                  { title: 'Construire son calendrier idéal', url: 'https://assets.cours-alygne.test/videos/devperso/time-blocking-guide.mp4', order: 0 },
                ],
              },
              {
                title: 'La méthode Getting Things Done (GTD) simplifiée',
                content: 'Capturer, clarifier, organiser, réviser et agir sans surcharger sa mémoire de travail.',
                videos: [
                  { title: 'Mise en place de GTD pas à pas', url: 'https://assets.cours-alygne.test/videos/devperso/gtd-workflow.mp4', order: 0 },
                  { title: 'Choisir ses outils : Notion, Todoist ou papier', url: 'https://assets.cours-alygne.test/videos/devperso/productivity-tools.mp4', order: 1 },
                ],
              },
              {
                title: 'L’art du Non stratégique : éliminer pour réussir',
                content: 'Comment refuser poliment les sollicitations chronophages sans culpabiliser ni nuire à ses relations.',
                videos: [],
              },
            ],
          },
        ],
      },
      {
        teacherId: teachers[3].id,
        title: 'L’Art de l’Éloquence : Convaincre et Captiver en Public',
        description:
          'Développez une présence magnétique à l’oral. Maîtrisez le langage non-verbal, le placement de la voix, l’art du storytelling et la gestion du trac avant une intervention cruciale.',
        image: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'L’Instrument Corporel et Vocal',
            lessons: [
              {
                title: 'Respiration diaphragmatique et domptage du trac',
                content: 'Exercices physiologiques de respiration ventrale pour calmer l’adrénaline en moins de 2 minutes.',
                videos: [
                  { title: 'Exercices de respiration guidée', url: 'https://assets.cours-alygne.test/videos/devperso/respiration-trac.mp4', order: 0 },
                  { title: 'Posture d’ancrage et centrage', url: 'https://assets.cours-alygne.test/videos/devperso/posture-orateur.mp4', order: 1 },
                ],
              },
              {
                title: 'La voix : volume, débit, timbre et puissance du silence',
                content: 'L’utilisation stratégique des pauses pour capter l’attention et souligner les idées fortes.',
                videos: [
                  { title: 'Moduler sa voix et utiliser le silence', url: 'https://assets.cours-alygne.test/videos/devperso/voix-et-silence.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'La Rhétorique et la Structure du Discours',
            lessons: [
              {
                title: 'Ethos, Pathos, Logos : la trinité d’Aristote',
                content: 'Construire la crédibilité personnelle, mobiliser les émotions justes et fournir des arguments inattaquables.',
                videos: [
                  { title: 'La rhétorique aristotélicienne en pratique', url: 'https://assets.cours-alygne.test/videos/devperso/ethos-pathos-logos.mp4', order: 0 },
                ],
              },
              {
                title: 'Techniques de Storytelling pour discours mémorables',
                content: 'Le schéma narratif du voyage du héros appliqué aux présentations professionnelles et pitchs.',
                videos: [
                  { title: 'Raconter une histoire captivante', url: 'https://assets.cours-alygne.test/videos/devperso/storytelling-mastery.mp4', order: 0 },
                ],
              },
            ],
          },
        ],
      },
      {
        teacherId: teachers[3].id,
        title: 'Gestion du Stress, Résilience et Clarté Mentale',
        description:
          'Protocoles scientifiquement validés pour préserver son équilibre nerveux. Pleine conscience, optimisation du sommeil, hygiène émotionnelle et prévention du burnout.',
        image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=1200&auto=format&fit=crop&q=80',
        status: 'PUBLISHED',
        modules: [
          {
            title: 'Biologie du Stress et Détection Précoce',
            lessons: [
              {
                title: 'Comprendre l’axe hypothalamo-hypophyso-surrénalien',
                content: 'Différence entre le stress aigu adaptatif et le stress chronique toxique qui épuise les réserves.',
                videos: [
                  { title: 'Ce que le cortisol fait à votre cerveau', url: 'https://assets.cours-alygne.test/videos/devperso/biologie-stress.mp4', order: 0 },
                ],
              },
              {
                title: 'Identifier les signaux faibles du surmenage et du burnout',
                content: 'Fatigue décisionnelle, cynisme, troubles du sommeil et questionnaires d’auto-évaluation.',
                videos: [
                  { title: 'Auto-diagnostic du risque de burnout', url: 'https://assets.cours-alygne.test/videos/devperso/signaux-burnout.mp4', order: 0 },
                ],
              },
            ],
          },
          {
            title: 'Protocoles Quotidiens de Récupération Nerveuse',
            lessons: [
              {
                title: 'Méditation de pleine conscience (Mindfulness) & scan corporel',
                content: 'Pratique quotidienne de 10 minutes pour calmer l’amygdale et renforcer le cortex préfrontal.',
                videos: [
                  { title: 'Session guidée de scan corporel', url: 'https://assets.cours-alygne.test/videos/devperso/mindfulness-session.mp4', order: 0 },
                ],
              },
              {
                title: 'L’architecture du sommeil réparateur',
                content: 'Lumière naturelle matinale, température corporelle, régulation de la caféine et routines du soir.',
                videos: [
                  { title: 'Optimiser son sommeil profond', url: 'https://assets.cours-alygne.test/videos/devperso/sommeil-reparateur.mp4', order: 0 },
                ],
              },
            ],
          },
        ],
      },
    ]

    // =========================================================================
    // 3. INSERTION DES COURS, MODULES, LEÇONS & VIDÉOS
    // =========================================================================
    const coursesToInsert = []
    const modulesToInsert = []
    const lessonsToInsert = []
    const videosToInsert = []

    // Map pour stocker les IDs créés
    const courseRecords = [] // { id, title, status, lessonIds: [] }

    rawCourses.forEach((c) => {
      const courseId = randomUUID()
      const courseRecord = { id: courseId, title: c.title, status: c.status, lessonIds: [] }
      courseRecords.push(courseRecord)

      coursesToInsert.push({
        id: courseId,
        teacher_id: c.teacherId,
        title: c.title,
        description: c.description,
        image: c.image,
        status: c.status,
        deleted_at: null,
        created_at: now,
        updated_at: now,
      })

      c.modules.forEach((m, mIndex) => {
        const moduleId = randomUUID()
        modulesToInsert.push({
          id: moduleId,
          course_id: courseId,
          title: m.title,
          order: mIndex,
          created_at: now,
          updated_at: now,
        })

        m.lessons.forEach((l, lIndex) => {
          const lessonId = randomUUID()
          courseRecord.lessonIds.push(lessonId)

          lessonsToInsert.push({
            id: lessonId,
            module_id: moduleId,
            title: l.title,
            content: l.content,
            order: lIndex,
            created_at: now,
            updated_at: now,
          })

          l.videos.forEach((v, vIndex) => {
            videosToInsert.push({
              id: randomUUID(),
              lesson_id: lessonId,
              title: v.title ?? null,
              url: v.url,
              order: v.order ?? vIndex,
              created_at: now,
              updated_at: now,
            })
          })
        })
      })
    })

    // Nettoyage préventif des anciens cours ayant le même titre pour éviter les doublons
    const titlesList = rawCourses.map((c) => `'${c.title.replace(/'/g, "''")}'`).join(',')
    const [existingCourses] = await queryInterface.sequelize.query(
      `SELECT id FROM courses WHERE title IN (${titlesList})`,
    )
    if (existingCourses.length > 0) {
      const courseIds = existingCourses.map((c) => `'${c.id}'`).join(',')
      await queryInterface.sequelize.query(`DELETE FROM courses WHERE id IN (${courseIds})`)
    }

    await queryInterface.bulkInsert('courses', coursesToInsert)
    await queryInterface.bulkInsert('modules', modulesToInsert)
    await queryInterface.bulkInsert('lessons', lessonsToInsert)
    if (videosToInsert.length > 0) {
      await queryInterface.bulkInsert('lesson_videos', videosToInsert)
    }

    // =========================================================================
    // 4. INSCRIPTIONS (ENROLLMENTS) & PROGRESSIONS (LESSON_PROGRESS)
    // =========================================================================
    // Scénarios d’élèves variés :
    // - Fatou Sow (learners[0]) :
    //     * Cours 0 (Backend TS) -> Terminé à 100%
    //     * Cours 7 (Productivité) -> En cours (60%)
    //     * Cours 1 (DevOps) -> Démarré (25%)
    // - Alexandre Dubois (learners[1]) :
    //     * Cours 0 (Backend TS) -> En cours (50%)
    //     * Cours 2 (IA Python) -> Démarré (15%)
    // - Mariam Koné (learners[2]) :
    //     * Cours 4 (Empires Africains) -> Terminé à 100%
    //     * Cours 8 (Éloquence) -> En cours (75%)
    //     * Cours 5 (Révolution Industrielle) -> Inscrite mais non commencée (0%)
    // - Ibrahima Ba (learners[3]) :
    //     * Cours 0 (Backend TS) -> Inscrit sans avancement (0%)
    //     * Cours 7 (Productivité) -> Inscrit sans avancement (0%)
    // - Claire Leroy (learners[4]) :
    //     * Cours 4 (Empires Africains) -> En cours (80%)
    //     * Cours 5 (Révolution Industrielle) -> En cours (50%)
    //     * Cours 6 (Guerre Froide - archivé) -> Terminé à 100%
    // - Omar Fall (learners[5]) :
    //     * Cours 0 (Backend TS) -> En cours (90%)
    //     * Cours 1 (DevOps) -> En cours (75%)
    //     * Cours 2 (IA Python) -> En cours (40%)
    // - Sarah Diallo (learners[6]) :
    //     * Cours 7 (Productivité) -> Terminé à 100%
    //     * Cours 8 (Éloquence) -> Terminé à 100%
    //     * Cours 9 (Gestion du Stress) -> En cours (50%)
    // - Julien Moreau (learners[7]) :
    //     * Cours 0 (Backend TS) -> En cours (30%)

    const enrollmentScenarios = [
      { learnerIndex: 0, courseIndex: 0, progressRatio: 1.0 }, // 100%
      { learnerIndex: 0, courseIndex: 7, progressRatio: 0.6 }, // 60%
      { learnerIndex: 0, courseIndex: 1, progressRatio: 0.25 }, // 25%

      { learnerIndex: 1, courseIndex: 0, progressRatio: 0.5 }, // 50%
      { learnerIndex: 1, courseIndex: 2, progressRatio: 0.15 }, // 15%

      { learnerIndex: 2, courseIndex: 4, progressRatio: 1.0 }, // 100%
      { learnerIndex: 2, courseIndex: 8, progressRatio: 0.75 }, // 75%
      { learnerIndex: 2, courseIndex: 5, progressRatio: 0.0 }, // 0%

      { learnerIndex: 3, courseIndex: 0, progressRatio: 0.0 }, // 0%
      { learnerIndex: 3, courseIndex: 7, progressRatio: 0.0 }, // 0%

      { learnerIndex: 4, courseIndex: 4, progressRatio: 0.8 }, // 80%
      { learnerIndex: 4, courseIndex: 5, progressRatio: 0.5 }, // 50%
      { learnerIndex: 4, courseIndex: 6, progressRatio: 1.0 }, // 100%

      { learnerIndex: 5, courseIndex: 0, progressRatio: 0.9 }, // 90%
      { learnerIndex: 5, courseIndex: 1, progressRatio: 0.75 }, // 75%
      { learnerIndex: 5, courseIndex: 2, progressRatio: 0.4 }, // 40%

      { learnerIndex: 6, courseIndex: 7, progressRatio: 1.0 }, // 100%
      { learnerIndex: 6, courseIndex: 8, progressRatio: 1.0 }, // 100%
      { learnerIndex: 6, courseIndex: 9, progressRatio: 0.5 }, // 50%

      { learnerIndex: 7, courseIndex: 0, progressRatio: 0.3 }, // 30%
    ]

    const enrollmentsToInsert = []
    const progressToInsert = []

    enrollmentScenarios.forEach((scenario) => {
      const learner = learners[scenario.learnerIndex]
      const courseRecord = courseRecords[scenario.courseIndex]

      const enrollmentId = randomUUID()
      enrollmentsToInsert.push({
        id: enrollmentId,
        user_id: learner.id,
        course_id: courseRecord.id,
        created_at: now,
        updated_at: now,
      })

      const totalLessons = courseRecord.lessonIds.length
      const completedCount = Math.round(totalLessons * scenario.progressRatio)

      courseRecord.lessonIds.forEach((lessonId, lIdx) => {
        const isCompleted = lIdx < completedCount
        progressToInsert.push({
          id: randomUUID(),
          user_id: learner.id,
          lesson_id: lessonId,
          is_completed: isCompleted,
          completed_at: isCompleted ? new Date(now.getTime() - (totalLessons - lIdx) * 3600000) : null,
          created_at: now,
          updated_at: now,
        })
      })
    })

    if (enrollmentsToInsert.length > 0) {
      await queryInterface.bulkInsert('enrollments', enrollmentsToInsert)
    }
    if (progressToInsert.length > 0) {
      await queryInterface.bulkInsert('lesson_progress', progressToInsert)
    }
  },

  async down(queryInterface) {
    // Nettoyage dans l'ordre inverse des contraintes de clés étrangères
    await queryInterface.bulkDelete('lesson_progress', null, {})
    await queryInterface.bulkDelete('enrollments', null, {})
    await queryInterface.bulkDelete('lesson_videos', null, {})
    await queryInterface.bulkDelete('lessons', null, {})
    await queryInterface.bulkDelete('modules', null, {})
    await queryInterface.bulkDelete('courses', null, {})
    await queryInterface.bulkDelete('users', {
      email: [
        'moussa.diop@cours-alygne.test',
        'sophie.martin@cours-alygne.test',
        'cheikh.ndiaye@cours-alygne.test',
        'aminata.toure@cours-alygne.test',
        'fatou.sow@cours-alygne.test',
        'alexandre.dubois@cours-alygne.test',
        'mariam.kone@cours-alygne.test',
        'ibrahima.ba@cours-alygne.test',
        'claire.leroy@cours-alygne.test',
        'omar.fall@cours-alygne.test',
        'sarah.diallo@cours-alygne.test',
        'julien.moreau@cours-alygne.test',
      ],
    })
  },
}
