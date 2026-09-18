# Manual Docker - PET Front

## 📋 Índice
1. [Pré-requisitos](#pré-requisitos)
2. [Estrutura Docker](#estrutura-docker)
3. [Comandos Básicos](#comandos-básicos)
4. [Modo Desenvolvimento](#modo-desenvolvimento)
5. [Modo Produção](#modo-produção)
6. [Troubleshooting](#troubleshooting)

---

## Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- **Docker**: https://www.docker.com/products/docker-desktop
- **Docker Compose**: Geralmente vem incluído no Docker Desktop

### Verificar Instalação

```bash
docker --version
docker compose version
```

---

## Estrutura Docker

Este projeto possui uma configuração Docker multi-stage otimizada:

### Dockerfile
- **Stage Builder**: Compila a aplicação React
- **Stage Production**: Serve a aplicação compilada com o `serve`
- **Stage Development**: Roda em modo desenvolvimento com hot-reload

### docker-compose.yml
Define dois serviços:
- `app-dev`: Ambiente de desenvolvimento com volume mapeado
- `app-prod`: Ambiente de produção

### .dockerignore
Otimiza o tamanho do build, excluindo arquivos desnecessários

---

## Comandos Básicos

### Build da Imagem

```bash
# Build completo (todas as stages)
docker build -t pet-front .

# Build apenas do stage development
docker build -t pet-front:dev --target development .

# Build apenas do stage production
docker build -t pet-front:prod --target production .
```

### Verificar Imagens

```bash
docker images
```

---

## Modo Desenvolvimento

### Opção 1: Usando Docker Compose (Recomendado)

```bash
# Iniciar o container de desenvolvimento
docker compose up app-dev

# Ou em background
docker compose up -d app-dev

# Ver logs
docker compose logs -f app-dev

# Parar
docker compose down
```

**Acesso:** http://localhost:5173

**Características:**
- Hot reload habilitado
- Código sincronizado em tempo real (volume mapeado)
- Node modules isolado

### Opção 2: Executar Diretamente

```bash
docker run -it --rm \
  -v .:/app \
  -v /app/node_modules \
  -p 5173:5173 \
  pet-front:dev
```

### Opção 3: Executar com Docker Desktop

1. Abra o Docker Desktop
2. Vá até "Images"
3. Clique em "Run" na imagem `pet-front:dev`
4. Mapeie a porta `5173:5173`
5. Mapeie o volume `/app` para seu diretório local
6. Inicie

---

## Modo Produção

### Opção 1: Build e Run com Docker Compose

```bash
# Construir a imagem de produção
docker compose build app-prod

# Iniciar o container
docker compose up app-prod

# Em background
docker compose up -d app-prod

# Ver logs
docker compose logs -f app-prod

# Parar
docker compose down
```

**Acesso:** http://localhost:3000

### Opção 2: Build Manual

```bash
# Build da imagem
docker build -t pet-front:prod --target production .

# Executar
docker run -d \
  -p 3000:3000 \
  --name pet-front-prod \
  pet-front:prod

# Ver logs
docker logs -f pet-front-prod

# Parar
docker stop pet-front-prod
docker rm pet-front-prod
```

### Opção 3: Push para Registry

```bash
# Taggear a imagem
docker tag pet-front:prod seu-usuario/pet-front:latest

# Push para Docker Hub
docker push seu-usuario/pet-front:latest

# Pull em outro lugar
docker pull seu-usuario/pet-front:latest
```

---

## Operações Úteis

### Entrar no Container

```bash
# Modo desenvolvimento
docker compose exec app-dev sh

# Modo produção
docker compose exec app-prod sh
```

### Executar Comandos no Container

```bash
# Lint
docker compose exec app-dev npm run lint

# Format
docker compose exec app-dev npm run format

# Build
docker compose exec app-dev npm run build
```

### Limpar Recursos

```bash
# Remover containers parados
docker container prune

# Remover imagens não utilizadas
docker image prune

# Remover volumes não utilizados
docker volume prune

# Limpeza completa (cuidado!)
docker system prune -a
```

---

## Troubleshooting

### Problema: "Port already in use"

**Solução:**
```bash
# Encontrar qual processo está usando a porta
# Windows PowerShell
netstat -ano | findstr :5173

# Linux/Mac
lsof -i :5173

# Mapear para outra porta
docker run -p 5174:5173 pet-front:dev
```

### Problema: "Cannot find module"

**Solução:**
```bash
# Remover node_modules do container e reinstalar
docker compose down
docker volume prune
docker compose up app-dev
```

### Problema: Hot reload não está funcionando

**Solução 1 - Verificar volume:**
```bash
docker inspect pet-front-dev | grep -A 10 Mounts
```

**Solução 2 - Forçar rebuild:**
```bash
docker compose down
docker compose build --no-cache app-dev
docker compose up app-dev
```

### Problema: Build está muito lento

**Solução:**
```bash
# Limpar cache
docker build --no-cache -t pet-front:dev --target development .

# Usar buildkit (mais rápido)
docker buildx build -t pet-front:dev --target development .
```

### Problema: Container não inicia

**Ver logs detalhados:**
```bash
docker compose logs app-dev
# ou
docker logs -f nome-do-container
```

---

## Variáveis de Ambiente

Se precisar de variáveis de ambiente, crie um arquivo `.env` na raiz do projeto:

```env
NODE_ENV=development
VITE_API_URL=http://api.local:8080
```

Adicione ao `docker-compose.yml`:
```yaml
services:
  app-dev:
    env_file: .env
```

---

## Dicas Produção

### Segurança

```dockerfile
# Use um usuário não-root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

USER nextjs
```

### Performance

```bash
# Use --cache-mount para NPM
RUN --mount=type=cache,target=/root/.npm npm install
```

### Monitoramento

```bash
# Ver uso de recursos
docker stats pet-front-prod

# Healthcheck
docker inspect --format='{{.State.Health.Status}}' pet-front-prod
```

---

## Referências

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Node.js Docker Guide](https://nodejs.org/en/docs/guides/nodejs-docker-webapp/)
- [Vite Documentation](https://vitejs.dev/)

---

## Suporte

Para dúvidas ou problemas, verifique:
1. Os logs: `docker compose logs`
2. O status: `docker ps -a`
3. Volumes: `docker volume ls`
4. Networks: `docker network ls`
