const WHATSAPP_PHONE = "79290779406";
const products = Array.isArray(window.NUTRILAB_PRODUCTS) ? window.NUTRILAB_PRODUCTS : [];

let state = {
  search: "",
  category: "all",
  brand: "all",
  price: "all",
  cart: loadCart()
};

const els = {
  productsGrid: document.getElementById("productsGrid"),
  resultCount: document.getElementById("resultCount"),
  searchInput: document.getElementById("searchInput"),
  categoryFilter: document.getElementById("categoryFilter"),
  brandFilter: document.getElementById("brandFilter"),
  priceFilter: document.getElementById("priceFilter"),
  categoryPills: document.getElementById("categoryPills"),
  cartCount: document.getElementById("cartCount"),
  openCartBtn: document.getElementById("openCartBtn"),
  heroCartBtn: document.getElementById("heroCartBtn"),
  closeCartBtn: document.getElementById("closeCartBtn"),
  cartDrawer: document.getElementById("cartDrawer"),
  cartItems: document.getElementById("cartItems"),
  cartTotal: document.getElementById("cartTotal"),
  checkoutBtn: document.getElementById("checkoutBtn"),
  productModal: document.getElementById("productModal"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  modalContent: document.getElementById("modalContent"),
  toast: document.getElementById("toast"),
  contactBtn: document.getElementById("contactBtn")
};

init();

function init() {
  fillFilters();
  renderPills();
  renderProducts();
  renderCart();

  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value.trim().toLowerCase();
    renderProducts();
  });

  els.categoryFilter.addEventListener("change", (e) => {
    state.category = e.target.value;
    renderPills();
    renderProducts();
  });

  els.brandFilter.addEventListener("change", (e) => {
    state.brand = e.target.value;
    renderProducts();
  });

  els.priceFilter.addEventListener("change", (e) => {
    state.price = e.target.value;
    renderProducts();
  });

  els.openCartBtn.addEventListener("click", openCart);
  els.heroCartBtn.addEventListener("click", openCart);
  els.closeCartBtn.addEventListener("click", closeCart);
  els.checkoutBtn.addEventListener("click", checkoutCart);

  els.cartDrawer.addEventListener("click", (e) => {
    if (e.target.classList.contains("drawer-bg")) closeCart();
  });

  els.closeModalBtn.addEventListener("click", closeModal);

  els.productModal.addEventListener("click", (e) => {
    if (e.target.classList.contains("modal-bg")) closeModal();
  });

  els.contactBtn.addEventListener("click", () => {
    openWhatsApp("Здравствуйте! Хочу уточнить по товарам NutriLab Health.");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeCart();
      closeModal();
    }
  });
}

function visibleProducts() {
  return products.filter(p => !p.hidden);
}

function fillFilters() {
  const categories = unique(visibleProducts().map(p => p.category).filter(Boolean));
  const brands = unique(visibleProducts().map(p => p.brand).filter(Boolean));

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    els.categoryFilter.appendChild(option);
  });

  brands.forEach(brand => {
    const option = document.createElement("option");
    option.value = brand;
    option.textContent = brand;
    els.brandFilter.appendChild(option);
  });
}

function renderPills() {
  const categories = ["all", ...unique(visibleProducts().map(p => p.category).filter(Boolean))];

  els.categoryPills.innerHTML = categories.map(category => {
    const label = category === "all" ? "Все" : category;
    const active = state.category === category ? "active" : "";
    return `<button class="pill ${active}" data-category="${escapeHtml(category)}" type="button">${escapeHtml(label)}</button>`;
  }).join("");

  els.categoryPills.querySelectorAll(".pill").forEach(btn => {
    btn.addEventListener("click", () => {
      state.category = btn.dataset.category;
      els.categoryFilter.value = state.category;
      renderPills();
      renderProducts();
    });
  });
}

