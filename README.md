# Plateforme DevSecOps — Webmail

Plateforme intégrée de sécurité applicative, monitoring de l'expérience utilisateur et supervision des performances.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CI/CD Pipeline                            │
│  Git Push → SAST (Semgrep + SonarQube) → SCA → Secret Scan      │
│          → Security Gate → Build → Trivy → Deploy → DAST (ZAP)  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Webmail Application                          │
│  Node.js/Express  •  Port 3000  •  OpenTelemetry instrumented   │
│  /metrics (Prometheus)  •  /health  •  Logs → Loki              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Observability Stack                            │
│  Prometheus :9090  •  Grafana :3001  •  Loki :3100              │
│  AlertManager :9093  •  Node Exporter :9100  •  cAdvisor :8080  │
└─────────────────────────────────────────────────────────────────┘
```

## Démarrage rapide

### Prérequis
- Docker Desktop ≥ 24.x
- Docker Compose v2

### Lancer la stack complète

```bash
# Copier et configurer les variables d'environnement
cp webmail/.env.example webmail/.env

# Démarrer tous les services
docker-compose up -d

# Vérifier l'état des services
docker-compose ps
```

### Accès aux interfaces

| Service       | URL                        | Credentials          |
|---------------|----------------------------|----------------------|
| Webmail       | http://localhost:3000      | demo@webmail.local / Demo1234! |
| Grafana       | http://localhost:3001      | admin / admin        |
| Prometheus    | http://localhost:9090      | —                    |
| SonarQube     | http://localhost:9000      | admin / admin        |
| AlertManager  | http://localhost:9093      | —                    |

## Scénarios de validation

### Scénario 1 — SAST bloque une vulnérabilité

```bash
# 1. Copier le fichier de démo vulnérable
cp security/demo-vuln/vulnerable_route.js webmail/src/routes/

# 2. Commit et push
git add .
git commit -m "feat: add search route"
git push

# 3. Observer la pipeline GitHub Actions se déclencher
# 4. Voir Semgrep détecter XSS + Command Injection + Hardcoded secret
# 5. La Security Gate bloque le déploiement
```

### Scénario 2 — DAST avec OWASP ZAP

```bash
# Lancer la stack d'abord
docker-compose up -d webmail

# Exécuter le scan ZAP
docker-compose --profile dast run zap

# Voir le rapport dans security/zap/zap-report.html
```

### Scénario 3 — Load test + Grafana

```bash
# Installer k6 (https://k6.io/docs/getting-started/installation/)
# Lancer le test de charge
k6 run --env BASE_URL=http://localhost:3000 load-testing/k6/script.js

# Observer en temps réel dans Grafana : http://localhost:3001
# Dashboard : DevSecOps > Webmail — Application Overview
```

## Structure du projet

```
projet/
├── webmail/                    # Application Node.js/Express
│   ├── src/
│   │   ├── index.js            # Point d'entrée
│   │   ├── tracing.js          # OpenTelemetry
│   │   ├── routes/             # auth.js, mail.js
│   │   ├── middleware/         # Logging, auth, errors
│   │   ├── utils/              # logger.js, metrics.js
│   │   └── views/              # Templates EJS
│   └── Dockerfile
├── .github/workflows/
│   ├── security-pipeline.yml   # SAST + SCA + Secrets
│   ├── ci-build-deploy.yml     # Build + Tests + Deploy
│   └── dast.yml                # OWASP ZAP
├── security/
│   ├── semgrep/                # Règles Semgrep custom
│   ├── sonarqube/              # Configuration SonarQube
│   ├── gitleaks/               # Configuration GitLeaks
│   ├── zap/                    # Règles ZAP
│   └── demo-vuln/              # Code vulnérable pour démo
├── monitoring/
│   ├── prometheus/             # prometheus.yml + règles d'alerte
│   ├── grafana/                # Datasources + Dashboards
│   ├── loki/                   # Configuration Loki
│   ├── promtail/               # Configuration collecte logs
│   └── alertmanager/           # Règles d'alerting
├── load-testing/k6/            # Scripts k6 (smoke/load/stress)
└── docker-compose.yml          # Orchestration complète
```

## Outils de sécurité

| Phase      | Outil               | Rôle                                      |
|------------|---------------------|-------------------------------------------|
| SAST       | Semgrep             | Analyse règles custom + OWASP Top 10      |
| SAST       | SonarQube           | Qualité code + vulnérabilités             |
| SCA        | OWASP Dep-Check     | CVEs dans les dépendances npm             |
| Secrets    | GitLeaks            | Secrets et credentials dans le code       |
| Container  | Trivy               | Vulnérabilités dans l'image Docker        |
| DAST       | OWASP ZAP           | Scan dynamique de l'application déployée  |

## Métriques exposées

- `webmail_http_requests_total` — Compteur requêtes HTTP par route/status
- `webmail_http_request_duration_seconds` — Histogramme latences
- `webmail_active_sessions` — Sessions actives
- `webmail_emails_sent_total` — Emails envoyés
- `webmail_login_attempts_total` — Tentatives de connexion
