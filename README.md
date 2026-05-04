# pet-front

[![Frontend CI](https://github.com/PET-S-D/pet-front/actions/workflows/ci.yml/badge.svg)](https://github.com/PET-S-D/pet-front/actions/workflows/ci.yml)

Frontend do projeto PET, desenvolvido com React + Vite.

## Stack

- React 19
- Vite 8
- React Router DOM 7
- ESLint + Prettier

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
```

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
