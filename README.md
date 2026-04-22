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

# Build de produção
npm run build
```

## CI

O pipeline roda automaticamente em push e PR para `main` e `develop`:

| Job | Ferramenta |
|-----|-----------|
| Lint | `eslint` |
| Build | `vite build` |
