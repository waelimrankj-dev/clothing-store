/* =========================================================
   منطق الموقع — لا تحتاج تعديل هذا الملف عادةً
   البيانات (المنتجات ومعلومات المحل) في مجلد data
   ويتم تعديلها من لوحة التحكم: /admin
   ========================================================= */

// الأقسام (إذا أضفت قسماً هنا أضفه أيضاً في admin/config.yml)
const CATEGORIES = [
  { id: "men",   name: "رجالي", icon: "👔" },
  { id: "women", name: "نسائي", icon: "👗" },
  { id: "kids",  name: "أطفال", icon: "🧸" },
  { id: "shoes", name: "أحذية", icon: "👟" },
];

// ألوان الصور المؤقتة حسب القسم
const PLACEHOLDER_COLORS = {
  men: ["#2b5876", "#4e4376"],
  women: ["#b24592", "#f15f79"],
  kids: ["#f7971e", "#ffd200"],
  shoes: ["#11998e", "#38ef7d"],
};

const $ = (id) => document.getElementById(id);
let STORE = {};
let PRODUCTS = [];
let activeCategory = "all";
let current = null; // المنتج المفتوح في النافذة
let selection = { size: null, color: null, qty: 1 };

// ---------- أدوات مساعدة ----------
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function waLink(message) {
  return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(message)}`;
}

function formatPrice(p) {
  const old = p.oldPrice > p.price ? `<del>${p.oldPrice} ${esc(STORE.currency)}</del>` : "";
  return `${p.price} ${esc(STORE.currency)} ${old}`;
}

function imageHTML(p, src = p.image) {
  const [c1, c2] = PLACEHOLDER_COLORS[p.category] || ["#888", "#555"];
  const icon = (CATEGORIES.find((c) => c.id === p.category) || {}).icon || "👕";
  const placeholder = `<div class="placeholder" style="background:linear-gradient(135deg,${c1},${c2})">${icon}<small>${esc(p.name)}</small></div>`;
  if (!src) return placeholder;
  // إذا فشل تحميل الصورة تظهر الصورة المؤقتة
  return `<img src="${esc(src)}" alt="${esc(p.name)}" loading="lazy"
    onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc(placeholder)}">`;
}

function cardHTML(p) {
  const discount = p.oldPrice > p.price ? `<span class="badge">-${Math.round((1 - p.price / p.oldPrice) * 100)}%</span>` : "";
  return `
    <article class="card" data-id="${p.id}">
      ${discount}
      <div class="card-img">${imageHTML(p)}</div>
      <div class="card-body">
        <h3>${esc(p.name)}</h3>
        <div class="price">${formatPrice(p)}</div>
        <button class="btn btn-outline-dark">عرض التفاصيل</button>
      </div>
    </article>`;
}

// ---------- معلومات المحل ----------
function fillStoreInfo() {
  document.title = `${STORE.name} | نابلس`;
  $("storeName").textContent = STORE.name;
  $("heroTitle").textContent = STORE.name;
  $("heroSlogan").textContent = STORE.slogan;
  $("footerName").textContent = STORE.name;
  $("storeAddress").textContent = STORE.address;
  $("storeHours").textContent = STORE.hours;
  $("storePhone").textContent = STORE.phone;
  $("year").textContent = new Date().getFullYear();
  $("igLink").href = STORE.instagram || "#";
  $("fbLink").href = STORE.facebook || "#";
  $("map").src = `https://maps.google.com/maps?q=${encodeURIComponent(STORE.mapQuery || "Nablus")}&z=15&output=embed`;

  const general = waLink(`مرحباً ${STORE.name}، عندي استفسار 👋`);
  ["whatsappFloat", "heroWhatsapp", "waLink"].forEach((id) => {
    $(id).href = general;
    $(id).target = "_blank";
    $(id).rel = "noopener";
  });
}

// ---------- الأقسام والفلترة ----------
function renderCategories() {
  // إظهار الأقسام التي فيها منتجات فقط
  const used = new Set(PRODUCTS.map((p) => p.category));
  const cats = CATEGORIES.filter((c) => used.has(c.id));
  $("categories").innerHTML = cats.map(
    (c) => `<div class="category" data-cat="${c.id}"><span>${c.icon}</span><h3>${c.name}</h3></div>`
  ).join("");

  $("filters").innerHTML =
    `<button class="filter active" data-cat="all">الكل</button>` +
    cats.map((c) => `<button class="filter" data-cat="${c.id}">${c.name}</button>`).join("");

  $("categories").addEventListener("click", (e) => {
    const el = e.target.closest(".category");
    if (!el) return;
    setCategory(el.dataset.cat);
    $("products").scrollIntoView({ behavior: "smooth" });
  });

  $("filters").addEventListener("click", (e) => {
    const el = e.target.closest(".filter");
    if (el) setCategory(el.dataset.cat);
  });
}

function setCategory(cat) {
  activeCategory = cat;
  document.querySelectorAll(".filter").forEach((b) => b.classList.toggle("active", b.dataset.cat === cat));
  renderProducts();
}

// ---------- المنتجات ----------
function renderFeatured() {
  $("featuredGrid").innerHTML = PRODUCTS.filter((p) => p.featured).map(cardHTML).join("");
}

