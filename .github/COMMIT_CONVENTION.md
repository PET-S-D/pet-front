# Convenção de Commits

Este projeto segue o padrão [Conventional Commits](https://www.conventionalcommits.org/).

## Formato

```
<tipo>: <descrição curta>
```

## Tipos

| Tipo       | Uso                                        |
|------------|--------------------------------------------|
| `feat`     | Nova funcionalidade                        |
| `fix`      | Correção de bug                            |
| `chore`    | Tarefas de manutenção/configuração         |
| `docs`     | Documentação                               |
| `style`    | Formatação (sem mudança de lógica)         |
| `refactor` | Refatoração de código                      |
| `test`     | Adição ou correção de testes               |
| `ci`       | Mudanças no pipeline de CI/CD              |

## Exemplos

```
feat: adiciona página de listagem de pets
fix: corrige navegação no menu mobile
chore: configura ESLint e Prettier
docs: atualiza README com instruções de setup
style: aplica formatação com Prettier
refactor: extrai componente de card de pet
ci: adiciona job de build no workflow
```

## Estratégia de Branches

```
main        ← produção (protegida, somente via Pull Request)
develop     ← integração contínua
feat/*      ← novas features  (ex: feat/pagina-pets)
fix/*       ← correções       (ex: fix/menu-mobile)
```
