const page = document.body.dataset.page;
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function navActive() {
  const path = location.pathname.split("/").pop() || "index.html";
  $$(".nav a").forEach((a) => {
    const h = a.getAttribute("href");
    if (h && h.endsWith(path)) a.classList.add("active");
  });
  const btn = $("#menuBtn"),
    side = $(".sidebar");
  if (btn && side) {
    btn.onclick = () => {
      side.classList.toggle("open");
      const isOpen = side.classList.contains("open");
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    };
    document.addEventListener("click", (e) => {
      if (window.innerWidth > 900) return;
      if (!side.classList.contains("open")) return;
      if (e.target.closest(".sidebar") || e.target.closest("#menuBtn")) return;
      side.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) {
        side.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }
}

function toast(msg, type = "success") {
  const t = document.createElement("div");
  t.className = type === "success" ? "success" : "notice";
  t.textContent = msg;
  t.style.position = "fixed";
  t.style.right = "20px";
  t.style.top = "20px";
  t.style.zIndex = "99";
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

function statusStyle(status) {
  return (
    {
      Pendente: ["#fbbf24", "#1a1a1a"],
      "Em Preparo": ["#FF5722", "#fff"],
      Pronto: ["#22c55e", "#fff"],
      "Saiu para entrega": ["#06b6d4", "#fff"],
      Entregue: ["#d1d5db", "#1a1a1a"],
    }[status] || ["#6b7280", "#fff"]
  );
}

/* ===================== HOME ===================== */
function renderRecent() {
  const tbody = $("#recentOrders");
  if (!tbody) return;
  tbody.innerHTML = getOrders()
    .slice(0, 6)
    .map((o) => {
      const [bg, c] = statusStyle(o.status);
      return `<tr><td><b>${o.id}</b></td><td>${o.cliente}</td><td>${o.itens.join(", ")}</td><td><span class="badge" style="background:${bg}33;color:${bg}">${o.status}</span></td><td>${o.hora}</td></tr>`;
    })
    .join("");
}
function initHome() {
  renderRecent();
  const orders = getOrders();
  $("#statTotal") && ($("#statTotal").textContent = orders.length);
  $("#statPrep") &&
    ($("#statPrep").textContent = orders.filter(
      (o) => o.status === "Em Preparo",
    ).length);
  $("#statReady") &&
    ($("#statReady").textContent = orders.filter(
      (o) => o.status === "Pronto" || o.status === "Saiu para entrega" || o.status === "Entregue",
    ).length);
  $("#statPending") &&
    ($("#statPending").textContent = orders.filter(
      (o) => o.status === "Pendente",
    ).length);
  window.addEventListener("store:update", (e) => {
    if (e.detail.key === "orders") initHome();
  });
}

/* ===================== CARDÁPIO (cliente faz o pedido) ===================== */
let cart = getStore("cart", []);
function cartCount() {
  return cart.reduce((a, i) => a + i.qtd, 0);
}
function saveCart() {
  setStore("cart", cart);
  const c = $("#cartCount");
  if (c) c.textContent = cartCount();
  const fab = $("#cartFab");
  if (fab) fab.classList.toggle("hide", cartCount() === 0);
}
function renderProducts() {
  const grid = $("#productsGrid");
  if (!grid) return;
  const produtos = getProdutos();
  const q = ($("#searchInput")?.value || "").toLowerCase();
  const cat = $(".chip.active")?.dataset.cat || "Todos";
  const filtered = produtos.filter(
    (p) =>
      (cat === "Todos" || p.categoria === cat) &&
      (p.nome.toLowerCase().includes(q) ||
        p.descricao.toLowerCase().includes(q)),
  );
  grid.innerHTML =
    filtered
      .map((p) => {
        const imageStyle = p.imagem ? `style="background-image:url('${p.imagem}');"` : "";
        const icon = p.imagem ? "" : `<span>${p.emoji}</span>`;
        return `<article class="product"><div class="product-img" ${imageStyle}>${icon}</div><div class="product-body"><div style="display:flex;justify-content:space-between;gap:8px"><h3>${p.nome}</h3><span class="price">R$ ${p.preco}</span></div><p>${p.descricao}</p><button class="btn secondary add" data-id="${p.id}">＋ Adicionar</button></div></article>`;
      })
      .join("") || '<p style="color:#999">Nenhum produto encontrado.</p>';
  $$(".add").forEach(
    (b) =>
      (b.onclick = () => {
        const p = produtos.find((x) => x.id == b.dataset.id);
        const ex = cart.find((i) => i.id === p.id);
        ex ? ex.qtd++ : cart.push({ ...p, qtd: 1 });
        saveCart();
        renderCart();
        $(".cart-panel").classList.add("open");
        toast(`${p.nome} adicionado ao carrinho`);
      }),
  );
}
function renderChips() {
  const box = $("#chips");
  if (!box) return;
  const cats = ["Todos", ...new Set(getProdutos().map((p) => p.categoria))];
  box.innerHTML = cats
    .map(
      (c, i) =>
        `<button class="chip ${i === 0 ? "active" : ""}" data-cat="${c}">${c}</button>`,
    )
    .join("");
  $$(".chip").forEach(
    (ch) =>
      (ch.onclick = () => {
        $$(".chip").forEach((x) => x.classList.remove("active"));
        ch.classList.add("active");
        renderProducts();
      }),
  );
}
function renderCart() {
  const body = $("#cartItems"),
    foot = $("#cartFoot");
  if (!body) return;
  if (cart.length === 0) {
    body.innerHTML =
      '<div style="height:100%;display:grid;place-items:center;color:#777">🛒 Seu carrinho está vazio</div>';
    foot.classList.add("hide");
    saveCart();
    return;
  }
  foot.classList.remove("hide");
  body.innerHTML =
    cart
      .map(
        (i) =>
          `<div class="cart-item"><div><b>${i.nome}</b><div class="price">R$ ${i.preco}</div></div><div class="qty"><button data-dec="${i.id}">-</button><span>${i.qtd}</span><button data-inc="${i.id}">+</button></div></div>`,
      )
      .join("") +
    `<div class="form"><div class="field"><label>Nome do Cliente *</label><input id="clienteNome" placeholder="Como podemos te chamar?"></div><div class="field"><label>Endereço *</label><input id="endereco" placeholder="Rua das Flores, 123"></div><div class="field"><label>Observações</label><input id="obs" placeholder="Sem cebola, ponto da carne..."></div></div>`;
  $$("#cartItems [data-inc]").forEach(
    (b) =>
      (b.onclick = () => {
        cart.find((i) => i.id == b.dataset.inc).qtd++;
        saveCart();
        renderCart();
      }),
  );
  $$("#cartItems [data-dec]").forEach(
    (b) =>
      (b.onclick = () => {
        const it = cart.find((i) => i.id == b.dataset.dec);
        it.qtd--;
        cart = cart.filter((x) => x.qtd > 0);
        saveCart();
        renderCart();
      }),
  );
  const total = cart.reduce((s, i) => s + priceNumber(i.preco) * i.qtd, 0);
  $("#cartTotal").textContent = money(total);
}
function initCardapio() {
  renderChips();
  renderProducts();
  renderCart();
  saveCart();
  $("#searchInput") && ($("#searchInput").oninput = renderProducts);
  $("#openCart").onclick = () => $(".cart-panel").classList.add("open");
  $("#cartFab").onclick = () => $(".cart-panel").classList.add("open");
  $("#closeCart").onclick = () => $(".cart-panel").classList.remove("open");
  $("#checkoutBtn").onclick = () => {
    const nome = $("#clienteNome")?.value.trim(),
      endereco = $("#endereco")?.value.trim();
    if (!nome || !endereco) return toast("Preencha nome e endereço", "warn");
    const total = cart.reduce((s, i) => s + priceNumber(i.preco) * i.qtd, 0);
    const orders = getOrders();
    orders.push({
      id: `Pedido ${orders.length + 1}`,
      cliente: nome,
      endereco,
      itens: cart.map((i) => `${i.qtd}x ${i.nome}`),
      hora: new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      data: new Date().toISOString().split("T")[0],
      status: "Pendente", // entra no fluxo: Pendente -> cozinha
      obs: $("#obs")?.value,
      total: money(total),
    });
    saveOrders(orders);
    cart = [];
    saveCart();
    renderCart();
    toast("Pedido enviado para a cozinha!");
    setTimeout(() => (location.href = "cozinha.html"), 900);
  };
}

/* ===================== COZINHA (Pendente -> Em Preparo -> Pronto) ===================== */
function initCozinha() {
  // Cozinha trabalha só com as 3 primeiras etapas; "Saiu para entrega" e "Entregue"
  // já passaram para a responsabilidade do motoboy, mas continuam visíveis para acompanhamento.
  const statuses = ORDER_STATUSES;
  const wrap = $("#kanban");
  function draw() {
    const orders = getOrders();
    wrap.innerHTML = statuses
      .map((s) => {
        const list = orders.filter((o) => o.status === s);
        const [bg] = statusStyle(s);
        return `<section class="column"><div class="column-head"><b>${s}</b><span class="badge" style="background:${bg}33;color:${bg}">${list.length}</span></div><div>${
          list
            .map((o) => {
              // Da cozinha, só faz sentido avançar até "Pronto".
              // Depois disso o pedido é responsabilidade do motoboy.
              const nextOptions = s === "Pronto" || s === "Saiu para entrega" || s === "Entregue"
                ? []
                : statuses.filter((x) => x !== s && x !== "Saiu para entrega" && x !== "Entregue");
              return `<article class="order"><h3>${o.id} • ${o.cliente}</h3><p>${o.itens.join("<br>")}</p><p>📍 ${o.endereco}</p><p>🕒 ${o.hora} ${o.total ? `• ${o.total}` : ""}</p>${o.obs ? `<p>Obs: ${o.obs}</p>` : ""}<div class="actions">${nextOptions
                .map((x) => `<button class="btn secondary" data-move="${o.id}|${x}">→ ${x}</button>`)
                .join("")}</div></article>`;
            })
            .join("") || '<p style="color:#888;font-size:13px">Nenhum pedido</p>'
        }</div></section>`;
      })
      .join("");
    $$("[data-move]").forEach(
      (b) =>
        (b.onclick = () => {
          const [id, st] = b.dataset.move.split("|");
          updateOrderStatus(id, st);
          if (st === "Pronto") toast(`${id} pronto! Disponível para o motoboy.`);
          draw();
        }),
    );
  }
  draw();
  window.addEventListener("store:update", (e) => {
    if (e.detail.key === "orders") draw();
  });

  $("#quickOrderForm") &&
    ($("#quickOrderForm").onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const os = getOrders();
      os.push({
        id: `Pedido ${os.length + 1}`,
        cliente: fd.get("cliente"),
        endereco: fd.get("endereco"),
        itens: String(fd.get("itens"))
          .split(",")
          .map((s) => s.trim()),
        hora: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        data: new Date().toISOString().split("T")[0],
        status: "Pendente",
        obs: fd.get("obs"),
        total: fd.get("valor") ? money(fd.get("valor")) : "",
      });
      saveOrders(os);
      e.target.reset();
      draw();
    });
}

/* ===================== CADASTRO ===================== */
function initCadastro() {
  const form = $("#produtoForm"),
    list = $("#produtoList");
  function draw() {
    list.innerHTML = getProdutos()
      .map(
        (p) =>
          `<div class="card" style="display:flex;justify-content:space-between;gap:10px"><div><b>${p.emoji || "🍽️"} ${p.nome}</b><p style="color:#ddd;margin:6px 0">${p.descricao}</p><span class="price">R$ ${p.preco}</span> <span class="badge" style="background:#3b82f633;color:#93c5fd">${p.categoria}</span></div><button class="btn danger" data-del="${p.id}">Excluir</button></div>`,
      )
      .join("");
  }
  draw();
  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const ps = getProdutos();
    ps.unshift({
      id: Date.now(),
      nome: fd.get("nome"),
      descricao: fd.get("descricao"),
      preco: String(fd.get("preco")).replace(".", ","),
      categoria: fd.get("categoria"),
      emoji: fd.get("emoji") || "🍽️",
    });
    saveProdutos(ps);
    form.reset();
    draw();
  };
  document.addEventListener("click", (e) => {
    if (e.target.dataset.del) {
      saveProdutos(getProdutos().filter((p) => p.id != e.target.dataset.del));
      draw();
    }
  });
}

/* ===================== PORTFOLIO ===================== */
function initPortfolio() {
  const cats = ["Todos", ...new Set(suppliers.map((s) => s.categoria))];
  $("#supplierCats").innerHTML = cats
    .map(
      (c, i) =>
        `<button class="chip ${i === 0 ? "active" : ""}" data-cat="${c}">${c}</button>`,
    )
    .join("");
  function draw() {
    const q = ($("#supplierSearch").value || "").toLowerCase();
    const cat = $(".chip.active").dataset.cat;
    $("#suppliersGrid").innerHTML = suppliers
      .filter(
        (s) =>
          (cat === "Todos" || s.categoria === cat) &&
          (s.nome.toLowerCase().includes(q) ||
            s.categoria.toLowerCase().includes(q)),
      )
      .map(
        (s, i) =>
          `<article class="card supplier"><div class="supplier-top"><div class="avatar">${s.nome[0]}</div><div><h3>${s.nome}</h3><p style="color:#aaa;margin:4px 0">${s.categoria} • ${s.cidade} • ⭐ ${s.avaliacao}</p></div></div><p>${s.produtos.join(" • ")}</p><button class="btn secondary view-supplier" data-index="${i}">Ver produtos</button><div class="supplier-details hide" data-details="${i}"><p><strong>Produtos:</strong> ${s.produtos.join(", ")}</p><p><strong>Contato:</strong> <a href="mailto:${s.email}">${s.email}</a><br><a href="tel:+55${s.telefone.replace(/[^\d]/g,"")}">${s.telefone}</a></p><p><strong>Site:</strong> <a href="https://${s.site}" target="_blank" rel="noreferrer">${s.site}</a></p></div></article>`,
      )
      .join("");
    $$(".view-supplier").forEach((btn) => {
      btn.onclick = () => {
        const index = btn.dataset.index;
        const detail = document.querySelector(`.supplier-details[data-details="${index}"]`);
        if (!detail) return;
        detail.classList.toggle("hide");
        btn.textContent = detail.classList.contains("hide") ? "Ver produtos" : "Ocultar fornecedor";
      };
    });
  }
  $$(".chip").forEach(
    (c) =>
      (c.onclick = () => {
        $$(".chip").forEach((x) => x.classList.remove("active"));
        c.classList.add("active");
        draw();
      }),
  );
  $("#supplierSearch").oninput = draw;
  draw();
}

/* ===================== GERENTE (métricas com base só em pedidos Entregues) ===================== */
function initGerente() {
  if (!getStore("managerAuth", false)) {
    const f = $("#managerLogin");
    if (f) {
      f.onsubmit = (e) => {
        e.preventDefault();
        setStore("managerAuth", true);
        location.reload();
      };
      return;
    }
  }
  $("#loginArea")?.remove();
  $("#managerDash")?.classList.remove("hide");

  function draw() {
    const delivered = getDeliveredOrders();
    const receita = delivered.reduce((s, o) => s + priceNumber(o.total || 0), 0);
    $("#rev").textContent = money(receita);
    $("#ord").textContent = delivered.length;
    $("#ticket").textContent = delivered.length ? money(receita / delivered.length) : "R$ 0,00";

    // Gráfico simples: pedidos entregues por dia (últimos 7 registrados)
    const porDia = {};
    delivered.forEach((o) => {
      const d = o.data || "—";
      porDia[d] = (porDia[d] || 0) + 1;
    });
    const dias = Object.keys(porDia).sort().slice(-7);
    const max = Math.max(1, ...dias.map((d) => porDia[d]));
    $("#bars").innerHTML = dias.length
      ? dias
          .map(
            (d) =>
              `<div class="bar" style="height:${Math.round((porDia[d] / max) * 100)}%" title="${d}: ${porDia[d]} pedido(s)"></div>`,
          )
          .join("")
      : [35, 58, 44, 72, 63, 82, 50]
          .map((h) => `<div class="bar" style="height:${h}%"></div>`)
          .join("");

    // Pedidos em andamento (não entregues) — visão operacional complementar
    const emAndamento = getOrders().filter((o) => o.status !== "Entregue");
    const elAndamento = $("#emAndamento");
    if (elAndamento) {
      elAndamento.innerHTML = emAndamento.length
        ? emAndamento
            .map((o) => {
              const [bg] = statusStyle(o.status);
              return `<tr><td><b>${o.id}</b></td><td>${o.cliente}</td><td><span class="badge" style="background:${bg}33;color:${bg}">${o.status}</span></td><td>${o.total || "—"}</td></tr>`;
            })
            .join("")
        : `<tr><td colspan="4" style="color:#888">Nenhum pedido em andamento 🎉</td></tr>`;
    }
  }
  draw();
  window.addEventListener("store:update", (e) => {
    if (e.detail.key === "orders") draw();
  });

  $("#resetDashBtn") &&
    ($("#resetDashBtn").onclick = () => {
      resetOrders();
      toast("Dashboard reiniciado — pedidos zerados.");
      draw();
    });
}
function initMotoboy() {
  let tab = "list";
  const nav = document.querySelector(".bottom-nav");
  function draw() {
    const c = $("#motoboyContent");
    const authenticated = getStore("motoboyAuth", false);
    if (!authenticated) {
      if (nav) nav.classList.add("hide");
      c.innerHTML =
        '<div class="login-box"><h2>Login do Motoboy</h2><p>Digite seu nome e senha para acessar as entregas.</p><form id="motoboyLoginForm" style="display:grid;gap:14px;margin-top:18px"><div class="field"><label>Nome</label><input name="nome" placeholder="João Costa"></div><div class="field"><label>Senha</label><input name="senha" type="password" placeholder="••••••••"></div><button class="btn" type="submit">Entrar</button></form></div>';
      const form = $("#motoboyLoginForm");
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const name = String(fd.get("nome") || "").trim();
          const pwd = String(fd.get("senha") || "").trim();
          if (!name || !pwd) return toast("Preencha nome e senha", "warn");
          setStore("motoboyAuth", true);
          setStore("motoboyName", name);
          toast(`Bem-vindo, ${name}`);
          if (nav) nav.classList.remove("hide");
          draw();
        };
      }
      return;
    }
    if (nav) nav.classList.remove("hide");
    if (tab === "profile") {
      const name = getStore("motoboyName", "João Costa");
      c.innerHTML = `
        <section class="motoboy-profile">
          <div class="profile-row">
            <div class="profile-avatar">${name[0]}</div>
            <div>
              <h2>${name}</h2>
              <p class="muted">Motoboy parceiro • Honda Biz 2022</p>
              <span class="status-chip">Online para entregas</span>
            </div>
          </div>
          <div class="profile-cards">
            <div class="profile-card"><strong>Última viagem</strong><p>12 min atrás • Bairro Santo Antônio</p></div>
            <div class="profile-card"><strong>Avaliação</strong><p>4.9/5 ⭐</p></div>
            <div class="profile-card"><strong>Entregas hoje</strong><p>${getOrdersForMotoboy().length}</p></div>
            <div class="profile-card"><strong>Tempo médio</strong><p>22 min por entrega</p></div>
          </div>
          <div class="notice">Use o painel para gerenciar pedidos e o mapa ilustrativo para traçar rotas rápidas.</div>
          <button class="btn secondary" id="motoboyLogout">Sair</button>
        </section>`;
      $("#motoboyLogout").onclick = () => {
        setStore("motoboyAuth", false);
        draw();
      };
      return;
    }
    if (tab === "map") {
      c.innerHTML = `
        <div class="map-card">
          <div class="map-overlay">
            <div>
              <h2>Rota da entrega</h2>
              <p>Mapa ilustrativo com pontos de pickup e entrega.</p>
            </div>
            <div class="map-point">Ponto de partida • Cozinha Havanah's</div>
          </div>
        </div>`;
      return;
    }
    const pedidos = getOrdersForMotoboy();
    c.innerHTML = pedidos.length
      ? pedidos
          .map((o) => {
            const [bg] = statusStyle(o.status);
            const proximaAcao =
              o.status === "Pronto"
                ? `<button class="btn" data-advance="${o.id}">🏍️ Saiu para entrega</button>`
                : o.status === "Saiu para entrega"
                  ? `<button class="btn green" data-advance="${o.id}">✅ Marcar como entregue</button>`
                  : "";
            return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>${o.id}</b><p class="muted">${o.cliente}</p></div><span class="badge" style="background:${bg}33;color:${bg}">${o.status}</span></div><p style="margin:12px 0 4px">${o.endereco}</p><p class="muted" style="font-size:13px">${o.itens.join(", ")}</p><div class="actions">${proximaAcao}</div></div>`;
          })
          .join("")
      : '<div class="card" style="text-align:center;color:#888">Nenhuma entrega disponível agora 🏍️</div>';
    $$('[data-advance]').forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.advance;
          const orders = getOrders();
          const o = orders.find((x) => x.id === id);
          if (!o) return;
          const next = o.status === "Pronto" ? "Saiu para entrega" : "Entregue";
          updateOrderStatus(id, next);
          toast(
            next === "Entregue"
              ? `${id} entregue com sucesso!`
              : `${id} saiu para entrega.`,
          );
          draw();
        }),
    );
  }
  $$(".bottom-nav button").forEach(
    (b) =>
      (b.onclick = () => {
        tab = b.dataset.tab;
        $$(".bottom-nav button").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        draw();
      }),
  );
  draw();
  window.addEventListener("store:update", (e) => {
    if (e.detail.key === "orders" && tab === "list") draw();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  navActive();
  (
    ({
      home: initHome,
      cardapio: initCardapio,
      cozinha: initCozinha,
      cadastro: initCadastro,
      portfolio: initPortfolio,
      gerente: initGerente,
      motoboy: initMotoboy,
    })[page] || (() => {})
  )();
});
