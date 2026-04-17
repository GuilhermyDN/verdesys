// ===== VerdeSys — sistema de gestão para distribuidora de hortifruti =====
const DB_KEY = 'verdesys_v1';
const THEME_KEY = 'verdesys_theme';

const defaultDB = {
  config: {
    empresa: 'Minha Distribuidora',
    cnpj: '',
    telefone: '',
    email: '',
    endereco: '',
    usuario: 'Usuário',
    prazoPagamento: 7,
  },
  categorias: ['Frutas', 'Legumes', 'Verduras', 'Temperos', 'Outros'],
  produtos: [
    { id: 1, nome: 'Tomate', categoria: 'Legumes', unidade: 'kg', precoCompra: 3.50, precoVenda: 6.00, estoque: 0, estoqueMin: 10 },
    { id: 2, nome: 'Batata', categoria: 'Legumes', unidade: 'kg', precoCompra: 2.80, precoVenda: 5.00, estoque: 0, estoqueMin: 15 },
    { id: 3, nome: 'Cebola', categoria: 'Legumes', unidade: 'kg', precoCompra: 3.00, precoVenda: 5.50, estoque: 0, estoqueMin: 10 },
    { id: 4, nome: 'Alface', categoria: 'Verduras', unidade: 'un', precoCompra: 1.50, precoVenda: 3.00, estoque: 0, estoqueMin: 20 },
    { id: 5, nome: 'Banana Prata', categoria: 'Frutas', unidade: 'kg', precoCompra: 2.20, precoVenda: 4.50, estoque: 0, estoqueMin: 15 },
    { id: 6, nome: 'Maçã Gala', categoria: 'Frutas', unidade: 'kg', precoCompra: 4.80, precoVenda: 8.50, estoque: 0, estoqueMin: 10 },
    { id: 7, nome: 'Cenoura', categoria: 'Legumes', unidade: 'kg', precoCompra: 2.50, precoVenda: 4.80, estoque: 0, estoqueMin: 10 },
    { id: 8, nome: 'Couve', categoria: 'Verduras', unidade: 'mç', precoCompra: 2.00, precoVenda: 3.50, estoque: 0, estoqueMin: 10 },
  ],
  clientes: [
    { id: 1, nome: 'Mercado Central', documento: '', telefone: '(11) 99999-0000', endereco: 'Rua A, 123 — Centro' },
    { id: 2, nome: 'Hortifruti do Zé', documento: '', telefone: '(11) 98888-1111', endereco: 'Av. B, 456 — Vila Nova' },
    { id: 3, nome: 'Supermercado Boa Vista', documento: '', telefone: '(11) 97777-2222', endereco: 'Rua C, 789' },
  ],
  fornecedores: [
    { id: 1, nome: 'CEASA - Box 12', tipo: 'Atacadista', telefone: '(11) 96666-3333', produtos: 'Frutas em geral' },
    { id: 2, nome: 'Sítio São João', tipo: 'Produtor', telefone: '(11) 95555-4444', produtos: 'Verduras e temperos' },
  ],
  compras: [],
  pedidos: [],
  contasPagar: [],
  proxIdProduto: 9,
  proxIdCliente: 4,
  proxIdForn: 3,
  proxIdCompra: 1,
  proxIdPedido: 1,
  proxIdConta: 1,
};

// ---------- DB ----------
function loadDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) { localStorage.setItem(DB_KEY, JSON.stringify(defaultDB)); return structuredClone(defaultDB); }
  try {
    const data = JSON.parse(raw);
    // migração/defaults
    if (!data.config) data.config = structuredClone(defaultDB.config);
    if (!data.categorias) data.categorias = [...defaultDB.categorias];
    if (!data.fornecedores) data.fornecedores = [];
    if (!data.contasPagar) data.contasPagar = [];
    if (!data.proxIdForn) data.proxIdForn = 1;
    if (!data.proxIdConta) data.proxIdConta = 1;
    data.produtos.forEach(p => { if (p.estoqueMin === undefined) p.estoqueMin = 0; if (!p.categoria) p.categoria = 'Outros'; });
    return data;
  } catch { return structuredClone(defaultDB); }
}
function saveDB() { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
let db = loadDB();

// ---------- UTILS ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const brl = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (v, d = 2) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const today = () => new Date().toISOString().split('T')[0];
const fmtDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('T')[0].split('-');
  return `${d}/${m}/${y}`;
};
const addDays = (iso, days) => {
  const d = new Date(iso); d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};
const diffDays = (iso) => {
  const d = new Date(iso); d.setHours(0,0,0,0);
  const t = new Date(); t.setHours(0,0,0,0);
  return Math.round((d - t) / 86400000);
};
function toast(msg, isError = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast' + (isError ? ' error' : '');
  setTimeout(() => t.classList.add('hidden'), 2500);
  t.classList.remove('hidden');
}
function openModal(title, bodyHTML, size = '') {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHTML;
  $('#modal').classList.remove('hidden');
  if (size === 'large') $('.modal-box').style.maxWidth = '860px'; else $('.modal-box').style.maxWidth = '680px';
}
function closeModal() { $('#modal').classList.add('hidden'); }
function confirmar(msg) { return confirm(msg); }

function csvExport(filename, rows) {
  const bom = '\ufeff';
  const csv = rows.map(r => r.map(c => {
    const s = String(c ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

function emptyRow(cols, icon = '📭', text = 'Nenhum registro encontrado') {
  return `<tr><td colspan="${cols}" class="empty-row"><span class="empty-row-icon">${icon}</span>${text}</td></tr>`;
}

// ---------- THEME ----------
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  $('#themeToggle').textContent = t === 'dark' ? '☀️' : '🌙';
  localStorage.setItem(THEME_KEY, t);
  if (chartVendas) renderChartVendas();
  if (chartRel) renderRelatorios();
}
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(saved);
}
$('#themeToggle').onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(cur === 'light' ? 'dark' : 'light');
};

// ---------- NAVIGATION ----------
$$('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    goToView(btn.dataset.view);
    $('.sidebar').classList.remove('open');
  });
});
$$('[data-view-link]').forEach(btn => {
  btn.addEventListener('click', () => goToView(btn.dataset.viewLink));
});
function goToView(view) {
  $$('.nav-item').forEach(b => b.classList.remove('active'));
  const btn = document.querySelector(`.nav-item[data-view="${view}"]`);
  if (btn) btn.classList.add('active');
  $$('.view').forEach(v => v.classList.add('hidden'));
  $(`#view-${view}`).classList.remove('hidden');
  $('#viewTitle').textContent = btn ? btn.textContent.replace(/\d+$/, '').trim() : view;
  renderView(view);
}
$('#sidebarToggle').onclick = () => $('.sidebar').classList.toggle('open');
function renderView(view) {
  if (view === 'dashboard') renderDashboard();
  if (view === 'produtos') renderProdutos();
  if (view === 'clientes') renderClientes();
  if (view === 'fornecedores') renderFornecedores();
  if (view === 'compras') renderCompras();
  if (view === 'caminhao') renderCaminhao();
  if (view === 'pedidos') renderPedidos();
  if (view === 'receber') renderReceber();
  if (view === 'pagar') renderPagar();
  if (view === 'fechamento') renderFechamento();
  if (view === 'relatorios') renderRelatorios();
  if (view === 'config') renderConfig();
}

// ---------- BADGES ----------
function updateBadges() {
  const aSeparar = db.pedidos.filter(p => p.status === 'separar' || p.status === 'separado').length;
  const abertos = db.pedidos.filter(p => p.status === 'aberto').length;
  $('#badgePedidos').textContent = aSeparar;
  $('#badgeReceber').textContent = abertos;
  $('#badgePedidos').style.display = aSeparar ? 'inline-flex' : 'none';
  $('#badgeReceber').style.display = abertos ? 'inline-flex' : 'none';
}