function renderProducts() {
  const q = $("searchInput").value.trim().toLowerCase();
  const list = PRODUCTS.filter(
    (p) =>
      (activeCategory === "all" || p.category === activeCategory) &&
      (!q || p.name.toLowerCase().includes(q) || (p.desc || "").toLowerCase().includes(q))
  );
  $("productsGrid").innerHTML = list.map(cardHTML).join("");
  $("emptyMsg").hidden = list.length > 0;
}

// ---------- نافذة المنتج ----------
function openModal(id) {
  current = PRODUCTS[Number(id)];
  if (!current) return;
  selection = {
    size: current.sizes.length === 1 ? current.sizes[0] : null,
    color: current.colors.length === 1 ? current.colors[0].name : null,
    qty: 1,
  };

  $("modalImg").innerHTML = imageHTML(current);
  $("modalName").textContent = current.name;
  $("modalPrice").innerHTML = formatPrice(current);
  $("modalDesc").textContent = current.desc || "";
  $("modalSizes").innerHTML = current.sizes.map((s) => `<button class="option" data-type="size" data-val="${esc(s)}">${esc(s)}</button>`).join("");
  $("modalColors").innerHTML = current.colors.map((c) => `<button class="option" data-type="color" data-val="${esc(c.name)}">${esc(c.name)}</button>`).join("");
  $("qtyValue").textContent = 1;
  $("modalWarn").hidden = true;
  markSelected();

  $("modal").hidden = false;
  document.body.style.overflow = "hidden";
}

function closeModal() {
  $("modal").hidden = true;
  document.body.style.overflow = "";
}

function markSelected() {
  document.querySelectorAll(".modal .option").forEach((b) => {
    b.classList.toggle("selected", selection[b.dataset.type] === b.dataset.val);
  });
}

function sendOrder() {
  if ((current.sizes.length && !selection.size) || (current.colors.length && !selection.color)) {
    $("modalWarn").hidden = false;
    return;
  }
  const total = current.price * selection.qty;
  const msg =
    `مرحباً ${STORE.name} 👋\n` +
    `أريد طلب المنتج التالي:\n\n` +
    `🛍️ المنتج: ${current.name}\n` +
    (current.code ? `🔖 الكود: ${current.code}\n` : "") +
    (selection.size ? `📏 المقاس: ${selection.size}\n` : "") +
    (selection.color ? `🎨 اللون: ${selection.color}\n` : "") +
    `🔢 الكمية: ${selection.qty}\n` +
    `💰 المجموع: ${total} ${STORE.currency}`;
  window.open(waLink(msg), "_blank");
}

// ---------- الأحداث ----------
function bindEvents() {
  // فتح المنتج عند الضغط على البطاقة
  document.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (card) openModal(card.dataset.id);
  });

  $("searchInput").addEventListener("input", renderProducts);

  $("modalClose").addEventListener("click", closeModal);
  $("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  document.querySelector(".modal-body").addEventListener("click", (e) => {
    const opt = e.target.closest(".option");
    if (!opt) return;
    selection[opt.dataset.type] = opt.dataset.val;
    $("modalWarn").hidden = true;
    markSelected();
    // تغيير الصورة حسب اللون المختار
    if (opt.dataset.type === "color") {
      const color = current.colors.find((c) => c.name === opt.dataset.val);
      if (color && color.image) $("modalImg").innerHTML = imageHTML(current, color.image);
    }
  });

  $("qtyPlus").addEventListener("click", () => { selection.qty++; $("qtyValue").textContent = selection.qty; });
  $("qtyMinus").addEventListener("click", () => { if (selection.qty > 1) selection.qty--; $("qtyValue").textContent = selection.qty; });
  $("orderBtn").addEventListener("click", sendOrder);

  // قائمة الجوال
  $("menuToggle").addEventListener("click", () => $("nav").classList.toggle("open"));
  $("nav").addEventListener("click", (e) => { if (e.target.tagName === "A") $("nav").classList.remove("open"); });
}

// ---------- تحميل البيانات والتشغيل ----------
async function loadData() {
  const get = (url) => fetch(url, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(url); return r.json(); });
  const [store, data] = await Promise.all([get("data/store.json"), get("data/products.json")]);
  STORE = store;
  // تنظيف البيانات القادمة من لوحة التحكم وإعطاء كل منتج رقماً
  PRODUCTS = (data.products || []).map((p, i) => ({
    ...p,
    id: i,
    price: Number(p.price) || 0,
    oldPrice: Number(p.oldPrice) || 0,
    sizes: (p.sizes || []).map(String).filter(Boolean),
    colors: (p.colors || []).filter((c) => c && c.name),
  }));
}

loadData()
  .then(() => {
    fillStoreInfo();
    document.body.classList.remove("loading");
    renderCategories();
    renderFeatured();
    renderProducts();
    bindEvents();
  })
  .catch((err) => {
    console.error(err);
    document.body.classList.remove("loading");
    document.querySelector(".hero-inner").insertAdjacentHTML("beforeend",
      `<p style="background:#fff3;padding:10px;border-radius:8px;margin-top:16px">تعذّر تحميل المنتجات. إذا كنت تفتح الملف مباشرة من الكمبيوتر، شغّل الموقع عبر سيرفر محلي (انظر README).</p>`);
  });
