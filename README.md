# 🥬 VerdeSys

Sistema de gestão para distribuidora de hortifruti — pedidos via WhatsApp, separação, carregamento do caminhão, estoque, contas a pagar/receber e fechamento diário.

## 🚀 Como subir no Vercel

### Opção 1 — Deploy rápido pelo GitHub
1. Suba esta pasta em um repositório no GitHub (público ou privado).
2. Acesse [vercel.com](https://vercel.com) e faça login com GitHub.
3. Clique em **Add New → Project**, selecione o repositório.
4. Mantenha as configurações padrão (framework: **Other** ou **Static**). Clique em **Deploy**.
5. Em cerca de 30 segundos o site estará no ar em `https://verdesys-xxxx.vercel.app`.

### Opção 2 — Deploy via CLI (mais rápido)
```bash
npm i -g vercel
cd rodrigo
vercel
```
Siga as perguntas e aperte Enter — o Vercel detecta que é um site estático e faz o deploy.

## 💾 Sobre os dados
- Os dados ficam salvos no **navegador do cliente** (localStorage).
- Persistem por semanas/meses, até o cliente limpar o cache.
- O cliente pode baixar um **backup JSON** pelo menu Configurações e restaurar depois.
- Ideal para demo / período de testes.

Se quiser persistência em nuvem de verdade (compartilhar dados entre celular e computador do cliente), o próximo passo é plugar um Vercel KV ou Supabase — posso fazer depois de validar o demo.

## 🧭 Navegação

- **Painel** — KPIs do dia, gráfico de 14 dias, alertas de estoque/vencimento
- **Pedidos** — fluxo WhatsApp → Separar → Entregar → Pagar
- **Compras** — lançamento diário do carregamento do caminhão
- **Carregamento** — estoque atual do caminhão com valor
- **Produtos/Clientes/Fornecedores** — cadastros completos
- **A Receber / A Pagar** — controle financeiro
- **Fechamento** — caixa diário imprimível
- **Relatórios** — top clientes/produtos, evolução

## ⌨️ Atalhos
- `Esc` fecha modais
- Busca global no topo encontra cliente, produto ou pedido
- Botão `+ Novo` no topo abre o formulário da tela atual

## 🛠 Arquivos
- `index.html` — estrutura
- `style.css` — estilo profissional com tema claro/escuro
- `app.js` — toda a lógica (localStorage, charts, impressão de nota)
- `vercel.json` — configuração de deploy