// ---------- DASHBOARD ----------
let chartVendas = null;
function renderDashboard() {
  const hoje = today();
  const vendasHoje = db.pedidos.filter(p => p.data === hoje && p.status !== 'cancelado');
  const comprasHoje = db.compras.filter(c => c.data === hoje);

  const totalVendas = vendasHoje.reduce((s, p) => s + p.total, 0);
  const totalCompras = comprasHoje.reduce((s, c) => s + c.total, 0);
  const lucro = totalVendas - totalCompras;
  const margem = totalVendas ? ((lucro / totalVendas) * 100).toFixed(0) : 0;

  const abertos = db.pedidos.filter(p => p.status === 'aberto');
  const totalReceber = abertos.reduce((s, p) => s + p.total, 0);

  $('#cardVendas').textContent = brl(totalVendas);
  $('#cardVendasQtd').textContent = `${vendasHoje.length} pedido(s)`;
  $('#cardCompras').textContent = brl(totalCompras);
  $('#cardComprasQtd').textContent = `${comprasHoje.length} item(ns)`;
  $('#cardLucro').textContent = brl(lucro);
  $('#cardMargem').textContent = `margem ${margem}%`;
  $('#cardReceber').textContent = brl(totalReceber);
  $('#cardReceberQtd').textContent = `${abertos.length} pedido(s)`;

  renderChartVendas();

  // últimos pedidos
  const ultimos = [...db.pedidos].reverse().slice(0, 6);
  $('#ultimosPedidos').innerHTML = ultimos.length ? ultimos.map(p => `
    <div class="list-item" onclick="verPedido(${p.id})" style="cursor:pointer">
      <div>
        <strong>#${p.id} — ${p.clienteNome}</strong>
        <small>${fmtDate(p.data)} • ${p.itens.length} itens</small>
      </div>
      <div style="text-align:right">
        <strong>${brl(p.total)}</strong>
        <small><span class="status ${p.status}">${p.status}</span></small>
      </div>
    </div>
  `).join('') : emptyHTML('📝', 'Nenhum pedido ainda');

  // mais vendidos
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 7);
  const map = {};
  db.pedidos.filter(p => p.status !== 'cancelado' && new Date(p.data) >= cutoff)
    .forEach(p => p.itens.forEach(i => {
      if (!map[i.produtoId]) map[i.produtoId] = { nome: i.produtoNome, qtd: 0, total: 0 };
      map[i.produtoId].qtd += i.qtd;
      map[i.produtoId].total += i.subtotal;
    }));
  const top = Object.values(map).sort((a, b) => b.total - a.total).slice(0, 7);
  $('#maisVendidos').innerHTML = top.length ? top.map((p, i) => `
    <div class="list-item">
      <div><strong>${i + 1}. ${p.nome}</strong><small>${num(p.qtd)} unidades</small></div>
      <strong>${brl(p.total)}</strong>
    </div>
  `).join('') : emptyHTML('🏆', 'Sem vendas nos últimos 7 dias');

  // alertas
  const alertas = [];
  const estoqueBaixo = db.produtos.filter(p => p.estoqueMin && p.estoque <= p.estoqueMin && p.estoque > 0);
  estoqueBaixo.forEach(p => alertas.push({ icon: '⚠️', texto: `Estoque baixo: <strong>${p.nome}</strong> (${num(p.estoque)} ${p.unidade})`, acao: 'produtos' }));

  const contasVencidas = db.contasPagar.filter(c => c.status === 'pendente' && diffDays(c.vencimento) < 0);
  contasVencidas.forEach(c => alertas.push({ icon: '🔴', texto: `Conta vencida: <strong>${c.descricao}</strong> — ${brl(c.valor)}`, acao: 'pagar' }));

  const pedidosAtrasados = db.pedidos.filter(p => p.status === 'aberto' && p.vencimento && diffDays(p.vencimento) < 0);
  pedidosAtrasados.forEach(p => alertas.push({ icon: '🟠', texto: `Pagamento atrasado: <strong>${p.clienteNome}</strong> — ${brl(p.total)}`, acao: 'receber' }));

  $('#alertas').innerHTML = alertas.length ? alertas.map(a => `
    <div class="list-item" onclick="goToView('${a.acao}')" style="cursor:pointer">
      <div>${a.icon} ${a.texto}</div>
    </div>
  `).join('') : emptyHTML('✅', 'Tudo em dia — sem alertas');
}
function emptyHTML(icon, text) { return `<div style="padding:24px;text-align:center;color:var(--muted);font-size:13px"><div style="font-size:28px;opacity:0.4;margin-bottom:4px">${icon}</div>${text}</div>`; }

function renderChartVendas() {
  const days = parseInt($('#chartRange').value) || 14;
  const labels = [], data = [], dataCompras = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const iso = d.toISOString().split('T')[0];
    labels.push(d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
    const vendas = db.pedidos.filter(p => p.data === iso && p.status !== 'cancelado').reduce((s, p) => s + p.total, 0);
    const compras = db.compras.filter(c => c.data === iso).reduce((s, c) => s + c.total, 0);
    data.push(vendas);
    dataCompras.push(compras);
  }
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const textColor = isDark ? '#a7b3ac' : '#64748b';

  if (chartVendas) chartVendas.destroy();
  const ctx = $('#chartVendas').getContext('2d');
  chartVendas = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Vendas',
          data,
          borderColor: '#10b981',
          backgroundColor: (c) => {
            const g = c.chart.ctx.createLinearGradient(0, 0, 0, 260);
            g.addColorStop(0, 'rgba(16,185,129,0.25)');
            g.addColorStop(1, 'rgba(16,185,129,0)');
            return g;
          },
          fill: true, tension: 0.35, borderWidth: 2.5,
          pointBackgroundColor: '#10b981', pointRadius: 3, pointHoverRadius: 5,
        },
        {
          label: 'Compras',
          data: dataCompras,
          borderColor: '#2563eb',
          backgroundColor: 'transparent',
          tension: 0.35, borderWidth: 2,
          borderDash: [4, 4],
          pointBackgroundColor: '#2563eb', pointRadius: 2,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor, usePointStyle: true, font: { size: 12 } } },
        tooltip: {
          backgroundColor: isDark ? '#0b1510' : '#fff',
          titleColor: textColor, bodyColor: isDark ? '#ecfdf5' : '#0f172a',
          borderColor: '#e5eae5', borderWidth: 1, padding: 10,
          callbacks: { label: (c) => `${c.dataset.label}: ${brl(c.parsed.y)}` },
        },
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } } },
        y: {
          grid: { color: gridColor },
          ticks: { color: textColor, font: { size: 11 }, callback: (v) => 'R$ ' + v.toLocaleString('pt-BR') },
        },
      },
    },
  });
}
$('#chartRange').onchange = renderChartVendas;

