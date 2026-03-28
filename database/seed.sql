-- ============================================
-- Sample Data for AI Hiring Platform
-- ============================================

-- ── Sample Candidates ──────────────────────────────────────────────────────
INSERT INTO candidates (id, name, email, phone, role_applied, resume_text, github_data, status, overall_score, tags, applied_at) VALUES

-- Candidate 1: Strong Full-Stack Engineer
(
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Sarah Chen',
    'sarah.chen@email.com',
    '+1-555-0101',
    'Senior Software Engineer',
    'Senior Software Engineer with 7 years of experience building scalable distributed systems.

Experience:
- Staff Engineer at DataFlow Inc (2021-present): Led architecture of real-time data pipeline processing 2M events/sec. Optimized query latency from 800ms to 45ms through intelligent caching and sharding. Managed team of 6 engineers.
- Senior Engineer at CloudBase (2018-2021): Built microservices platform on Kubernetes. Implemented fault-tolerant consensus protocol for configuration management. Reduced infrastructure costs by 40%.
- Software Engineer at StartupXYZ (2016-2018): Full-stack development with React, Node.js, PostgreSQL. Implemented CI/CD pipeline with GitHub Actions.

Skills: Python, TypeScript, Go, React, Next.js, PostgreSQL, Redis, Kubernetes, Docker, AWS, Terraform, Kafka, gRPC, system design, distributed systems, machine learning

Education: MS Computer Science, Stanford University',
    '{"profile_url": "github.com/sarahchen", "repos": [
        {"name": "distributed-cache", "stars": 342, "commits": 890, "lines_of_code": 15000, "contributors": 5, "recent_activity": true},
        {"name": "stream-processor", "stars": 128, "commits": 450, "lines_of_code": 8000, "contributors": 3, "recent_activity": true},
        {"name": "k8s-operator", "stars": 89, "commits": 230, "lines_of_code": 5500, "contributors": 2, "recent_activity": true},
        {"name": "react-dashboard", "stars": 45, "commits": 180, "lines_of_code": 3200, "contributors": 1, "recent_activity": false}
    ]}',
    'screening',
    0.82,
    ARRAY['senior', 'full-stack', 'distributed-systems'],
    NOW() - INTERVAL '3 days'
),

-- Candidate 2: Mid-Level Frontend Specialist
(
    'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    'Marcus Johnson',
    'marcus.j@email.com',
    '+1-555-0102',
    'Frontend Engineer',
    'Frontend Engineer passionate about building delightful user experiences.

Experience:
- Frontend Engineer at DesignCo (2022-present): Built component library used across 12 products. Implemented complex animation systems with Framer Motion. Led accessibility audit improving WCAG compliance to AA.
- Junior Developer at WebAgency (2020-2022): Client websites with React and Vue. Performance optimization reducing bundle size by 60%.

Skills: JavaScript, TypeScript, React, Next.js, Vue, CSS, Tailwind, Framer Motion, HTML, Figma, Storybook, testing with Jest and Cypress

Education: BS Computer Science, UC Berkeley',
    '{"profile_url": "github.com/marcusj", "repos": [
        {"name": "ui-component-lib", "stars": 67, "commits": 340, "lines_of_code": 6000, "contributors": 4, "recent_activity": true},
        {"name": "animation-toolkit", "stars": 23, "commits": 120, "lines_of_code": 2500, "contributors": 1, "recent_activity": true},
        {"name": "portfolio-site", "stars": 5, "commits": 45, "lines_of_code": 800, "contributors": 1, "recent_activity": false}
    ]}',
    'pending',
    0.58,
    ARRAY['mid-level', 'frontend', 'design-system'],
    NOW() - INTERVAL '1 day'
),

-- Candidate 3: ML/Data Engineer
(
    'c3d4e5f6-a7b8-9012-cdef-123456789012',
    'Priya Patel',
    'priya.p@email.com',
    '+1-555-0103',
    'Machine Learning Engineer',
    'Machine Learning Engineer specializing in NLP and production ML systems.

Experience:
- ML Engineer at AILabs (2020-present): Designed and deployed transformer-based NLP pipeline serving 50k requests/day. Built MLOps infrastructure with automated retraining and A/B testing. Reduced model inference latency by 70% through quantization and distillation.
- Data Scientist at AnalyticsCorp (2018-2020): Developed customer churn prediction model improving retention by 25%. Built data pipeline processing 10TB daily with Apache Spark.

Skills: Python, PyTorch, TensorFlow, scikit-learn, NLP, deep learning, computer vision, MLOps, Docker, Kubernetes, AWS, SQL, PostgreSQL, Redis, Kafka, data engineering

Education: PhD Machine Learning, MIT',
    '{"profile_url": "github.com/priyapatel", "repos": [
        {"name": "transformer-serving", "stars": 456, "commits": 670, "lines_of_code": 12000, "contributors": 8, "recent_activity": true},
        {"name": "mlops-toolkit", "stars": 189, "commits": 340, "lines_of_code": 7500, "contributors": 4, "recent_activity": true},
        {"name": "nlp-benchmarks", "stars": 78, "commits": 150, "lines_of_code": 4000, "contributors": 2, "recent_activity": true}
    ]}',
    'screening',
    0.79,
    ARRAY['senior', 'ml-engineer', 'nlp'],
    NOW() - INTERVAL '5 days'
),

