# Checkpoint de Integração — Sprint 1 (S1-10)

**Objetivo:** validar o fluxo de login ponta-a-ponta (front + back) em ambiente
de desenvolvimento, registrando o resultado do smoke test e eventuais bugs.

**Status:** ✅ Aprovado — login ponta-a-ponta funcional.

---

## Ambiente do smoke test

| Camada | Como subiu | Endereço |
|--------|-----------|----------|
| Banco (PostgreSQL) | container `pet-back-db-1` (docker) | `localhost:5433` |
| Backend (Django + DRF) | `manage.py runserver` | `http://127.0.0.1:8000` |
| Frontend (React + Vite) | `npm run dev` | `http://127.0.0.1:5173` |

Usuário de teste: `admin@test.com` / perfil `ADMIN`.

---

## Smoke test manual — resultado

Fluxo completo percorrido no navegador contra o backend real:

| # | Passo | Rota | Resultado |
|---|-------|------|-----------|
| 1 | Tela de login renderiza (DS aplicado) | `/login` | ✅ |
| 2 | Login com credenciais válidas | `POST /api/auth/login/` | ✅ 200, tokens salvos no `localStorage` |
| 3 | Carrega dados do usuário logado | `GET /api/auth/me/` | ✅ retorna nome, e-mail, perfil |
| 4 | Redireciona após login | `/dashboard` | ✅ "Front e back conectados com sucesso" |
| 5 | Página de perfil | `/perfil` | ✅ nome, e-mail, usuário, badge de perfil |
| 6 | Gestão de usuários (admin-only) | `GET /api/auth/users/` | ✅ lista paginada, filtros, ações Editar/Desativar |

Evidência: fluxo gravado em GIF (`login → dashboard → perfil → admin/usuarios`)
e capturas de tela anexadas ao PR do checkpoint.

---

## Cobertura automatizada (S1-09)

O fluxo de login passou a ter testes E2E em **Playwright**, rodando no CI a cada
push/PR para `main` e `develop`:

- **Login com sucesso** → redireciona para `/dashboard`.
- **Login com falha** → exibe "Usuário ou senha inválidos." e permanece em `/login`.

Comando local: `npm run test:e2e`. A API é mockada via `page.route`, então a
suíte roda sem depender de backend/DB.

---

## Bugs encontrados e corrigidos

Ambos identificados durante a validação e **já corrigidos** nesta sprint — não há
bugs em aberto ao fechar o checkpoint.

| Bug | Impacto | Correção |
|-----|---------|----------|
| Formulário de login enviava campo `username`, mas o backend usa `email` como `USERNAME_FIELD` (SimpleJWT) | Login sempre falhava com "credenciais inválidas" | `fix(login)` — troca do campo para `email` |
| Interceptor de 401 do axios tentava renovar token até no 401 do próprio login, causando redirect/reload que apagava a mensagem de erro | Erro de credencial não aparecia na tela | `fix(auth)` — endpoints de auth (login/refresh) deixam o 401 fluir para quem chamou |

---

## Definition of Done

- [x] Demo gravada do fluxo completo
- [x] Smoke test manual em ambiente de dev
- [x] Bugs encontrados registrados e corrigidos (nenhum em aberto)
- [x] Cobertura E2E do login rodando no CI (S1-09)