// ---------- PRODUTOS ----------
function renderProdutos() {
  const termo = $('#buscaProduto').value.toLowerCase();
  const cat = $('#filtroCatProduto').value;
  const catOpts = '<option value="">Todas categorias</option>' + db.categorias.map(c => `<option value="${c}">${c}</option>`).join('');
  if ($('#filtroCatProduto').innerHTML !== catOpts) $('#filtroCatProduto').innerHTML = catOpts;

  const lista = db.produtos
    .filter(p => p.nome.toLowerCase().includes(termo))
    .filter(p => !cat || p.categoria === cat);

  $('#tabelaProdutos').innerHTML = lista.length ? lista.map(p => {
    const margem = p.precoCompra ? (((p.precoVenda - p.precoCompra) / p.precoCompra) * 100).toFixed(0) : 0;
    const stBaixo = p.estoqueMin && p.estoque <= p.estoqueMin;
    return `
      <tr>
        <td><strong>${p.nome}</strong></td>
        <td><span class="chip" style="margin:0">${p.categoria || '—'}</span></td>
        <td>${p.unidade}</td>
        <td>${brl(p.precoCompra)}</td>
        <td><strong>${brl(p.precoVenda)}</strong></td>
        <td>${margem}%</td>
        <td>${num(p.estoque)} ${stBaixo ? '<span class="status baixo">baixo</span>' : ''}</td>
        <td>
          <button class="btn-link" onclick="editarProduto(${p.id})">Editar</button>
          <button class="btn-danger" onclick="excluirProduto(${p.id})">Excluir</button>
        </td>
      </tr>`;
  }).join('') : emptyRow(8, '🍎', 'Nenhum produto cadastrado');
}
function formProdutoHTML(p = {}) {
  const catOpts = db.categorias.map(c => `<option ${p.categoria === c ? 'selected' : ''}>${c}</option>`).join('');
  return `
    <div class="form-row">
      <div class="form-group"><label>Nome do produto</label><input id="pNome" value="${p.nome || ''}" autofocus></div>
      <div class="form-group"><label>Categoria</label><select id="pCat">${catOpts}</select></div>
    </div>
    <div class="form-row-3">
      <div class="form-group"><label>Unidade (kg, un, cx...)</label><input id="pUnidade" value="${p.unidade || 'kg'}"></div>
      <div class="form-group"><label>Estoque atual</label><input id="pEstoque" type="number" step="0.01" value="${p.estoque ?? 0}"></div>
      <div class="form-group"><label>Estoque mínimo</label><input id="pEstMin" type="number" step="0.01" value="${p.estoqueMin ?? 0}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Preço de compra (R$)</label><input id="pPC" type="number" step="0.01" value="${p.precoCompra ?? 0}"></div>
      <div class="form-group"><label>Preço de venda (R$)</label><input id="pPV" type="number" step="0.01" value="${p.precoVenda ?? 0}"></div>
    </div>
    <div class="form-actions">
      <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn-primary" onclick="salvarProduto(${p.id || 0})">Salvar</button>
    </div>`;
}
window.salvarProduto = (id) => {
  const dados = {
    nome: $('#pNome').value.trim(),
    categoria: $('#pCat').value,
    unidade: $('#pUnidade').value.trim() || 'un',
    estoque: parseFloat($('#pEstoque').value) || 0,
    estoqueMin: parseFloat($('#pEstMin').value) || 0,
    precoCompra: parseFloat($('#pPC').value) || 0,
    precoVenda: parseFloat($('#pPV').value) || 0,
  };
  if (!dados.nome) return toast('Informe o nome', true);
  if (id) Object.assign(db.produtos.find(x => x.id === id), dados);
  else db.produtos.push({ id: db.proxIdProduto++, ...dados });
  saveDB(); closeModal(); renderProdutos(); toast('Produto salvo!');
};
window.editarProduto = (id) => openModal('Editar produto', formProdutoHTML(db.produtos.find(x => x.id === id)));
window.excluirProduto = (id) => {
  if (!confirmar('Excluir este produto?')) return;
  db.produtos = db.produtos.filter(p => p.id !== id);
  saveDB(); renderProdutos(); toast('Produto excluído');
};
$('#btnNovoProduto').onclick = () => openModal('Novo produto', formProdutoHTML());
$('#buscaProduto').oninput = renderProdutos;
$('#filtroCatProduto').onchange = renderProdutos;
$('#btnExportarProdutos').onclick = () => {
  const rows = [['Nome','Categoria','Unidade','Preço Compra','Preço Venda','Estoque','Estoque Mín.']];
  db.produtos.forEach(p => rows.push([p.nome, p.categoria, p.unidade, p.precoCompra, p.precoVenda, p.estoque, p.estoqueMin]));
  csvExport('produtos.csv', rows); toast('CSV exportado!');
};

// ---------- CLIENTES ----------
function renderClientes() {
  const termo = $('#buscaCliente').value.toLowerCase();
  const lista = db.clientes.filter(c => c.nome.toLowerCase().includes(termo));
  $('#tabelaClientes').innerHTML = lista.length ? lista.map(c => {
    const pedidos = db.pedidos.filter(p => p.clienteId === c.id && p.status !== 'cancelado');
    const total = pedidos.reduce((s, p) => s + p.total, 0);
    const whats = c.telefone ? `<button class="btn-link" onclick="abrirWhats('${c.telefone.replace(/\D/g,'')}','Olá ${c.nome}!')" title="Abrir WhatsApp">📱</button>` : '';
    return `
      <tr>
        <td><strong>${c.nome}</strong></td>
        <td>${c.documento || '—'}</td>
        <td>${c.telefone || '—'} ${whats}</td>
        <td>${c.endereco || '—'}</td>
        <td><strong>${brl(total)}</strong></td>
        <td>${pedidos.length}</td>
        <td>
          <button class="btn-link" onclick="editarCliente(${c.id})">Editar</button>
          <button class="btn-danger" onclick="excluirCliente(${c.id})">Excluir</button>
        </td>
      </tr>`;
  }).join('') : emptyRow(7, '🏪', 'Nenhum cliente cadastrado');
}
function formClienteHTML(c = {}) {
  return `
    <div class="form-row">
      <div class="form-group"><label>Nome / Mercado</label><input id="cNome" value="${c.nome || ''}" autofocus></div>
      <div class="form-group"><label>CPF / CNPJ</label><input id="cDoc" value="${c.documento || ''}"></div>
    </div>
    <div class="form-group"><label>Telefone</label><input id="cTel" value="${c.telefone || ''}"></div>
    <div class="form-group"><label>Endereço completo</label><input id="cEnd" value="${c.endereco || ''}"></div>
    <div class="form-actions">
      <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn-primary" onclick="salvarCliente(${c.id || 0})">Salvar</button>
    </div>`;
}
window.salvarCliente = (id) => {
  const dados = {
    nome: $('#cNome').value.trim(),
    documento: $('#cDoc').value.trim(),
    telefone: $('#cTel').value.trim(),
    endereco: $('#cEnd').value.trim(),
  };
  if (!dados.nome) return toast('Informe o nome', true);
  if (id) Object.assign(db.clientes.find(c => c.id === id), dados);
  else db.clientes.push({ id: db.proxIdCliente++, ...dados });
  saveDB(); closeModal(); renderClientes(); toast('Cliente salvo!');
};
window.editarCliente = (id) => openModal('Editar cliente', formClienteHTML(db.clientes.find(c => c.id === id)));
window.excluirCliente = (id) => {
  if (!confirmar('Excluir cliente?')) return;
  db.clientes = db.clientes.filter(c => c.id !== id);
  saveDB(); renderClientes(); toast('Cliente excluído');
};
$('#btnNovoCliente').onclick = () => openModal('Novo cliente', formClienteHTML());
$('#buscaCliente').oninput = renderClientes;
$('#btnExportarClientes').onclick = () => {
  const rows = [['Nome','Documento','Telefone','Endereço']];
  db.clientes.forEach(c => rows.push([c.nome, c.documento, c.telefone, c.endereco]));
  csvExport('clientes.csv', rows); toast('CSV exportado!');
};

// ---------- FORNECEDORES ----------
function renderFornecedores() {
  const termo = $('#buscaForn').value.toLowerCase();
  const lista = db.fornecedores.filter(f => f.nome.toLowerCase().includes(termo));
  $('#tabelaForn').innerHTML = lista.length ? lista.map(f => {
    const compras = db.compras.filter(c => c.fornecedorId === f.id);
    const total = compras.reduce((s, c) => s + c.total, 0);
    return `
      <tr>
        <td><strong>${f.nome}</strong></td>
        <td>${f.tipo || '—'}</td>
        <td>${f.telefone || '—'}</td>
        <td>${f.produtos || '—'}</td>
        <td><strong>${brl(total)}</strong></td>
        <td>
          <button class="btn-link" onclick="editarForn(${f.id})">Editar</button>
          <button class="btn-danger" onclick="excluirForn(${f.id})">Excluir</button>
        </td>
      </tr>`;
  }).join('') : emptyRow(6, '🌾', 'Nenhum fornecedor cadastrado');
}
function formFornHTML(f = {}) {
  return `
    <div class="form-row">
      <div class="form-group"><label>Nome</label><input id="fNome" value="${f.nome || ''}" autofocus></div>
      <div class="form-group"><label>Tipo (CEASA, Produtor...)</label><input id="fTipo" value="${f.tipo || ''}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Telefone</label><input id="fTel" value="${f.telefone || ''}"></div>
      <div class="form-group"><label>Produtos fornecidos</label><input id="fProd" value="${f.produtos || ''}"></div>
    </div>
    <div class="form-actions">
      <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn-primary" onclick="salvarForn(${f.id || 0})">Salvar</button>
    </div>`;
}
window.salvarForn = (id) => {
  const dados = {
    nome: $('#fNome').value.trim(),
    tipo: $('#fTipo').value.trim(),
    telefone: $('#fTel').value.trim(),
    produtos: $('#fProd').value.trim(),
  };
  if (!dados.nome) return toast('Informe o nome', true);
  if (id) Object.assign(db.fornecedores.find(f => f.id === id), dados);
  else db.fornecedores.push({ id: db.proxIdForn++, ...dados });
  saveDB(); closeModal(); renderFornecedores(); toast('Fornecedor salvo!');
};
window.editarForn = (id) => openModal('Editar fornecedor', formFornHTML(db.fornecedores.find(f => f.id === id)));
window.excluirForn = (id) => {
  if (!confirmar('Excluir fornecedor?')) return;
  db.fornecedores = db.fornecedores.filter(f => f.id !== id);
  saveDB(); renderFornecedores(); toast('Fornecedor excluído');
};
$('#btnNovoForn').onclick = () => openModal('Novo fornecedor', formFornHTML());
$('#buscaForn').oninput = renderFornecedores;