-- Candidate 4: Junior Developer (high potential)
(
    'd4e5f6a7-b8c9-0123-defa-234567890123',
    'Alex Rivera',
    'alex.r@email.com',
    '+1-555-0104',
    'Software Engineer',
    'Recent bootcamp graduate with strong self-taught fundamentals and passion for backend engineering.

Experience:
- Freelance Developer (2023-present): Built REST APIs for 3 small businesses using Flask and PostgreSQL. Implemented authentication systems with JWT.
- Intern at TechStartup (2023): Worked on Python microservices. Fixed 30+ bugs and shipped 2 features independently.

Projects:
- Built a URL shortener handling 10k requests/day
- Open source contributor to FastAPI documentation
- Personal blog built with Next.js

Skills: Python, JavaScript, Flask, FastAPI, React, PostgreSQL, Docker, Git, REST, HTML, CSS, SQL

Education: Full-stack bootcamp, App Academy',
    '{"profile_url": "github.com/alexrivera", "repos": [
        {"name": "url-shortener", "stars": 12, "commits": 89, "lines_of_code": 1500, "contributors": 1, "recent_activity": true},
        {"name": "blog-nextjs", "stars": 3, "commits": 56, "lines_of_code": 2000, "contributors": 1, "recent_activity": true}
    ]}',
    'pending',
    0.41,
    ARRAY['junior', 'backend', 'self-taught'],
    NOW() - INTERVAL '2 days'
),

-- Candidate 5: DevOps / Platform Engineer
(
    'e5f6a7b8-c9d0-1234-efab-345678901234',
    'James Okafor',
    'james.o@email.com',
    '+1-555-0105',
    'Platform Engineer',
    'Platform Engineer with deep expertise in cloud infrastructure and developer experience.

Experience:
- Principal Platform Engineer at ScaleUp (2019-present): Architected multi-region Kubernetes platform serving 200+ microservices. Built internal developer platform reducing deployment time from 2 hours to 8 minutes. Implemented zero-downtime migration strategy for database clusters. Led incident response reducing MTTR from 4 hours to 20 minutes.
- Senior SRE at BigCorp (2016-2019): Managed infrastructure serving 100M+ daily users. Automated infrastructure provisioning with Terraform reducing setup time by 90%.
- Systems Administrator (2014-2016): Linux administration, networking, monitoring.

Skills: Kubernetes, Docker, Terraform, AWS, GCP, Python, Go, Bash, Jenkins, GitHub Actions, CI/CD, Ansible, Prometheus, Grafana, distributed systems, system design, Redis, Kafka, PostgreSQL, nginx

Education: BS Information Technology, Georgia Tech',
    '{"profile_url": "github.com/jamesokafor", "repos": [
        {"name": "k8s-platform-toolkit", "stars": 567, "commits": 1200, "lines_of_code": 20000, "contributors": 12, "recent_activity": true},
        {"name": "terraform-modules", "stars": 234, "commits": 560, "lines_of_code": 8000, "contributors": 6, "recent_activity": true},
        {"name": "incident-commander", "stars": 145, "commits": 320, "lines_of_code": 5000, "contributors": 3, "recent_activity": true},
        {"name": "dev-portal", "stars": 89, "commits": 210, "lines_of_code": 6500, "contributors": 4, "recent_activity": true},
        {"name": "monitoring-stack", "stars": 56, "commits": 180, "lines_of_code": 3000, "contributors": 2, "recent_activity": false}
    ]}',
    'interviewed',
    0.88,
    ARRAY['senior', 'platform', 'devops', 'kubernetes'],
    NOW() - INTERVAL '7 days'
);

-- ── Sample Timeline Events ────────────────────────────────────────────────
INSERT INTO timeline_events (candidate_id, event_type, title, description, metadata) VALUES
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'applied', 'Application Received', 'Sarah Chen applied for Senior Software Engineer position', '{"source": "careers_page"}'),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'screened', 'AI Screening Complete', 'Talent engine analysis completed. Overall score: 0.82', '{"score": 0.82}'),
('b2c3d4e5-f6a7-8901-bcde-f12345678901', 'applied', 'Application Received', 'Marcus Johnson applied for Frontend Engineer position', '{"source": "linkedin"}'),
('c3d4e5f6-a7b8-9012-cdef-123456789012', 'applied', 'Application Received', 'Priya Patel applied for Machine Learning Engineer position', '{"source": "referral"}'),
('c3d4e5f6-a7b8-9012-cdef-123456789012', 'screened', 'AI Screening Complete', 'Talent engine analysis completed. Overall score: 0.79', '{"score": 0.79}'),
('d4e5f6a7-b8c9-0123-defa-234567890123', 'applied', 'Application Received', 'Alex Rivera applied for Software Engineer position', '{"source": "careers_page"}'),
('e5f6a7b8-c9d0-1234-efab-345678901234', 'applied', 'Application Received', 'James Okafor applied for Platform Engineer position', '{"source": "referral"}'),
('e5f6a7b8-c9d0-1234-efab-345678901234', 'screened', 'AI Screening Complete', 'Talent engine analysis completed. Overall score: 0.88', '{"score": 0.88}'),
('e5f6a7b8-c9d0-1234-efab-345678901234', 'interview_completed', 'Interview Completed', 'Adaptive interview session completed. Max difficulty: 3', '{"max_difficulty": 3, "questions_answered": 5}');
