// ===== Status possíveis de um pedido (fluxo completo) =====
// Pendente -> Em Preparo -> Pronto -> Saiu para entrega -> Entregue
const ORDER_STATUSES = ["Pendente", "Em Preparo", "Pronto", "Saiu para entrega", "Entregue"];

const seedProdutos = [
  {
    id: 1,
    nome: 'X-Burguer Clássico',
    descricao: 'Hambúrguer artesanal com queijo, alface e tomate',
    preco: '29,90',
    categoria: 'Lanches',
    emoji: '🍔',
    imagem: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 2,
    nome: 'Pizza Margherita',
    descricao: 'Molho de tomate, mussarela fresca e manjericão',
    preco: '49,90',
    categoria: 'Pizzas',
    emoji: '🍕',
    imagem: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 3,
    nome: 'Salada Caesar',
    descricao: 'Alface romana, croutons, parmesão e molho caesar',
    preco: '22,90',
    categoria: 'Saladas',
    emoji: '🥗',
    imagem: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 4,
    nome: 'Suco Natural de Laranja',
    descricao: '500ml de laranja espremida na hora',
    preco: '9,90',
    categoria: 'Bebidas',
    emoji: '🍊',
    imagem: 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=900&q=80'
  }
];

const seedOrders = [
  { id: 'Pedido 1', cliente: 'Jasmine Santomé', itens: ['1x X-Burguer', '1x Batata Frita G', '1x Suco de Laranja'], hora: '13:45', data: '2026-04-03', endereco: 'Rua das Flores, 123', status: 'Pendente', total: 'R$ 45,90' },
  { id: 'Pedido 2', cliente: 'Rodrigo Alves', itens: ['1x Pizza Margherita', '1x Coca-Cola 2L'], hora: '13:50', data: '2026-04-03', endereco: 'Av. Paulista, 1000 - Apto 42', status: 'Em Preparo', obs: 'Sem cebola na pizza', total: 'R$ 69,90' },
  { id: 'Pedido 3', cliente: 'Ana Lima', itens: ['1x Salada Caesar', '1x Frango Grelhado', '1x Água sem gás'], hora: '13:30', data: '2026-04-03', endereco: 'Rua Augusta, 500', status: 'Pronto', total: 'R$ 42,90' },
  { id: 'Pedido 4', cliente: 'Carlos Mendes', itens: ['1x Hambúrguer Duplo', '1x Onion Rings', '1x Milkshake Baunilha'], hora: '13:15', data: '2026-04-02', endereco: 'Rua do Comércio, 88', status: 'Entregue', total: 'R$ 55,00' }
];

const suppliers = [
  {
    nome: 'Carnes Premium BA',
    categoria: 'Carnes',
    avaliacao: '4.9',
    cidade: 'Feira de Santana',
    produtos: ['Picanha', 'Fraldinha', 'Costela'],
    email: 'contato@carnespremiumba.com',
    telefone: '(75) 99877-1122',
    site: 'carnespremiumba.com'
  },
  {
    nome: 'Hortifruti Santomé',
    categoria: 'Hortifruti',
    avaliacao: '4.7',
    cidade: 'Salvador',
    produtos: ['Alface', 'Tomate', 'Cebola roxa'],
    email: 'vendas@hortifrutisantome.com',
    telefone: '(71) 99123-4455',
    site: 'hortifrutisantome.com'
  },
  {
    nome: 'Bebidas Geladas',
    categoria: 'Bebidas',
    avaliacao: '4.8',
    cidade: 'Camaçari',
    produtos: ['Refrigerante', 'Sucos', 'Água'],
    email: 'contato@bebidasgeladas.com',
    telefone: '(71) 99988-0077',
    site: 'bebidasgeladas.com'
  },
  {
    nome: 'Embalagens Express',
    categoria: 'Embalagens',
    avaliacao: '4.6',
    cidade: 'Lauro de Freitas',
    produtos: ['Caixas', 'Sacolas', 'Copos'],
    email: 'suporte@embalagexpress.com',
    telefone: '(71) 99876-5544',
    site: 'embalagexpress.com'
  }
];

function getStore(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
  catch { return fallback; }
}
function setStore(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
  // Notifica a própria aba (storage event só dispara em OUTRAS abas)
  window.dispatchEvent(new CustomEvent('store:update', { detail: { key, val } }));
}

function getProdutos() { return getStore('produtos', seedProdutos); }
function saveProdutos(p) { setStore('produtos', p); }

function getOrders() { return getStore('orders', seedOrders); }
function saveOrders(o) { setStore('orders', o); }

// Zera todos os pedidos (novo relatório / novo ciclo do dashboard)
function resetOrders() { setStore('orders', []); }

// Atualiza o status de um pedido pelo id e persiste
function updateOrderStatus(id, status) {
  const orders = getOrders();
  const o = orders.find(x => x.id === id);
  if (!o) return null;
  o.status = status;
  if (status === 'Saiu para entrega' && !o.horaSaida) {
    o.horaSaida = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  if (status === 'Entregue' && !o.horaEntrega) {
    o.horaEntrega = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  saveOrders(orders);
  return o;
}

// Pedidos prontos para o motoboy retirar (ainda não saiu pra entrega)
function getOrdersForMotoboy() {
  return getOrders().filter(o => o.status === 'Pronto' || o.status === 'Saiu para entrega');
}

// Pedidos finalizados (para o painel do gerente)
function getDeliveredOrders() {
  return getOrders().filter(o => o.status === 'Entregue');
}

function money(n) { return 'R$ ' + Number(n).toFixed(2).replace('.', ','); }
function priceNumber(p) { return Number(String(p).replace('R$', '').replace(',', '.').trim()) || 0; }