// ---------- COMPRAS ----------
function renderCompras() {
  if (!$('#dataCompra').value) $('#dataCompra').value = today();
  const fornOpts = '<option value="">Todos fornecedores</option>' + db.fornecedores.map(f => `<option value="${f.id}">${f.nome}</option>`).join('');
  if ($('#filtroForn').innerHTML !== fornOpts) $('#filtroForn').innerHTML = fornOpts;

  const data = $('#dataCompra').value;
  const fornId = $('#filtroForn').value;
  const lista = db.compras
    .filter(c => c.data === data)
    .filter(c => !fornId || c.fornecedorId === parseInt(fornId));
  const total = lista.reduce((s, c) => s + c.total, 0);
  $('#totalComprasDia').textContent = `Total: ${brl(total)}`;
  $('#tabelaCompras').innerHTML = lista.length ? lista.map(c => `
    <tr>
      <td>${fmtDate(c.data)}</td>
      <td><strong>${c.produtoNome}</strong></td>
      <td>${num(c.qtd)}</td>
      <td>${brl(c.precoUnit)}</td>
      <td><strong>${brl(c.total)}</strong></td>
      <td>${c.fornecedorNome || '—'}</td>
      <td><span class="status ${c.pagamento === 'avista' ? 'pago' : 'aberto'}">${c.pagamento === 'avista' ? 'À vista' : 'A prazo'}</span></td>
      <td><button class="btn-danger" onclick="excluirCompra(${c.id})">Excluir</button></td>
    </tr>
  `).join('') : emptyRow(8, '🛒', 'Nenhuma compra neste dia');
}
function formCompraHTML() {
  const prodOpts = db.produtos.map(p => `<option value="${p.id}">${p.nome} (${p.unidade})</option>`).join('');
  const fornOpts = '<option value="">—</option>' + db.fornecedores.map(f => `<option value="${f.id}">${f.nome}</option>`).join('');
  return `
    <div class="form-row">
      <div class="form-group"><label>Data</label><input id="coData" type="date" value="${$('#dataCompra').value || today()}"></div>
      <div class="form-group"><label>Fornecedor</label><select id="coForn">${fornOpts}</select></div>
    </div>
    <div class="form-group"><label>Produto</label><select id="coProduto" onchange="preencherPrecoCompra()">${prodOpts}</select></div>
    <div class="form-row-3">
      <div class="form-group"><label>Quantidade</label><input id="coQtd" type="number" step="0.01" value="1"></div>
      <div class="form-group"><label>Preço unit. (R$)</label><input id="coPreco" type="number" step="0.01" value="0"></div>
      <div class="form-group"><label>Pagamento</label>
        <select id="coPag"><option value="avista">À vista</option><option value="aprazo">A prazo</option></select>
      </div>
    </div>
    <div id="coVenc" class="form-group" style="display:none"><label>Vencimento</label><input id="coVencData" type="date"></div>
    <div class="form-actions">
      <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn-primary" onclick="salvarCompra()">Lançar compra</button>
    </div>`;
}
window.preencherPrecoCompra = () => {
  const id = parseInt($('#coProduto').value);
  const p = db.produtos.find(x => x.id === id);
  if (p) $('#coPreco').value = p.precoCompra.toFixed(2);
};
window.salvarCompra = () => {
  const produtoId = parseInt($('#coProduto').value);
  const p = db.produtos.find(x => x.id === produtoId);
  const qtd = parseFloat($('#coQtd').value);
  const precoUnit = parseFloat($('#coPreco').value);
  if (!p || !qtd || qtd <= 0) return toast('Dados inválidos', true);
  const fornId = $('#coForn').value ? parseInt($('#coForn').value) : null;
  const forn = fornId ? db.fornecedores.find(f => f.id === fornId) : null;
  const pag = $('#coPag').value;
  const compra = {
    id: db.proxIdCompra++,
    data: $('#coData').value,
    produtoId, produtoNome: p.nome,
    qtd, precoUnit, total: qtd * precoUnit,
    fornecedorId: fornId, fornecedorNome: forn ? forn.nome : '',
    pagamento: pag,
  };
  db.compras.push(compra);
  p.estoque += qtd;
  p.precoCompra = precoUnit;
  if (pag === 'aprazo') {
    db.contasPagar.push({
      id: db.proxIdConta++,
      descricao: `Compra: ${p.nome} (${num(qtd)} ${p.unidade})`,
      fornecedorId: fornId, fornecedorNome: forn ? forn.nome : '',
      categoria: 'Mercadoria',
      vencimento: $('#coVencData').value || addDays(today(), db.config.prazoPagamento),
      valor: compra.total,
      status: 'pendente',
      origem: 'compra', origemId: compra.id,
    });
  }
  saveDB(); closeModal(); renderCompras(); toast('Compra lançada!');
};
window.excluirCompra = (id) => {
  if (!confirmar('Excluir compra? O estoque será revertido.')) return;
  const c = db.compras.find(x => x.id === id);
  const p = db.produtos.find(x => x.id === c.produtoId);
  if (p) p.estoque = Math.max(0, p.estoque - c.qtd);
  db.compras = db.compras.filter(x => x.id !== id);
  db.contasPagar = db.contasPagar.filter(cp => !(cp.origem === 'compra' && cp.origemId === id));
  saveDB(); renderCompras(); toast('Compra excluída');
};
$('#btnNovaCompra').onclick = () => {
  openModal('Lançar compra', formCompraHTML());
  setTimeout(() => {
    preencherPrecoCompra();
    $('#coPag').addEventListener('change', e => {
      $('#coVenc').style.display = e.target.value === 'aprazo' ? 'block' : 'none';
      if (e.target.value === 'aprazo' && !$('#coVencData').value) $('#coVencData').value = addDays(today(), db.config.prazoPagamento);
    });
  }, 30);
};
$('#dataCompra').onchange = renderCompras;
$('#filtroForn').onchange = renderCompras;
$('#btnExportarCompras').onclick = () => {
  const rows = [['Data','Produto','Qtd','Preço unit.','Total','Fornecedor','Pagamento']];
  db.compras.forEach(c => rows.push([fmtDate(c.data), c.produtoNome, c.qtd, c.precoUnit, c.total, c.fornecedorNome, c.pagamento]));
  csvExport('compras.csv', rows); toast('CSV exportado!');
};

// ---------- CAMINHÃO ----------
function renderCaminhao() {
  const lista = db.produtos.filter(p => p.estoque > 0);
  const valor = lista.reduce((s, p) => s + p.estoque * p.precoCompra, 0);
  $('#valorEstoque').textContent = `Valor: ${brl(valor)}`;
  $('#totalItens').textContent = `${lista.length} produto(s)`;
  $('#tabelaCaminhao').innerHTML = lista.length ? lista.map(p => {
    const baixo = p.estoqueMin && p.estoque <= p.estoqueMin;
    return `
      <tr>
        <td><strong>${p.nome}</strong></td>
        <td>${p.categoria || '—'}</td>
        <td>${p.unidade}</td>
        <td><strong>${num(p.estoque)}</strong></td>
        <td>${brl(p.precoCompra)}</td>
        <td><strong>${brl(p.estoque * p.precoCompra)}</strong></td>
        <td><span class="status ${baixo ? 'baixo' : 'ok'}">${baixo ? 'Baixo' : 'OK'}</span></td>
      </tr>`;
  }).join('') : emptyRow(7, '🚚', 'Caminhão vazio — lance uma compra');
}
$('#btnResetEstoque').onclick = () => {
  if (!confirmar('Zerar o estoque de todos os produtos?')) return;
  db.produtos.forEach(p => p.estoque = 0);
  saveDB(); renderCaminhao(); toast('Estoque zerado');
};

