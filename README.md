# pet-front

[![Frontend CI](https://github.com/PET-S-D/pet-front/actions/workflows/ci.yml/badge.svg)](https://github.com/PET-S-D/pet-front/actions/workflows/ci.yml)

Frontend do projeto PET, desenvolvido com React + Vite.

## Stack

- React 19
- Vite 8
- React Router DOM 7
- ESLint + Prettier
- Storybook 10 (catálogo do Design System)

## Configuração local

```bash
# Instalar dependências
npm install

# Servidor de desenvolvimento
npm run dev

# Lint
npm run lint

# Formatar código (Prettier)
npm run format

# Build de produção
npm run build

# Storybook (catálogo de componentes em http://localhost:6006)
npm run storybook

# Build estático do Storybook
npm run build-storybook
```

## Docker

### Desenvolvimento com hot-reload
```bash
docker compose up app-dev
```
Acesse em `http://localhost:5173`

### Produção
```bash
docker compose up app-prod
```
Acesse em `http://localhost:3000`

Para instruções detalhadas, veja [DOCKER_MANUAL.md](DOCKER_MANUAL.md).

## Design System

O catálogo completo dos componentes vive no **Storybook** (`npm run storybook`).
A documentação textual (tokens, princípios, API de cada componente, checklist
de acessibilidade) está em [`docs/design-system.md`](docs/design-system.md).

## Editor

Abrindo o repositório no **VS Code**, ele sugere as extensões recomendadas
(ESLint, Prettier, EditorConfig). Ao aceitar, o **format on save** com Prettier
e o **fix on save** com ESLint ficam ativos automaticamente — basta salvar.

Detalhes, troubleshooting e setup para outros editores em
[`docs/dev/eslint-prettier.md`](docs/dev/eslint-prettier.md).

## CI

O pipeline roda automaticamente em push e PR para `main` e `develop`:

| Job | Ferramenta |
|-----|-----------|
| Lint | `eslint` |
| Build | `vite build` |

## Licença

Distribuído sob a licença **MIT** — veja [LICENSE](LICENSE).

Para reportar vulnerabilidades, veja [SECURITY.md](SECURITY.md). Esta é uma
plataforma de saúde: nunca inclua dados reais de pacientes ou segredos no
repositório.
