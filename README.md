<div align="center">

# Matrici@mente — Frontend (`pet-front`)

**Apoio especializado a um clique de distância.**
Interface web (SPA + PWA) da plataforma de **matriciamento em saúde mental**.

[![Frontend CI](https://github.com/PET-S-D/pet-front/actions/workflows/ci.yml/badge.svg)](https://github.com/PET-S-D/pet-front/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Demo](https://img.shields.io/badge/demo-online-00b0f0)](https://pet-front-weld.vercel.app)
[![Backend](https://img.shields.io/badge/backend-pet--back-092E20)](https://github.com/PET-S-D/pet-back)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![React Router](https://img.shields.io/badge/React%20Router-7-CA4245?logo=reactrouter&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?logo=pwa&logoColor=white)
![Storybook](https://img.shields.io/badge/Storybook-10-FF4785?logo=storybook&logoColor=white)

**[▶ Ver demo online](https://pet-front-weld.vercel.app)**

</div>

---

## ✨ O que é

Matrici@mente apoia o **matriciamento**: a Atenção Primária (APS) discute casos
com serviços especializados (CAPS, ambulatório, hospital). Este frontend entrega
a experiência de uso — casos, chat, agenda, unidades e relatórios — pensada
**mobile-first**, já que é usada no celular pelas equipes.

## 🧩 Destaques

- **Dashboard** com reuniões do dia/semana e pendências priorizadas
- **Detalhe do caso**: discussão, linha do tempo, chat em tempo real, anexos,
  resumo automático e reuniões
- **Encerramento com devolutiva à APS** (conduta, plano, sinais de alerta) e
  **desfecho** do caso
- **Agenda**: disponibilidade semanal + agenda de reuniões
- **Unidades**: diretório agrupado por território, com mapa de cobertura por USF
- **Equipe** (gestor): cadastro/desativação/realocação com aprovação do admin
- **Solicitações** (admin): fila de aprovação das ações do gestor
- **Auditoria por paciente** (gestor/admin): quem acessou os casos de um CPF
- **Relatórios** (gestão): gráficos, heatmap de carga + **resolutividade na APS**
- **2FA (TOTP)** no login e no perfil (gestor/admin)
- **Responsivo/mobile-first** e **PWA** (instalável)

## 🛠️ Stack

React 19 · Vite 8 · React Router 7 · CSS Modules + design tokens · Recharts ·
Leaflet · PWA (vite-plugin-pwa) · Storybook 10 · ESLint + Prettier · Vitest
(unitários) · Playwright (e2e + a11y com axe-core) · Sentry (observabilidade)

## 🚀 Configuração local

```bash
npm install
npm run dev        # http://localhost:5173
```

Aponte a API pelo `.env` (veja [`.env.production.example`](.env.production.example)):

```bash
VITE_API_URL=http://localhost:8000/api
```

Outros scripts:

```bash
npm run lint              # ESLint
npm run test:unit         # testes unitários (Vitest)
npm run build             # build de produção (dist/)
npm run storybook         # catálogo de componentes (http://localhost:6006)
npx playwright test       # testes e2e + acessibilidade
```

Observabilidade opcional: defina `VITE_SENTRY_DSN` para ativar o Sentry.

Com **Docker** (hot-reload): `docker compose up app-dev` →
`http://localhost:5173`. Detalhes em [DOCKER_MANUAL.md](DOCKER_MANUAL.md).

## 🎨 Design System

O catálogo dos componentes vive no **Storybook** (`npm run storybook`). Tokens,
princípios e checklist de acessibilidade em
[`docs/design-system.md`](docs/design-system.md).

## ☁️ Deploy

Hospedado na **Vercel** (SPA via [`vercel.json`](vercel.json)); defina
`VITE_API_URL` apontando para o backend. Passo a passo completo no
[DEPLOY.md do backend](https://github.com/PET-S-D/pet-back/blob/main/DEPLOY.md).

### CI

Roda em push e PR para `main` e `develop`:

| Job | Ferramenta |
|-----|-----------|
| Lint | `eslint` |
| Testes unitários | `vitest run` |
| Build | `vite build` |
| Storybook | `build-storybook` |
| E2E | `playwright test` |

## 📦 Repositórios

| Parte | Repositório |
|-------|-------------|
| Frontend (este) | [`PET-S-D/pet-front`](https://github.com/PET-S-D/pet-front) |
| Backend | [`PET-S-D/pet-back`](https://github.com/PET-S-D/pet-back) |

## 📄 Licença

Distribuído sob a licença **MIT** — veja [LICENSE](LICENSE).

Reporte vulnerabilidades conforme [SECURITY.md](SECURITY.md). Esta é uma
plataforma de saúde: **nunca** inclua dados reais de pacientes ou segredos no
repositório.