// ---------- PEDIDOS ----------
let pedidoItens = [];
function renderPedidos() {
  const termo = $('#buscaPedido').value.toLowerCase();
  const status = $('#filtroStatus').value;
  const dataFiltro = $('#filtroDataPedido').value;
  const lista = db.pedidos
    .filter(p => p.clienteNome.toLowerCase().includes(termo) || String(p.id).includes(termo))
    .filter(p => !status || p.status === status)
    .filter(p => !dataFiltro || p.data === dataFiltro)
    .reverse();
  $('#tabelaPedidos').innerHTML = lista.length ? lista.map(p => {
    const stLabel = { separar: '🔔 A separar', separado: '📦 Separado', entregue: '🚚 Entregue', aberto: '⏳ A receber', pago: '✅ Pago', cancelado: '❌ Cancelado' };
    const nextBtn = {
      separar: `<button class="btn-primary" style="padding:4px 10px;font-size:11px" onclick="avancarPedido(${p.id},'separado')">Separar ✓</button>`,
      separado: `<button class="btn-primary" style="padding:4px 10px;font-size:11px" onclick="avancarPedido(${p.id},'entregue')">Entregar ✓</button>`,
      entregue: `<button class="btn-primary" style="padding:4px 10px;font-size:11px" onclick="avancarPedido(${p.id},'pago')">Receber ✓</button>`,
      aberto: `<button class="btn-primary" style="padding:4px 10px;font-size:11px" onclick="avancarPedido(${p.id},'pago')">Receber ✓</button>`,
    }[p.status] || '';
    return `
    <tr>
      <td><strong>#${p.id}</strong>${p.origem === 'WhatsApp' ? ' 📱' : ''}</td>
      <td>${fmtDate(p.data)}</td>
      <td><strong>${p.clienteNome}</strong></td>
      <td>${p.itens.length} itens</td>
      <td><strong>${brl(p.total)}</strong></td>
      <td>${p.formaPagamento || '—'}</td>
      <td><span class="status ${p.status}">${stLabel[p.status] || p.status}</span></td>
      <td>
        ${nextBtn}
        <button class="btn-link" onclick="verPedido(${p.id})">Ver</button>
        <button class="btn-link" onclick="imprimirPedido(${p.id})">🖨</button>
        <button class="btn-danger" onclick="excluirPedido(${p.id})">×</button>
      </td>
    </tr>`;
  }).join('') : emptyRow(8, '📝', 'Nenhum pedido');
}
function formPedidoHTML() {
  pedidoItens = [];
  const cliOpts = db.clientes.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
  const prodOpts = db.produtos.map(p => `<option value="${p.id}">${p.nome} (${p.unidade}) — estoque: ${num(p.estoque)}</option>`).join('');
  return `
    <div class="form-row">
      <div class="form-group"><label>Cliente</label><select id="peCliente">${cliOpts}</select></div>
      <div class="form-group"><label>Data</label><input id="peData" type="date" value="${today()}"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Origem do pedido</label>
        <select id="peOrigem">
          <option value="WhatsApp">📱 WhatsApp</option>
          <option value="Presencial">🏪 Presencial</option>
          <option value="Telefone">📞 Telefone</option>
        </select>
      </div>
      <div class="form-group"><label>Status inicial</label>
        <select id="peStatusIni">
          <option value="separar">🔔 A separar</option>
          <option value="separado">📦 Já separado</option>
          <option value="entregue">🚚 Já entregue</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Forma de pagamento</label>
        <select id="pePag">
          <option value="Maquininha">💳 Maquininha (cartão)</option>
          <option value="Dinheiro">💵 Dinheiro</option>
          <option value="Pix">📱 Pix</option>
          <option value="A prazo" selected>⏳ A prazo (fiado)</option>
          <option value="Boleto">📄 Boleto</option>
        </select>
      </div>
      <div class="form-group"><label>Vencimento (se a prazo)</label><input id="peVenc" type="date" value="${addDays(today(), db.config.prazoPagamento)}"></div>
    </div>
    <label style="font-size:11.5px;color:var(--text-secondary);font-weight:600;display:block;margin-bottom:8px">ITENS DO PEDIDO</label>
    <div class="pedido-items" id="peItens"></div>
    <div class="pedido-add-row">
      <select id="peProd" onchange="preencherPrecoVenda()">${prodOpts}</select>
      <input id="peQtd" type="number" step="0.01" placeholder="Qtd" value="1">
      <input id="pePreco" type="number" step="0.01" placeholder="Preço" value="0">
      <button class="btn-primary" onclick="adicionarItemPedido()">+</button>
    </div>
    <div class="pedido-total" id="peTotal">Total: R$ 0,00</div>
    <div class="form-actions">
      <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn-primary" onclick="salvarPedido()">Fechar pedido</button>
    </div>`;
}
window.preencherPrecoVenda = () => {
  const id = parseInt($('#peProd').value);
  const p = db.produtos.find(x => x.id === id);
  if (p) $('#pePreco').value = p.precoVenda.toFixed(2);
};
window.adicionarItemPedido = () => {
  const id = parseInt($('#peProd').value);
  const p = db.produtos.find(x => x.id === id);
  const qtd = parseFloat($('#peQtd').value);
  const preco = parseFloat($('#pePreco').value);
  if (!p || !qtd || qtd <= 0) return toast('Dados inválidos', true);
  pedidoItens.push({
    produtoId: p.id, produtoNome: p.nome, unidade: p.unidade,
    qtd, precoUnit: preco, subtotal: qtd * preco,
  });
  renderPedidoItens();
  $('#peQtd').value = 1;
  $('#peProd').focus();
};
window.removerItemPedido = (idx) => { pedidoItens.splice(idx, 1); renderPedidoItens(); };
function renderPedidoItens() {
  const cont = $('#peItens');
  if (!pedidoItens.length) cont.innerHTML = '<div style="padding:16px;text-align:center;color:var(--muted);font-size:12px">Adicione itens abaixo</div>';
  else cont.innerHTML = pedidoItens.map((i, idx) => `
    <div class="pedido-item-row">
      <span><strong>${i.produtoNome}</strong> (${i.unidade})</span>
      <span>${num(i.qtd)} × ${brl(i.precoUnit)}</span>
      <span><strong>${brl(i.subtotal)}</strong></span>
      <button class="btn-icon" onclick="removerItemPedido(${idx})">🗑</button>
    </div>`).join('');
  const total = pedidoItens.reduce((s, i) => s + i.subtotal, 0);
  $('#peTotal').textContent = `Total: ${brl(total)}`;
}
window.salvarPedido = () => {
  if (!pedidoItens.length) return toast('Adicione pelo menos um item', true);
  const cli = db.clientes.find(c => c.id === parseInt($('#peCliente').value));
  if (!cli) return toast('Selecione um cliente', true);
  const pag = $('#pePag').value;
  const origem = $('#peOrigem').value;
  const statusIni = $('#peStatusIni').value;
  const vencimento = $('#peVenc').value;
  const total = pedidoItens.reduce((s, i) => s + i.subtotal, 0);
  // se já "entregue" e pagto à vista => pago; se a prazo => aberto (a receber); senão, status escolhido
  const aPrazo = (pag === 'A prazo' || pag === 'Boleto');
  let status = statusIni;
  if (statusIni === 'entregue') status = aPrazo ? 'aberto' : 'pago';
  const pedido = {
    id: db.proxIdPedido++,
    data: $('#peData').value,
    clienteId: cli.id, clienteNome: cli.nome,
    itens: [...pedidoItens],
    total,
    formaPagamento: pag,
    origem,
    vencimento: aPrazo ? vencimento : null,
    status,
    criadoEm: new Date().toISOString(),
  };
  // reserva estoque a partir do momento da separação
  pedidoItens.forEach(i => {
    const p = db.produtos.find(x => x.id === i.produtoId);
    if (p) p.estoque = Math.max(0, p.estoque - i.qtd);
  });
  db.pedidos.push(pedido);
  saveDB(); closeModal(); renderPedidos(); updateBadges();
  toast(`Pedido #${pedido.id} criado! ${brl(total)}`);
};
window.verPedido = (id) => {
  const p = db.pedidos.find(x => x.id === id);
  const html = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;font-size:13px">
      <div><small style="color:var(--muted)">CLIENTE</small><br><strong>${p.clienteNome}</strong></div>
      <div><small style="color:var(--muted)">DATA</small><br><strong>${fmtDate(p.data)}</strong></div>
      <div><small style="color:var(--muted)">FORMA</small><br>${p.formaPagamento || '—'}</div>
      <div><small style="color:var(--muted)">STATUS</small><br><span class="status ${p.status}">${p.status}</span></div>
    </div>
    <table style="width:100%;font-size:13px;border-collapse:collapse">
      <thead><tr><th style="text-align:left;padding:8px;border-bottom:1px solid var(--border)">Produto</th><th style="padding:8px;border-bottom:1px solid var(--border)">Qtd</th><th style="padding:8px;border-bottom:1px solid var(--border)">Preço</th><th style="padding:8px;text-align:right;border-bottom:1px solid var(--border)">Subtotal</th></tr></thead>
      <tbody>${p.itens.map(i => `<tr>
        <td style="padding:8px">${i.produtoNome}</td>
        <td style="padding:8px">${num(i.qtd)}</td>
        <td style="padding:8px">${brl(i.precoUnit)}</td>
        <td style="padding:8px;text-align:right"><strong>${brl(i.subtotal)}</strong></td>
      </tr>`).join('')}</tbody>
    </table>
    <div class="pedido-total">Total: ${brl(p.total)}</div>
    <div class="form-actions">
      ${cli.telefone ? `<button class="btn-ghost" onclick="abrirWhats('${cli.telefone.replace(/\D/g,'')}','Olá ${cli.nome}! Seu pedido #${p.id} no valor de ${brl(p.total).replace(/\s/g,'')} está pronto.')">📱 WhatsApp</button>` : ''}
      <button class="btn-ghost" onclick="imprimirPedido(${p.id})">🖨 Imprimir nota</button>
      ${p.status !== 'pago' && p.status !== 'cancelado' ? `<button class="btn-primary" onclick="marcarPago(${p.id});closeModal()">Marcar como pago</button>` : ''}
      <button class="btn-ghost" onclick="closeModal()">Fechar</button>
    </div>`;
  openModal(`Pedido #${p.id}`, html);
};
window.abrirWhats = (fone, msg) => {
  const f = fone.replace(/\D/g, '');
  const n = f.length === 11 || f.length === 10 ? '55' + f : f;
  window.open(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`, '_blank');
};
window.marcarPago = (id) => {
  const p = db.pedidos.find(x => x.id === id);
  p.status = 'pago'; saveDB(); renderPedidos(); updateBadges(); toast('Pedido marcado como pago');
};
window.avancarPedido = (id, novoStatus) => {
  const p = db.pedidos.find(x => x.id === id);
  // se "entregue" e pagamento à vista, já vira pago automaticamente (maquininha/dinheiro/pix)
  if (novoStatus === 'entregue') {
    const aPrazo = (p.formaPagamento === 'A prazo' || p.formaPagamento === 'Boleto');
    p.status = aPrazo ? 'aberto' : 'pago';
  } else {
    p.status = novoStatus;
  }
  saveDB(); renderPedidos(); updateBadges();
  const msgs = { separado: '📦 Pedido separado!', entregue: '🚚 Pedido entregue!', pago: '💰 Pedido recebido!' };
  toast(msgs[novoStatus] || 'Pedido atualizado');
};
window.excluirPedido = (id) => {
  if (!confirmar('Excluir pedido? O estoque será revertido.')) return;
  const p = db.pedidos.find(x => x.id === id);
  if (p.status !== 'cancelado') {
    p.itens.forEach(i => {
      const prod = db.produtos.find(x => x.id === i.produtoId);
      if (prod) prod.estoque += i.qtd;
    });
  }
  db.pedidos = db.pedidos.filter(x => x.id !== id);
  saveDB(); renderPedidos(); updateBadges(); toast('Pedido excluído');
};
window.imprimirPedido = (id) => {
  const p = db.pedidos.find(x => x.id === id);
  const cli = db.clientes.find(c => c.id === p.clienteId);
  const cfg = db.config;
  $('#printArea').innerHTML = `
    <div class="invoice">
      <h1>${cfg.empresa}</h1>
      <div class="company-info">
        ${cfg.cnpj ? 'CNPJ: ' + cfg.cnpj + ' — ' : ''}${cfg.telefone || ''}<br>
        ${cfg.endereco || ''}
      </div>
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:8px">
        <div><strong>PEDIDO Nº ${String(p.id).padStart(5, '0')}</strong></div>
        <div>${fmtDate(p.data)}</div>
      </div>
      <div><strong>Cliente:</strong> ${p.clienteNome}</div>
      ${cli.documento ? `<div><strong>Doc:</strong> ${cli.documento}</div>` : ''}
      ${cli.telefone ? `<div><strong>Tel:</strong> ${cli.telefone}</div>` : ''}
      ${cli.endereco ? `<div><strong>End:</strong> ${cli.endereco}</div>` : ''}
      <table>
        <thead><tr><th>Produto</th><th>Qtd</th><th>Unit.</th><th>Subtotal</th></tr></thead>
        <tbody>${p.itens.map(i => `<tr>
          <td>${i.produtoNome} (${i.unidade})</td>
          <td>${num(i.qtd)}</td>
          <td>${brl(i.precoUnit)}</td>
          <td>${brl(i.subtotal)}</td>
        </tr>`).join('')}</tbody>
      </table>
      <div class="total-line">TOTAL: ${brl(p.total)}</div>
      <div style="margin-top:10px">Forma de pagamento: <strong>${p.formaPagamento}</strong>${p.vencimento ? ' — Venc: ' + fmtDate(p.vencimento) : ''}</div>
      <div class="signature">Assinatura do cliente</div>
      <div class="footer">Obrigado pela preferência! — ${cfg.empresa}</div>
    </div>`;
  setTimeout(() => window.print(), 100);
};
$('#btnNovoPedido').onclick = () => { openModal('Novo pedido', formPedidoHTML(), 'large'); setTimeout(() => { preencherPrecoVenda(); renderPedidoItens(); }, 30); };
$('#buscaPedido').oninput = renderPedidos;
$('#filtroStatus').onchange = renderPedidos;
$('#filtroDataPedido').onchange = renderPedidos;
$('#btnExportarPedidos').onclick = () => {
  const rows = [['Nº','Data','Cliente','Itens','Total','Pagamento','Status']];
  db.pedidos.forEach(p => rows.push([p.id, fmtDate(p.data), p.clienteNome, p.itens.length, p.total, p.formaPagamento, p.status]));
  csvExport('pedidos.csv', rows); toast('CSV exportado!');
};

// ---------- CONTAS A RECEBER ----------
function renderReceber() {
  const abertos = db.pedidos.filter(p => p.status === 'aberto').sort((a, b) => (a.vencimento || a.data).localeCompare(b.vencimento || b.data));
  const total = abertos.reduce((s, p) => s + p.total, 0);
  $('#totalReceber').textContent = `Total: ${brl(total)}`;
  $('#tabelaReceber').innerHTML = abertos.length ? abertos.map(p => {
    const dias = p.vencimento ? diffDays(p.vencimento) : null;
    const stCls = dias === null ? 'aberto' : dias < 0 ? 'vencido' : dias <= 3 ? 'pendente' : 'aberto';
    const stTxt = dias === null ? 'Em aberto' : dias < 0 ? `Vencido há ${-dias} dias` : dias === 0 ? 'Vence hoje' : `Em ${dias} dia(s)`;
    return `
      <tr>
        <td><strong>#${p.id}</strong></td>
        <td>${p.clienteNome}</td>
        <td>${fmtDate(p.data)}</td>
        <td>${p.vencimento ? fmtDate(p.vencimento) : '—'}</td>
        <td><span class="status ${stCls}">${stTxt}</span></td>
        <td><strong>${brl(p.total)}</strong></td>
        <td>
          <button class="btn-link" onclick="verPedido(${p.id})">Ver</button>
          <button class="btn-primary" style="padding:4px 10px;font-size:11px" onclick="marcarPago(${p.id})">Receber</button>
        </td>
      </tr>`;
  }).join('') : emptyRow(7, '💵', 'Nenhuma conta a receber');
}

// ---------- CONTAS A PAGAR ----------
function renderPagar() {
  const lista = [...db.contasPagar].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  const totalPendente = lista.filter(c => c.status === 'pendente').reduce((s, c) => s + c.valor, 0);
  $('#totalPagar').textContent = `Pendente: ${brl(totalPendente)}`;
  $('#tabelaPagar').innerHTML = lista.length ? lista.map(c => {
    const dias = diffDays(c.vencimento);
    const stCls = c.status === 'pago' ? 'pago' : dias < 0 ? 'vencido' : dias <= 3 ? 'pendente' : 'aberto';
    const stTxt = c.status === 'pago' ? 'Pago' : dias < 0 ? `Vencido há ${-dias} dias` : dias === 0 ? 'Vence hoje' : `Em ${dias} dia(s)`;
    return `
      <tr>
        <td><strong>${c.descricao}</strong></td>
        <td>${c.fornecedorNome || '—'}</td>
        <td>${c.categoria || '—'}</td>
        <td>${fmtDate(c.vencimento)}</td>
        <td><strong>${brl(c.valor)}</strong></td>
        <td><span class="status ${stCls}">${stTxt}</span></td>
        <td>
          ${c.status === 'pendente' ? `<button class="btn-primary" style="padding:4px 10px;font-size:11px" onclick="pagarConta(${c.id})">Pagar</button>` : ''}
          <button class="btn-danger" onclick="excluirConta(${c.id})">×</button>
        </td>
      </tr>`;
  }).join('') : emptyRow(7, '💸', 'Nenhuma conta a pagar');
}
function formContaHTML(c = {}) {
  const fornOpts = '<option value="">—</option>' + db.fornecedores.map(f => `<option value="${f.id}" ${c.fornecedorId === f.id ? 'selected' : ''}>${f.nome}</option>`).join('');
  return `
    <div class="form-group"><label>Descrição</label><input id="ctDesc" value="${c.descricao || ''}" autofocus></div>
    <div class="form-row">
      <div class="form-group"><label>Fornecedor (opcional)</label><select id="ctForn">${fornOpts}</select></div>
      <div class="form-group"><label>Categoria</label>
        <select id="ctCat">
          <option>Mercadoria</option><option>Aluguel</option><option>Energia</option>
          <option>Água</option><option>Internet</option><option>Combustível</option>
          <option>Manutenção</option><option>Funcionário</option><option>Impostos</option><option>Outros</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Vencimento</label><input id="ctVenc" type="date" value="${c.vencimento || today()}"></div>
      <div class="form-group"><label>Valor (R$)</label><input id="ctValor" type="number" step="0.01" value="${c.valor || 0}"></div>
    </div>
    <div class="form-actions">
      <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
      <button class="btn-primary" onclick="salvarConta(${c.id || 0})">Salvar</button>
    </div>`;
}
window.salvarConta = (id) => {
  const fId = $('#ctForn').value ? parseInt($('#ctForn').value) : null;
  const forn = fId ? db.fornecedores.find(f => f.id === fId) : null;
  const dados = {
    descricao: $('#ctDesc').value.trim(),
    fornecedorId: fId,
    fornecedorNome: forn ? forn.nome : '',
    categoria: $('#ctCat').value,
    vencimento: $('#ctVenc').value,
    valor: parseFloat($('#ctValor').value) || 0,
  };
  if (!dados.descricao) return toast('Informe a descrição', true);
  if (id) Object.assign(db.contasPagar.find(c => c.id === id), dados);
  else db.contasPagar.push({ id: db.proxIdConta++, ...dados, status: 'pendente' });
  saveDB(); closeModal(); renderPagar(); toast('Conta salva!');
};
window.pagarConta = (id) => {
  const c = db.contasPagar.find(x => x.id === id);
  c.status = 'pago'; saveDB(); renderPagar(); toast('Conta paga!');
};
window.excluirConta = (id) => {
  if (!confirmar('Excluir conta?')) return;
  db.contasPagar = db.contasPagar.filter(c => c.id !== id);
  saveDB(); renderPagar(); toast('Conta excluída');
};
$('#btnNovaConta').onclick = () => openModal('Nova conta a pagar', formContaHTML());

// ---------- FECHAMENTO ----------
function renderFechamento() {
  if (!$('#dataFechamento').value) $('#dataFechamento').value = today();
  const d = $('#dataFechamento').value;
  const pedidos = db.pedidos.filter(p => p.data === d);
  const compras = db.compras.filter(c => c.data === d);
  const totalVendas = pedidos.filter(p => p.status !== 'cancelado').reduce((s, p) => s + p.total, 0);
  const recebido = pedidos.filter(p => p.status === 'pago').reduce((s, p) => s + p.total, 0);
  const totalCompras = compras.reduce((s, c) => s + c.total, 0);

  $('#fecVendas').textContent = brl(totalVendas);
  $('#fecCompras').textContent = brl(totalCompras);
  $('#fecRecebido').textContent = brl(recebido);
  $('#fecLucro').textContent = brl(totalVendas - totalCompras);

  $('#fecPedidos').innerHTML = pedidos.length ? pedidos.map(p => `
    <div class="list-item">
      <div><strong>#${p.id} — ${p.clienteNome}</strong><small>${p.itens.length} itens • ${p.formaPagamento}</small></div>
      <div style="text-align:right"><strong>${brl(p.total)}</strong><small><span class="status ${p.status}">${p.status}</span></small></div>
    </div>
  `).join('') : emptyHTML('📝', 'Nenhum pedido neste dia');

  $('#fecComprasList').innerHTML = compras.length ? compras.map(c => `
    <div class="list-item">
      <div><strong>${c.produtoNome}</strong><small>${num(c.qtd)} × ${brl(c.precoUnit)} • ${c.fornecedorNome || '—'}</small></div>
      <strong>${brl(c.total)}</strong>
    </div>
  `).join('') : emptyHTML('🛒', 'Nenhuma compra neste dia');
}
$('#dataFechamento').onchange = renderFechamento;
$('#btnImprimirFechamento').onclick = () => {
  const d = $('#dataFechamento').value;
  const pedidos = db.pedidos.filter(p => p.data === d);
  const compras = db.compras.filter(c => c.data === d);
  const totalV = pedidos.filter(p => p.status !== 'cancelado').reduce((s,p)=>s+p.total,0);
  const totalC = compras.reduce((s,c)=>s+c.total,0);
  const recebido = pedidos.filter(p => p.status === 'pago').reduce((s,p)=>s+p.total,0);
  const cfg = db.config;
  $('#printArea').innerHTML = `
    <div class="invoice">
      <h1>${cfg.empresa}</h1>
      <div class="company-info">Fechamento do dia ${fmtDate(d)}</div>
      <div class="divider"></div>
      <h3>Resumo financeiro</h3>
      <table><tbody>
        <tr><td>Total de compras</td><td style="text-align:right">${brl(totalC)}</td></tr>
        <tr><td>Total de vendas</td><td style="text-align:right">${brl(totalV)}</td></tr>
        <tr><td>Já recebido</td><td style="text-align:right">${brl(recebido)}</td></tr>
        <tr><td>A receber</td><td style="text-align:right">${brl(totalV - recebido)}</td></tr>
        <tr><td><strong>LUCRO BRUTO</strong></td><td style="text-align:right"><strong>${brl(totalV - totalC)}</strong></td></tr>
      </tbody></table>
      <h3>Pedidos</h3>
      <table><thead><tr><th>Nº</th><th>Cliente</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${pedidos.map(p => `<tr><td>${p.id}</td><td>${p.clienteNome}</td><td>${brl(p.total)}</td><td>${p.status}</td></tr>`).join('')}</tbody></table>
      <div class="footer">Impresso em ${new Date().toLocaleString('pt-BR')}</div>
    </div>`;
  setTimeout(() => window.print(), 100);
};

// ---------- RELATÓRIOS ----------
let chartRel = null;
function renderRelatorios() {
  if (!$('#relInicio').value) {
    const d = new Date(); d.setDate(d.getDate() - 30);
    $('#relInicio').value = d.toISOString().split('T')[0];
    $('#relFim').value = today();
  }
  gerarRelatorio();
}
function gerarRelatorio() {
  const ini = $('#relInicio').value;
  const fim = $('#relFim').value;
  const pedidos = db.pedidos.filter(p => p.data >= ini && p.data <= fim && p.status !== 'cancelado');
  const compras = db.compras.filter(c => c.data >= ini && c.data <= fim);
  const totalV = pedidos.reduce((s, p) => s + p.total, 0);
  const totalC = compras.reduce((s, c) => s + c.total, 0);
  $('#relVendas').textContent = brl(totalV);
  $('#relCompras').textContent = brl(totalC);
  $('#relLucro').textContent = brl(totalV - totalC);
  $('#relTicket').textContent = brl(pedidos.length ? totalV / pedidos.length : 0);

  const cliMap = {};
  pedidos.forEach(p => {
    if (!cliMap[p.clienteId]) cliMap[p.clienteId] = { nome: p.clienteNome, total: 0, qtd: 0 };
    cliMap[p.clienteId].total += p.total; cliMap[p.clienteId].qtd++;
  });
  const topCli = Object.values(cliMap).sort((a, b) => b.total - a.total).slice(0, 10);
  $('#relTopClientes').innerHTML = topCli.length ? topCli.map((c, i) => `
    <div class="list-item">
      <div><strong>${i + 1}. ${c.nome}</strong><small>${c.qtd} pedidos</small></div>
      <strong>${brl(c.total)}</strong>
    </div>`).join('') : emptyHTML('🥇', 'Sem dados no período');

  const prodMap = {};
  pedidos.forEach(p => p.itens.forEach(i => {
    if (!prodMap[i.produtoId]) prodMap[i.produtoId] = { nome: i.produtoNome, qtd: 0, total: 0 };
    prodMap[i.produtoId].qtd += i.qtd; prodMap[i.produtoId].total += i.subtotal;
  }));
  const topProd = Object.values(prodMap).sort((a, b) => b.total - a.total).slice(0, 10);
  $('#relTopProdutos').innerHTML = topProd.length ? topProd.map((p, i) => `
    <div class="list-item">
      <div><strong>${i + 1}. ${p.nome}</strong><small>${num(p.qtd)} unidades</small></div>
      <strong>${brl(p.total)}</strong>
    </div>`).join('') : emptyHTML('🥬', 'Sem dados no período');

  // chart
  const dias = {};
  pedidos.forEach(p => { dias[p.data] = (dias[p.data] || 0) + p.total; });
  compras.forEach(c => { if (!dias[c.data]) dias[c.data] = 0; });
  const labels = Object.keys(dias).sort();
  const vendasData = labels.map(d => dias[d] || 0);
  const comprasData = labels.map(d => compras.filter(c => c.data === d).reduce((s, c) => s + c.total, 0));
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const textColor = isDark ? '#a7b3ac' : '#64748b';
  if (chartRel) chartRel.destroy();
  const ctx = $('#chartRel').getContext('2d');
  chartRel = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels.map(l => fmtDate(l)),
      datasets: [
        { label: 'Vendas', data: vendasData, backgroundColor: '#10b981', borderRadius: 6 },
        { label: 'Compras', data: comprasData, backgroundColor: '#2563eb', borderRadius: 6 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: textColor, usePointStyle: true } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: textColor, font: { size: 11 } } },
        y: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 }, callback: v => 'R$ ' + v.toLocaleString('pt-BR') } },
      },
    },
  });
}
$('#btnGerarRel').onclick = gerarRelatorio;

// ---------- CONFIGURAÇÕES ----------
function renderConfig() {
  const c = db.config;
  $('#cfgEmpresa').value = c.empresa || '';
  $('#cfgCnpj').value = c.cnpj || '';
  $('#cfgTel').value = c.telefone || '';
  $('#cfgEmail').value = c.email || '';
  $('#cfgEnd').value = c.endereco || '';
  $('#cfgUser').value = c.usuario || '';
  $('#cfgPrazo').value = c.prazoPagamento || 7;

  $('#listaCategorias').innerHTML = db.categorias.map(cat => `
    <span class="tag">${cat}<button onclick="removerCategoria('${cat}')">×</button></span>
  `).join('');
}
$('#btnSalvarConfig').onclick = () => {
  db.config = {
    empresa: $('#cfgEmpresa').value.trim() || 'Distribuidora',
    cnpj: $('#cfgCnpj').value.trim(),
    telefone: $('#cfgTel').value.trim(),
    email: $('#cfgEmail').value.trim(),
    endereco: $('#cfgEnd').value.trim(),
    usuario: $('#cfgUser').value.trim() || 'Admin',
    prazoPagamento: parseInt($('#cfgPrazo').value) || 7,
  };
  saveDB();
  $('#userName').textContent = db.config.usuario;
  $('#avatarInitial').textContent = db.config.usuario.charAt(0).toUpperCase();
  toast('Configurações salvas!');
};
$('#btnAddCategoria').onclick = () => {
  const v = $('#novaCategoria').value.trim();
  if (!v) return;
  if (db.categorias.includes(v)) return toast('Categoria já existe', true);
  db.categorias.push(v); saveDB(); $('#novaCategoria').value = ''; renderConfig();
};
window.removerCategoria = (cat) => {
  if (!confirmar(`Remover categoria "${cat}"?`)) return;
  db.categorias = db.categorias.filter(c => c !== cat);
  saveDB(); renderConfig();
};

// ---------- BACKUP / RESTORE ----------
$('#btnBackup').onclick = () => {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `verdesys-backup-${today()}.json`;
  a.click(); URL.revokeObjectURL(url);
  toast('Backup baixado');
};
$('#btnRestore').onclick = () => $('#fileRestore').click();
$('#fileRestore').onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      if (!data.produtos) throw new Error('arquivo inválido');
      if (!confirmar('Restaurar backup? Todos os dados atuais serão substituídos.')) return;
      db = data; saveDB(); goToView('dashboard');
      toast('Backup restaurado!');
    } catch { toast('Arquivo inválido', true); }
  };
  r.readAsText(f);
};
$('#btnResetApp').onclick = () => {
  if (!confirmar('APAGAR todos os dados? Essa ação não pode ser desfeita.')) return;
  if (!confirmar('Tem certeza mesmo? Todos os pedidos, clientes e produtos serão removidos.')) return;
  localStorage.removeItem(DB_KEY);
  location.reload();
};

// ---------- BUSCA GLOBAL ----------
$('#globalSearch').oninput = (e) => {
  const v = e.target.value.toLowerCase();
  if (!v) return;
  // prioriza cliente/pedido/produto
  if (db.clientes.some(c => c.nome.toLowerCase().includes(v))) { goToView('clientes'); $('#buscaCliente').value = v; renderClientes(); }
  else if (db.produtos.some(p => p.nome.toLowerCase().includes(v))) { goToView('produtos'); $('#buscaProduto').value = v; renderProdutos(); }
  else if (db.pedidos.some(p => p.clienteNome.toLowerCase().includes(v))) { goToView('pedidos'); $('#buscaPedido').value = v; renderPedidos(); }
};
$('#globalSearch').onkeydown = (e) => { if (e.key === 'Escape') e.target.value = ''; };

// ---------- QUICK NEW ----------
$('#btnQuickNew').onclick = () => {
  const view = document.querySelector('.nav-item.active').dataset.view;
  const map = { produtos: 'btnNovoProduto', clientes: 'btnNovoCliente', fornecedores: 'btnNovoForn', compras: 'btnNovaCompra', pedidos: 'btnNovoPedido', pagar: 'btnNovaConta' };
  const btn = map[view];
  if (btn && $('#' + btn)) $('#' + btn).click();
  else { goToView('pedidos'); $('#btnNovoPedido').click(); }
};

// ---------- MODAL ----------
$('#modalClose').onclick = closeModal;
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ---------- INIT ----------
function init() {
  initTheme();
  const d = new Date();
  $('#todayDate').textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#userName').textContent = db.config.usuario || 'Usuário';
  $('#avatarInitial').textContent = (db.config.usuario || 'U').charAt(0).toUpperCase();
  updateBadges();
  renderDashboard();
}
init();