function renderProducts() {
  const list = visibleProducts().filter(product => {
    const text = `${product.name} ${product.brand} ${product.category}`.toLowerCase();
    const searchOk = !state.search || text.includes(state.search);
    const categoryOk = state.category === "all" || product.category === state.category;
    const brandOk = state.brand === "all" || product.brand === state.brand;
    const priceOk = matchPrice(product.price, state.price);
    return searchOk && categoryOk && brandOk && priceOk;
  });

  els.resultCount.textContent = `${list.length} товар(а)`;

  if (!list.length) {
    els.productsGrid.innerHTML = `<div class="empty">Товары не найдены.</div>`;
    return;
  }

  els.productsGrid.innerHTML = list.map(productCard).join("");

  els.productsGrid.querySelectorAll("[data-open]").forEach(el => {
    el.addEventListener("click", () => openProduct(el.dataset.open));
  });

  els.productsGrid.querySelectorAll("[data-add]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.add, 1);
    });
  });

  els.productsGrid.querySelectorAll("[data-buy]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      buyNow(btn.dataset.buy);
    });
  });
}

function productCard(product) {
  return `
    <article class="product glass-soft" data-open="${escapeHtml(product.id)}">
      <div class="product-img">
        ${renderProductImage(product)}
      </div>

      <div class="product-body">
        <div class="badges">
          ${product.isPopular ? `<span>Популярное</span>` : ""}
          ${product.isNew ? `<span>Новинка</span>` : ""}
          ${product.isSale ? `<span>Акция</span>` : ""}
        </div>

        <p class="meta">${escapeHtml(product.brand)} · ${escapeHtml(product.category)}</p>
        <h3>${escapeHtml(product.name)}</h3>

        <div class="price">
          <b>${formatPrice(product.price)}</b>
          ${product.oldPrice ? `<span>${formatPrice(product.oldPrice)}</span>` : ""}
        </div>

        <div class="product-actions">
          <button class="btn ghost small" data-add="${escapeHtml(product.id)}" type="button">В корзину</button>
          <button class="btn primary small" data-buy="${escapeHtml(product.id)}" type="button">Купить</button>
        </div>
      </div>
    </article>
  `;
}

function renderProductImage(product) {
  if (product.images && product.images.length) {
    return `<img class="real-img" src="${escapeHtml(product.images[0])}" alt="${escapeHtml(product.name)}">`;
  }

  return `
    <div class="mock-pack">
      <img src="assets/logo.svg" alt="">
      <div>
        <span>${escapeHtml(product.brand)}</span>
        <b>${escapeHtml(shortName(product.name))}</b>
      </div>
    </div>
  `;
}

