# LifeMap

Mapa de vida interativo — DFD pessoal para visualizar objetivos, dependências e progresso.

## Stack

- React + Vite + TypeScript
- Tailwind CSS
- Dados em `src/data/nodes.json` (versionado no repo)
- Deploy na Vercel

## Rodar localmente

```bash
npm install
npm run dev
```

## Deploy na Vercel

1. Suba o repositório para o GitHub
2. Acesse [vercel.com](https://vercel.com) → **Add New Project**
3. Conecte o repositório
4. Framework preset: **Vite**
5. Build command: `npm run build`
6. Output directory: `dist`
7. Clique em **Deploy**

## Editar o mapa inicial

O arquivo `src/data/nodes.json` contém todos os nós e conexões padrão.  
Edite direto no JSON ou pela interface — as alterações ficam salvas no `localStorage` do navegador.

Para resetar para o padrão: `localStorage.removeItem('lifemap-data')` no console.

## Estrutura de nós

| Tipo | Visual | Uso |
|------|--------|-----|
| `self` | Círculo roxo grande | Você — centro do mapa |
| `area` | Círculo médio roxo | Áreas de vida (China, Trabalho...) |
| `goal` | Círculo teal | Objetivos dentro de uma área |
| `task` | Círculo cinza pequeno | Tarefas concretas |
| `decision` | Círculo âmbar | Gateway de decisão (BPMN-like) |
| `possibility` | Círculo pontilhado | Caminhos alternativos/possíveis |

## Conexões

- **Sólida** → dependência direta
- **Tracejada** → possibilidade ou relação indireta
- **Pontilhada** → influência fraca / opcional
