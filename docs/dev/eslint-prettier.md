# ESLint + Prettier — Guia de uso

Este projeto usa **ESLint 9 (flat config)** para análise estática e **Prettier** para formatação. Eles são complementares: o ESLint cuida de _qualidade_ e _bugs em potencial_; o Prettier cuida só de _formatação_.

A regra `eslint-config-prettier` está aplicada para desabilitar quaisquer regras de estilo do ESLint que conflitem com o Prettier — então não há briga entre os dois.

---

## Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm run lint` | Roda o ESLint em todo o projeto. Falha com qualquer erro ou warning (`--max-warnings 0`). |
| `npm run format` | Formata todos os arquivos em `src/` usando o Prettier. |

> O CI roda `npm run lint` e `npm run build` em todo PR para `main` e `develop`. PR com lint falhando **não é mergeado**.

---

## Configuração rápida no VS Code

### 1. Instalar as extensões recomendadas

Ao abrir o repositório no VS Code, ele vai sugerir instalar automaticamente as extensões em `.vscode/extensions.json`:

- **ESLint** (`dbaeumer.vscode-eslint`)
- **Prettier - Code formatter** (`esbenp.prettier-vscode`)
- **EditorConfig** (`editorconfig.editorconfig`)
- **ES7+ React/Redux/React-Native snippets** (opcional)

Se o VS Code não sugerir, abra a paleta (`Ctrl+Shift+P`) → `Extensions: Show Recommended Extensions`.

### 2. Settings do workspace (já configurados)

O arquivo `.vscode/settings.json` já está commitado e ativa automaticamente:

- **Format on Save** com Prettier
- **ESLint --fix on Save** (corrige imports não usados, etc.)
- **EOL = LF** (evita problemas no Windows)
- **Trim trailing whitespace** + final newline

> Importante: como usamos **flat config**, o setting `eslint.useFlatConfig: true` está habilitado. Isso requer a extensão ESLint **versão >= 3.0**.

### 3. Verificar que está funcionando

1. Abra qualquer `.jsx` no projeto
2. Quebre a formatação de propósito (ex: tire um espaço, acrescente `;` no fim de uma linha)
3. Salve (`Ctrl+S`)
4. O Prettier deve corrigir automaticamente

Se não corrigir:

- Abra `View → Output` e selecione **ESLint** ou **Prettier** no dropdown para ver o log
- Confira que `Prettier - Code formatter` está marcado como **default formatter** no canto inferior direito

---

## Outros editores

### WebStorm / IntelliJ

- Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint → **Automatic ESLint configuration**
- Settings → Languages & Frameworks → JavaScript → Prettier → **Run on save** + **Run on reformat**

### Neovim

- Use `nvim-lspconfig` com `eslint` LSP
- Use `null-ls` ou `conform.nvim` com `prettier`

---

## Pre-commit hook (opcional, recomendado)

Quem quiser garantir que nada quebrado entre na branch antes do CI pode instalar o **lint-staged**:

```bash
npm install -D husky lint-staged
npx husky init
echo "npx lint-staged" > .husky/pre-commit
```

E adicionar ao `package.json`:

```json
"lint-staged": {
  "*.{js,jsx}": ["eslint --fix", "prettier --write"],
  "*.{json,css,md}": ["prettier --write"]
}
```

---

## Decisões registradas no projeto

- **Aspas simples** (`singleQuote: true`)
- **Sem ponto-e-vírgula** ao final de linhas (`semi: false`)
- **Largura máxima 100 colunas** (`printWidth: 100`)
- **Trailing comma** em ES5 (`trailingComma: "es5"`)
- **JSX usa aspas duplas** (`jsxSingleQuote: false`)

Para mudar qualquer uma, editar `.prettierrc` e abrir um PR justificando.

---

## Troubleshooting

| Problema | Solução |
|---|---|
| VS Code não formata ao salvar | Confira que o default formatter do arquivo é `esbenp.prettier-vscode`. Comando: `Format Document With...` → `Configure Default Formatter`. |
| ESLint não acha a config | Reinicie o servidor ESLint: `Ctrl+Shift+P` → `ESLint: Restart ESLint Server`. |
| Conflito de quebra de linha (`CRLF` vs `LF`) | O `.editorconfig` força `LF`. No git, configure: `git config core.autocrlf input`. |
| `npm run lint` passa local mas falha no CI | Provavelmente cache local; rode `rm -rf node_modules && npm ci && npm run lint`. |