function openProduct(productId) {
  const product = findProduct(productId);
  if (!product) return;

  const info = [
    ["Описание", product.description],
    ["Состав", product.composition],
    ["Способ применения", product.usage],
    ["Противопоказания", product.contraindications],
    ["Страна производства", product.country],
    ["Форма выпуска", product.form]
  ];

  els.modalContent.innerHTML = `
    <div class="modal-layout">
      <div class="modal-left">
        <div class="modal-product-img">
          ${renderProductImage(product)}
        </div>
      </div>

      <div class="modal-right">
        <div class="label"><i></i> ${escapeHtml(product.brand)}</div>
        <h2>${escapeHtml(product.name)}</h2>

        <div class="modal-tags">
          <span>${escapeHtml(product.category)}</span>
          <span>${escapeHtml(product.id)}</span>
        </div>

        <div class="price big">
          <b>${formatPrice(product.price)}</b>
          ${product.oldPrice ? `<span>${formatPrice(product.oldPrice)}</span>` : ""}
        </div>

        <div class="modal-actions">
          <button class="btn ghost" id="modalAddBtn" type="button">В корзину</button>
          <button class="btn primary" id="modalBuyBtn" type="button">Купить</button>
        </div>

        <div class="details">
          ${info.map(([title, value]) => `
            <div class="detail">
              <b>${escapeHtml(title)}</b>
              <p>${escapeHtml(value || "Можно заполнить позже.")}</p>
            </div>
          `).join("")}

          <div class="detail warning">
            <b>Важно</b>
            <p>БАД. Не является лекарственным средством. Перед применением рекомендуется проконсультироваться со специалистом.</p>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("modalAddBtn").addEventListener("click", () => addToCart(product.id, 1));
  document.getElementById("modalBuyBtn").addEventListener("click", () => buyNow(product.id));

  els.productModal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  els.productModal.classList.remove("open");
  document.body.style.overflow = "";
}

function addToCart(productId, qty) {
  const product = findProduct(productId);
  if (!product) return;

  const existing = state.cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ id: productId, qty });
  }

  saveCart();
  renderCart();
  showToast("Добавлено в корзину");
}

function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
  els.cartCount.textContent = count;
  els.cartTotal.textContent = formatPrice(cartTotal());

  if (!state.cart.length) {
    els.cartItems.innerHTML = `
      <div class="cart-empty">
        <img src="assets/logo.svg" alt="">
        <b>Корзина пустая</b>
        <span>Добавьте товары из каталога.</span>
      </div>
    `;
    return;
  }

  els.cartItems.innerHTML = state.cart.map(item => {
    const product = findProduct(item.id);
    if (!product) return "";

    return `
      <div class="cart-item glass-soft">
        <div class="cart-main">
          <div class="cart-image">${renderProductImage(product)}</div>
          <div>
            <h3>${escapeHtml(product.name)}</h3>
            <p>${escapeHtml(product.brand)} · ${escapeHtml(product.id)}</p>
            <b>${formatPrice(product.price * item.qty)}</b>
          </div>
        </div>

        <div class="cart-controls">
          <div class="qty">
            <button data-minus="${escapeHtml(item.id)}" type="button">−</button>
            <span>${item.qty}</span>
            <button data-plus="${escapeHtml(item.id)}" type="button">+</button>
          </div>
          <button class="remove" data-remove="${escapeHtml(item.id)}" type="button">Удалить</button>
        </div>
      </div>
    `;
  }).join("");

  els.cartItems.querySelectorAll("[data-minus]").forEach(btn => {
    btn.addEventListener("click", () => changeQty(btn.dataset.minus, -1));
  });

  els.cartItems.querySelectorAll("[data-plus]").forEach(btn => {
    btn.addEventListener("click", () => changeQty(btn.dataset.plus, 1));
  });

  els.cartItems.querySelectorAll("[data-remove]").forEach(btn => {
    btn.addEventListener("click", () => removeFromCart(btn.dataset.remove));
  });
}

function changeQty(productId, delta) {
  const item = state.cart.find(i => i.id === productId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.id !== productId);
  }

  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter(i => i.id !== productId);
  saveCart();
  renderCart();
}

function buyNow(productId) {
  const product = findProduct(productId);
  if (!product) return;

  const message = [
    "Здравствуйте! Хочу оформить заказ в NutriLab Health:",
    "",
    `1. ${product.name} [${product.id}] — 1 шт × ${formatPrice(product.price)} = ${formatPrice(product.price)}`,
    "",
    `Итого: ${formatPrice(product.price)}`
  ].join("\n");

  openWhatsApp(message);
}

function checkoutCart() {
  if (!state.cart.length) {
    showToast("Корзина пустая");
    return;
  }

  const lines = state.cart.map((item, index) => {
    const product = findProduct(item.id);
    return `${index + 1}. ${product.name} [${product.id}] — ${item.qty} шт × ${formatPrice(product.price)} = ${formatPrice(product.price * item.qty)}`;
  });

  const message = [
    "Здравствуйте! Хочу оформить заказ в NutriLab Health:",
    "",
    ...lines,
    "",
    `Итого: ${formatPrice(cartTotal())}`
  ].join("\n");

  openWhatsApp(message);
}

function openWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
}

function openCart() {
  els.cartDrawer.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeCart() {
  els.cartDrawer.classList.remove("open");
  document.body.style.overflow = "";
}

function cartTotal() {
  return state.cart.reduce((sum, item) => {
    const product = findProduct(item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

function findProduct(id) {
  return products.find(p => p.id === id);
}

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem("nutrilab_cart_final")) || [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem("nutrilab_cart_final", JSON.stringify(state.cart));
}

function matchPrice(price, range) {
  if (range === "all") return true;
  const [min, max] = range.split("-").map(Number);
  return price >= min && price <= max;
}

function unique(arr) {
  return [...new Set(arr)];
}

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString("ru-RU")} ₽`;
}

function shortName(value) {
  return String(value).split(" ").slice(0, 3).join(" ");
}

function showToast(text) {
  els.toast.textContent = text;
  els.toast.classList.add("show");
  setTimeout(() => els.toast.classList.remove("show"), 1600);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
