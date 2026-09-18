# Matrici@mente — Design System v1

> Fonte de verdade do visual da plataforma. Toda nova tela ou componente
> deve consumir os tokens e os componentes base aqui descritos. Se algo
> não está coberto, abra um PR estendendo o sistema antes de criar
> variações pontuais.

> 🎨 **Catálogo visual interativo:** `npm run storybook` (http://localhost:6006).
> Cada componente tem stories cobrindo variantes, sizes e estados.

---

## 1. Princípios

1. **Acessibilidade primeiro** — contraste WCAG AA, foco visível, navegação por teclado, labels semânticos.
2. **Consistência > criatividade pontual** — preferimos 5 componentes reutilizados a 50 variações únicas.
3. **Tokens, nunca valores soltos** — cores, tamanhos, espaçamentos só vêm de `tokens.css`.
4. **Mobile-friendly** — espaçamentos e fontes pensados para leitura em telas pequenas.
5. **Português pt-BR** — toda copy é em português; valores de domínio (estados de caso) ficam em constantes traduzíveis.

---

## 2. Tokens

Definidos em [`src/styles/tokens.css`](../src/styles/tokens.css) e importados globalmente em `main.jsx`.

### 2.1 Cores

#### Marca

| Token | Valor | Uso |
|---|---|---|
| `--color-navy` | `#0d2c6b` | Cor primária. Texto principal sobre branco, fundos de marca, gradientes. |
| `--color-navy-mid` | `#1a4da0` | Variação intermediária, normalmente em gradientes. |
| `--color-navy-dark` | `#081f4d` | Sombras profundas, hover em superfícies escuras. |
| `--color-cyan` | `#00b0f0` | Cor de destaque/accent. Foco, links, badges informativos. |
| `--color-cyan-dark` | `#008dc0` | Hover/active de elementos cyan. |
| `--color-cyan-light` | `#66d2f7` | Backgrounds suaves de informação. |

#### Neutros (escala cinza)

`--color-gray-50` (quase branco) → `--color-gray-900` (quase preto). Use **50–200** para fundos e bordas, **400–600** para texto secundário, **700–900** para texto principal escuro.

#### Semânticas

| Token | Uso |
|---|---|
| `--color-success` / `--color-success-bg` | Confirmações, encerramentos positivos |
| `--color-warning` / `--color-warning-bg` | Alertas, pendências |
| `--color-danger` / `--color-danger-bg` | Erros, ações destrutivas |
| `--color-info` / `--color-info-bg` | Informações neutras |

#### Estados de Caso (domínio)

Cada estado do fluxo de matriciamento tem sua cor:

| Estado | Cor |
|---|---|
| `ABERTO` | Azul (`#2563eb`) |
| `EM_DISCUSSAO` | Laranja |
| `AGUARDANDO_REUNIAO` | Roxo |
| `AGUARDANDO_COMPLEMENTO` | Amarelo |
| `ENCERRADO` | Verde |
| `RECUSADO` | Vermelho |

Uso recomendado: via `<Badge caseState="ABERTO" />` (já mapeia label e cor).

### 2.2 Tipografia

- **Família:** [Poppins](https://fonts.google.com/specimen/Poppins) (carregada via Google Fonts no `tokens.css`)
- **Pesos disponíveis:** 300, 400, 500, 600, 700
- **Escala:** `xs (12) · sm (14) · md (16, base) · lg (18) · xl (24) · 2xl (32) · 3xl (44)`
- **Line-height:** `tight (1.2)` para títulos, `normal (1.5)` para corpo, `loose (1.75)` para textos longos.

### 2.3 Espaçamentos

Escala de **4px** (`--space-1` = 4px, `--space-2` = 8px, ..., `--space-16` = 64px). Use sempre tokens — **não invente** `padding: 13px`.

### 2.4 Raios e Sombras

| Token | Quando usar |
|---|---|
| `--radius-sm` (4px) | Tags, inputs pequenos |
| `--radius-md` (8px) | Inputs, botões |
| `--radius-lg` (12px) | Cards, modals |
| `--radius-pill` | Badges, chips |
| `--shadow-sm/md/lg/xl` | Elevação crescente |
| `--shadow-focus` | **Sempre** em estados `:focus-visible` |

---

## 3. Componentes base

Todos exportados de `src/components/ui/`. Importação preferencial:

```jsx
import { Button, Input, Card, CardHeader, CardBody, CardFooter, Badge, Modal } from '../components/ui'
```

### 3.1 Button

| Prop | Tipo | Default | Descrição |
|---|---|---|---|
| `variant` | `primary \| secondary \| ghost \| danger` | `primary` | Aparência |
| `size` | `sm \| md \| lg` | `md` | Tamanho |
| `block` | `bool` | `false` | Largura 100% |
| `loading` | `bool` | `false` | Mostra spinner e desabilita |
| `disabled` | `bool` | `false` | Desabilita |
| `type` | `button \| submit \| reset` | `button` | Tipo HTML |

```jsx
<Button variant="primary" size="lg" loading={isSaving}>
  Salvar caso
</Button>

<Button variant="secondary" onClick={onCancel}>Cancelar</Button>
<Button variant="danger" onClick={onDelete}>Excluir</Button>
<Button variant="ghost" size="sm">Ver mais</Button>
```

### 3.2 Input

| Prop | Tipo | Descrição |
|---|---|---|
| `label` | `string` | Label exibida acima |
| `helper` | `string` | Texto auxiliar (cinza, abaixo) |
| `error` | `string` | Mensagem de erro (vermelha, abaixo). Quando definido, força borda vermelha e `aria-invalid` |
| `required` | `bool` | Marca asterisco e atributo `required` |

Aceita todas as props nativas de `<input>` (type, value, onChange, autoComplete, etc.).

```jsx
<Input
  label="Nº de prontuário"
  name="prontuario"
  required
  helper="Número usado para identificar o paciente sem expor dados pessoais"
  error={errors.prontuario}
  value={form.prontuario}
  onChange={handleChange}
/>
```

### 3.3 Card

```jsx
<Card variant="elevated">
  <CardHeader title="Casos abertos" action={<Button size="sm">+ Novo</Button>} />
  <CardBody>
    Conteúdo do card...
  </CardBody>
  <CardFooter>
    <Button variant="ghost">Cancelar</Button>
    <Button>Salvar</Button>
  </CardFooter>
</Card>
```

Variants: `default` · `elevated` (sombra maior) · `outlined` (sem sombra, com borda).

### 3.4 Badge

Use para sinalizar estado, categoria ou contagem.

```jsx
{/* Genéricos */}
<Badge variant="info">12 novos</Badge>
<Badge variant="success" withDot>Online</Badge>

{/* Estado de caso (domínio) */}
<Badge caseState="ABERTO" />
<Badge caseState="EM_DISCUSSAO" />
<Badge caseState="ENCERRADO" />
```

> Ao passar `caseState`, a cor e o label em pt-BR são aplicados automaticamente. Não passe `children` junto.

### 3.5 Modal

Renderizado em portal no `document.body`. Trap de foco básico, fechamento com `Esc` e overlay click (configurável).

```jsx
const [open, setOpen] = useState(false)

<Modal
  open={open}
  onClose={() => setOpen(false)}
  title="Confirmar encerramento"
  size="sm"
  footer={
    <>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
      <Button variant="danger" onClick={handleConfirm}>Encerrar caso</Button>
    </>
  }
>
  Tem certeza? Essa ação não pode ser desfeita.
</Modal>
```

| Prop | Tipo | Default |
|---|---|---|
| `open` | `bool` | — (obrigatório) |
| `onClose` | `func` | — (obrigatório) |
| `title` | `string` | — |
| `size` | `sm \| md \| lg` | `md` |
| `closeOnOverlay` | `bool` | `true` |
| `footer` | `node` | — |

---

## 4. Quando criar um novo componente

| Situação | O que fazer |
|---|---|
| Vou repetir o mesmo padrão em **2+ telas** | Crie um componente em `src/components/ui/` |
| Preciso de uma variante de algo existente (ex: outro tamanho de botão) | Adicione um `variant`/`size` ao componente, **não duplique** |
| É um pedaço de UI muito específico de uma tela | Componente local da página, em `src/pages/<pagina>/` |
| Preciso de uma cor que não existe | Adicione um token em `tokens.css` e justifique no PR |

---

## 5. Acessibilidade — checklist mínimo

- [ ] Todo `<input>` tem `<label>` associada (use o componente `Input`, ele já cuida disso)
- [ ] Botões interativos têm texto visível **ou** `aria-label`
- [ ] Foco visível: nunca remova `outline` sem trocar por `box-shadow` equivalente — todos os componentes usam `--shadow-focus`
- [ ] Modal: foco volta para o elemento de origem ao fechar (TODO em v2)
- [ ] Contraste de texto sobre fundo: validado WCAG AA com [contrast-ratio.com](https://contrast-ratio.com)
- [ ] Imagens decorativas: `alt=""` e `aria-hidden="true"`

---

## 6. Roadmap do DS

| Versão | Inclui |
|---|---|
| **v1 (atual)** | Tokens, Button, Input, Card, Badge, Modal |
| v2 | Select, Textarea, Checkbox, Radio, Switch, Tooltip |
| v3 | Tabs, Toast, Tabela, Pagination, Skeleton |
| v4 | Storybook publicado, dark mode, tema de alto contraste |

---

## 7. Referências

- Paleta inspirada na identidade visual Matrici@mente
- Escala de espaçamento e tokens: convenção comum (Tailwind, Material)
- Acessibilidade: [WCAG 2.1 AA](https://www.w3.org/WAI/WCAG21/quickref/)
