const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];

// Nabídka sad. Pořadí polí je název, cena v Kč, text do věty, třída obrázku, krátký název a popisek.
const kits = [
  ["Peněženka", 888, "peněženku", "wallet", "Peněženka", "Na první kapesné."],
  [
    "Peněženka a psaníčko",
    1588,
    "peněženku i psaníčko",
    "duo",
    "Oba doplňky",
    "S jejím jménem na psaníčku zdarma.",
  ],
  ["Psaníčko", 1188, "psaníčko", "purse", "Psaníčko", "S jejím jménem na psaníčku zdarma."],
];

// Hodnoty voucheru v Kč.
const voucherValues = [688, 1088, 1388];
const vouchers = voucherValues.map((price) => [
  "Voucher na workshop",
  price,
  null,
  "voucher",
  "Voucher",
  "Workshop s designérkou si vybere sama.",
]);
const products = [...kits, ...vouchers];
const isVoucher = (k) => k >= kits.length;
// Výchozí sada podle odkazu (?sada=penezenka / psanicko / balicek)
const startKit = Math.max(0, ["penezenka", "balicek", "psanicko"].indexOf(new URLSearchParams(location.search).get("sada")));
// Napojení na skutečný košík e-shopu (stejný záznam jako objednavka.html).
const CART_KEY = "makeful-christmas-cart-2026";
const VARIANTS = ["penezenka", "balicek", "psanicko", "voucher488", "voucher888", "voucher"];
const SHOP_MATS = ["Mění barvu na dotek", "Klasická černá"];
// Vyprodané materiály: zůstanou vidět, ale nejdou vybrat
const SOLD_OUT = [false, true];
const okMat = (m) => (m >= 0 && !SOLD_OUT[m] ? m : 0);
let otherItems = [];
function loadCart() {
  let raw = [];
  try {
    raw = JSON.parse(localStorage.getItem(CART_KEY) || sessionStorage.getItem(CART_KEY) || "[]");
  } catch {}
  if (!Array.isArray(raw)) raw = [];
  otherItems = raw.filter((i) => i && !VARIANTS.includes(i.variant));
  return raw
    .filter((i) => i && VARIANTS.includes(i.variant))
    .map((i) => ({
      id: i.id,
      k: VARIANTS.indexOf(i.variant),
      count: Number.isInteger(i.qty) && i.qty > 0 ? i.qty : 1,
      mats: [okMat(SHOP_MATS.indexOf(i.wallet)), okMat(SHOP_MATS.indexOf(i.clutch))],
      name: typeof i.clutchName === "string" ? i.clutchName : "",
    }));
}
function saveCart() {
  const list = cart.map((x) => ({
    id: x.id || "item-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2),
    variant: VARIANTS[x.k],
    qty: x.count,
    wallet: SHOP_MATS[(x.mats || [0, 0])[0]] || SHOP_MATS[0],
    clutch: SHOP_MATS[(x.mats || [0, 0])[1]] || SHOP_MATS[0],
    clutchName: x.k === 1 || x.k === 2 ? x.name || "" : "",
  }));
  cart.forEach((x, i) => (x.id = list[i].id));
  try {
    localStorage.setItem(CART_KEY, JSON.stringify([...list, ...otherItems]));
  } catch {}
}
function track(event, k, count) {
  const price = products[k][1];
  (window.dataLayer = window.dataLayer || []).push({ ecommerce: null });
  window.dataLayer.push({
    event,
    ecommerce: {
      currency: "CZK",
      value: price * count,
      items: [{ item_id: VARIANTS[k], item_name: products[k][0], price, quantity: count }],
    },
  });
}
let kit = 1,
  slide = 0,
  mats = [0, 0],
  engraving = "",
  cart = loadCart(),
  draft = 1,
  edit = -1,
  view = "";
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " Kč";
const pick = (el, n) => [...el.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));

// Galerie a výběr sady v úvodu.
const photo = (i = 0) => {
  slide = (i + 3) % 3;
  $("#shot").className = "art " + [kits[kit][3], kits[kit][3] + "-hand", "box"][slide];
  $("#shot").setAttribute(
    "aria-label",
    [kits[kit][0], kits[kit][0] + " v ruce", "Dárková krabička s knížkou"][slide],
  );
  pick($(".dots"), slide);
};
const select = (n) => {
  kit = n;
  pick($(".hero .switch"), n);
  photo();
  const gift = ["peněženky", "peněženky a psaníčka", "psaníčka"][n];
  $("#title").textContent = "Vzdělávací sada na výrobu " + gift;
  document.title = "Makeful – " + $("#title").textContent;
  const product = kits[n][2];
  $("#made").textContent = product;
  $("#weave").textContent = "Jak se z plochých dílků stane " + (n === 2 ? "psaníčko" : "peněženka") + "?";
  if ($(".sample")) $(".sample").className = "sample square " + (n ? "purse" : "wallet");
  if ($(".heat")) $(".heat").className = "heat square " + (n ? "purse" : "wallet");
  if ($("#boxmade")) $("#boxmade").textContent = ["peněženku", "peněženku i psaníčko", "psaníčko"][n];
  if ($("#boxname")) $("#boxname").hidden = n === 0;
  $("#thumb").className = "mini " + kits[n][3];
  $("#barTitle").textContent = kits[n][4];
  all(".price").forEach((el) => (el.textContent = money(kits[n][1])));
  renderAlternatives(n);
};
select(new URLSearchParams(location.search).get("sada") ? startKit : 1);
badge();
all(".hero [data-s]").forEach((b, i) => (b.onclick = () => select(i)));
all(".dots button").forEach((b, i) => (b.onclick = () => photo(i)));
let startX,
  swipe = false;
$("#slide").onclick = () => {
  if (!swipe) photo(slide + 1);
  swipe = false;
};
$("#slide").onpointerdown = (e) => {
  startX = e.clientX;
  swipe = false;
  e.currentTarget.setPointerCapture(e.pointerId);
};
$("#slide").onpointerup = (e) => {
  if (Math.abs(e.clientX - startX) > 35) {
    swipe = true;
    photo(slide + (e.clientX < startX ? 1 : -1));
  }
};
const demo = $(".demo");
let heatTimer;
function warm(e) {
  const r = demo.getBoundingClientRect();
  demo.style.setProperty("--x", e.clientX - r.left + "px");
  demo.style.setProperty("--y", e.clientY - r.top + "px");
  demo.classList.add("active");
  clearTimeout(heatTimer);
  heatTimer = setTimeout(() => demo.classList.remove("active"), 1450);
}
if (demo) {
  demo.onpointermove = warm;
  demo.onpointerdown = warm;
}
const dialog = $("#drawer"),
  panel = $("#panel");
const esc = (t) =>
  t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const colors = ["Na dotek", "Černá"],
  full = ["Mění barvu na dotek", "Černá"],
  EXAMPLE_MODES = [0, 2];
const parts = (k) => (k === 1 ? [0, 1] : [k === 0 ? 0 : 1]);
const label = ["Peněženka", "Psaníčko"];
function layer(title, html, keep = false) {
  $("#dialogtitle").textContent = title;
  panel.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  if (!keep) dialog.scrollTop = 0;
}
function productImage(k, mini = false) {
  const [name, , , pic] = products[k];
  const cls = mini ? "mini" : "art";
  if (!isVoucher(k))
    return '<span class="' + cls + " " + pic + '" role="img" aria-label="' + name + '"></span>';
  return (
    '<span class="' +
    cls +
    ' voucher"><img src="assets/photos/voucher-ruzovy.webp" alt="3D tištěný voucher Makeful" loading="lazy"><span class="voucherFallback" hidden><img alt="Makeful" src="assets/logo.png"><b>Voucher</b></span></span>'
  );
}
document.addEventListener(
  "error",
  (e) => {
    if (e.target.matches?.(".voucher>img")) {
      e.target.hidden = true;
      e.target.nextElementSibling.hidden = false;
    }
  },
  true,
);

// Volba hodnoty voucheru na workshop.
function voucherForm() {
  view = "voucher";
  layer(
    "Voucher na workshop",
    productImage(draft) +
      "<p>Darujte jí čas s designérkou. Téma i termín si vybere sama. Na workshop může přijít do pražského studia nebo se připojit online.</p>" +
      "<p>3D tištěný voucher mění barvu na dotek a platí celý rok.</p>" +
      '<fieldset><legend>Hodnota voucheru</legend><div class="modes amounts">' +
      voucherValues
        .map(
          (value, i) =>
            '<button data-amount="' +
            i +
            '" aria-pressed="' +
            (draft === kits.length + i) +
            '">' +
            money(value) +
            "</button>",
        )
        .join("") +
      "</div></fieldset>" +
      '<div class="cost"><strong id="voucherPrice">' +
      money(products[draft][1]) +
      '</strong><span>Doprava zdarma</span></div><button class="primary" data-save>' +
      (edit < 0 ? "DAROVAT VOUCHER" : "Uložit změny") +
      "</button>",
  );
}

// Výběr materiálu a jména na psaníčko.
function form(keep = false) {
  view = "choose";
  layer(
    "Vyberte jí materiál",
    '<div class="switch">' +
      $(".hero .switch").innerHTML +
      "</div>" +
      parts(draft)
        .map(
          (j) =>
            "<fieldset><legend>" +
            label[j] +
            '</legend><div class="modes">' +
            colors
              .map(
                (c, m) =>
                  '<button data-j="' +
                  j +
                  '" data-m="' +
                  m +
                  '" aria-pressed="' +
                  (mats[j] === m) +
                  '"' +
                  (SOLD_OUT[m] ? ' class="soldout" aria-disabled="true"' : "") +
                  "><i></i>" +
                  c +
                  "</button>",
              )
              .join("") +
            '</div><p class="soldmsg" role="status" hidden>Bohužel vyprodáno</p></fieldset>',
        )
        .join("") +
      (draft
        ? '<label>Jak se jmenuje vaše designérka?<input autocomplete="off" placeholder="Například Sofie" value="' +
          esc(engraving) +
          '"></label><p>S jejím jménem na psaníčku zdarma. Pole můžete nechat prázdné.</p>'
        : "") +
      '<div class="cost"><strong>' +
      money(kits[draft][1]) +
      '</strong><span>Doprava zdarma</span></div><button class="primary" data-save>' +
      (edit < 0 ? "DAROVAT MAKEFUL – " + money(kits[draft][1]) : "Uložit změny") +
      "</button>",
    keep,
  );
  pick($("#panel .switch"), draft);
  if ($("#panel input")) $("#panel input").oninput = (e) => (engraving = e.target.value);
}
function choose(n = kit, index = -1) {
  edit = index;
  draft = n;
  let item = cart[index];
  mats = item?.mats ? [...item.mats] : [0, 0];
  engraving = item?.name || "";
  if (isVoucher(n)) voucherForm();
  else form();
}
function badge() {
  let count = cart.reduce((a, b) => a + b.count, 0);
  $("#bagButton").hidden = !count;
  $("#badge").hidden = !count;
  $("#badge").textContent = count;
}

// Košík: ukládá se do stejného košíku jako objednávka, pokračuje se na objednavka.html.
function cartView(review = false) {
  view = review ? "review" : "cart";
  saveCart();
  badge();
  if (!cart.length)
    return layer(
      "Košík",
      '<p>Košík je zatím prázdný.</p><br><button class="primary" data-open="choose">Vybrat sadu</button>',
    );
  const total = cart.reduce((a, x) => a + products[x.k][1] * x.count, 0);
  layer(
    review ? "Shrnutí objednávky" : "Váš košík",
    cart
      .map(
        ({ k, mats, name, count }, i) =>
          '<div class="lineItem"><div class="itemMain">' +
          productImage(k, true) +
          "<div><strong>" +
          products[k][0] +
          "</strong><p>" +
          (isVoucher(k)
            ? "Platí 1 rok · Praha nebo online"
            : parts(k)
                .map((j) => label[j] + " · " + full[mats[j]])
                .join("<br>") + (k && name ? "<br>Jméno · " + esc(name) : "")) +
          "</p><strong>" +
          count +
          " × " +
          money(products[k][1]) +
          "</strong></div></div>" +
          (!review
            ? '<div class="qty"><button data-sub="' +
              i +
              '" aria-label="Ubrat">−</button>' +
              count +
              '<button data-plus="' +
              i +
              '" aria-label="Přidat">+</button><button class="link" data-edit="' +
              i +
              '">Upravit</button><button class="link" data-remove="' +
              i +
              '">Odebrat</button></div>'
            : "") +
          "</div>",
      )
      .join("") +
      '<div class="cost"><strong>' +
      money(total) +
      "</strong><span>Doprava zdarma</span></div>" +
      '<a class="primary checkout" href="objednavka.html">Pokračovat k objednávce</a>' +
      '<button class="link sublink" data-dismiss>Pokračovat ve výběru</button>',
  );
}

// Alternativy k aktuální sadě a voucher.
function renderAlternatives(selected) {
  const choices = [...kits.keys()].filter((k) => k !== selected);
  choices.push(kits.length);
  $("#options").innerHTML = choices
    .map((k) => {
      const [, price, , , title, copy] = products[k];
      const cta = (isVoucher(k) ? "Vybrat od " : "Vybrat za ") + money(price);
      return (
        '<article class="tile"><div class="pic">' +
        productImage(k) +
        "</div><h3>" +
        title +
        "</h3><p>" +
        copy +
        '</p><button data-kit="' +
        k +
        '">' +
        cta +
        "</button></article>"
      );
    })
    .join("") +
    // Obojí + voucher: vede na kartu nabídky, kde jde rovnou koupit
    '<article class="tile"><div class="pic"><span class="art combo" role="img" aria-label="Peněženka, psaníčko a voucher"></span></div><h3>Obojí + voucher</h3><p>Oba doplňky a voucher na workshop s designérkou.</p><a class="tileLink" href="kviz.html?nabidka=combo">Vybrat za ' +
    money(2338) +
    "</a></article>";
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("button,a");
  if (!b) return;
  let d = b.dataset;
  if (b.matches(".x,[data-dismiss],#panel a")) {
    dialog.close();
    return;
  }
  if (d.open === "menu")
    layer(
      "Makeful",
      '<a href="#sady">Vzdělávací sady</a>' +
        $("nav").innerHTML +
        '<a href="#vyber">Vybrat dárek</a><a href="#onas">Naše mise</a><a href="mailto:hello@make-ful.com">Napište nám</a>',
    );
  if (d.info === "how")
    layer(
      "Jak se dílky proplétají?",
      '<div class="square work" role="img" aria-label="Proplétání pružných dílků"></div><p>Všechny květinky už jsme vytiskly. Podle návodu je prsty proplete jednu s druhou, až z nich vznikne ohebná látka.</p><p>Tu vytvaruje a připevní zapínání. Obejde se bez nůžek, šití i lepidla.</p><button class="primary" data-open="choose">CHCI JÍ UDĚLAT RADOST</button>',
    );
  if (d.info === "materials") showMaterials();
  if (d.info === "box")
    layer(
      "Co je v krabičce?",
      '<div class="square box" role="img" aria-label="Knížka a dílky v dárkové sadě"></div><ul><li>Pružné květinky na ' +
        ["peněženku", "peněženku i psaníčko", "psaníčko"][kit] +
        "</li><li>Návod, zapínání a náhradní dílky</li><li>Knížka o budoucnosti módy s 8 úkoly</li><li>5 vzorků 3D tištěných látek</li></ul>" +
        (kit ? "<p>S jejím jménem na psaníčku zdarma.</p>" : "") +
        '<button class="primary" data-open="choose">CHCI JÍ UDĚLAT RADOST</button>',
    );
  if (d.open === "cart") cartView();
  if (d.open === "choose") choose();
  if ("kit" in d) choose(+d.kit);
  if ("amount" in d) {
    draft = kits.length + +d.amount;
    pick(b.parentElement, +d.amount);
    $("#voucherPrice").textContent = money(products[draft][1]);
  }
  if ("s" in d && panel.contains(b)) {
    draft = +d.s;
    form(true);
  }
  if ("m" in d) {
    if (SOLD_OUT[+d.m]) {
      const msg = b.closest("fieldset")?.querySelector(".soldmsg");
      if (msg) msg.hidden = false;
      return;
    }
    b.closest("fieldset")?.querySelector(".soldmsg")?.setAttribute("hidden", "");
    mats[+d.j] = +d.m;
    pick(b.parentElement, +d.m);
  }
  if ("save" in d) {
    let entry = { k: draft, count: cart[edit]?.count || 1 };
    if (!isVoucher(draft)) {
      entry.mats = [...mats];
      entry.name = draft ? engraving.trim() : "";
    }
    if (edit < 0) {
      cart.push(entry);
      track("add_to_cart", draft, 1);
    } else {
      entry.id = cart[edit].id;
      cart[edit] = entry;
    }
    if (!isVoucher(draft)) select(draft);
    cartView();
  }
  if ("remove" in d) {
    cart.splice(+d.remove, 1);
    cartView();
  }
  if ("plus" in d) {
    cart[+d.plus].count++;
    track("add_to_cart", cart[+d.plus].k, 1);
    cartView();
  }
  if ("sub" in d) {
    if (--cart[+d.sub].count === 0) cart.splice(+d.sub, 1);
    cartView();
  }
  if ("edit" in d) choose(cart[+d.edit].k, +d.edit);
  if ("review" in d) cartView(true);
});
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
const more = $("#more"),
  extra = $("#extra");
if (more) more.onclick = () => {
  extra.hidden = !extra.hidden;
  more.textContent = extra.hidden ? "Zobrazit vše" : "Zobrazit méně";
  more.setAttribute("aria-expanded", String(!extra.hidden));
  if (extra.hidden) more.scrollIntoView({ block: "nearest" });
};

// Posuvné karty s články a reportážemi.
const pressTrack = $("#pressTrack");
const sources = all(".storycard");
const controls = all(".pressnav button");
let currentSource = 1;
function highlight(i) {
  currentSource = i;
  controls.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
}
function centre(i, smooth = true) {
  i = Math.min(sources.length - 1, Math.max(0, i));
  const el = sources[i];
  const left = el.offsetLeft - (pressTrack.clientWidth - el.offsetWidth) / 2;
  pressTrack.scrollTo({
    left,
    behavior:
      smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant",
  });
  highlight(i);
}
controls.forEach((b, i) => (b.onclick = () => centre(i)));
pressTrack.onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    centre(currentSource + (e.key === "ArrowRight" ? 1 : -1));
  }
};
pressTrack.onscroll = () => {
  const mid = pressTrack.scrollLeft + pressTrack.clientWidth / 2;
  let closest = Infinity,
    at = 0;
  sources.forEach((el, i) => {
    const distance = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
    if (distance < closest) {
      at = i;
      closest = distance;
    }
  });
  if (at !== currentSource) highlight(at);
};
centre(1, false);
window.addEventListener("resize", () => centre(currentSource, false));

// Texty a ukázky vlastností materiálů.
const descriptions = [
  [
    "Barva reaguje na teplo",
    "Tam, kde se prsty dotknou oranžových dílků, se objeví žlutá. Jakmile materiál vychladne, stopa zmizí.",
  ],
  [
    "",
    "",
  ],
  [
    "Černá dá vyniknout vzoru",
    "Na černém podkladu krásně vynikne, jak se květinky proplétají. Odstín zůstává stejný i po doteku.",
  ],
];
function showMaterials() {
  const preview = kit ? "purse" : "wallet";
  layer(
    "Jak fungují chytré materiály?",
    '<div id="examples" data-mode="0"><div class="demo"><span class="sample square ' +
      preview +
      '"></span><span class="heat square ' +
      preview +
      '"></span></div></div><div class="modes" role="group" aria-label="Ukázky materiálů">' +
      colors.map((c) => "<button><i></i>" + c + "</button>").join("") +
      '</div><h3 id="why"></h3><p id="explain"></p><button class="primary" data-open="choose">CHCI JÍ UDĚLAT RADOST</button>',
  );
  const stage = $("#examples"),
    previewImage = $("#examples .demo");
  let timer;
  function switchExample(i) {
    pick($("#panel .modes"), i);
    stage.dataset.mode = EXAMPLE_MODES[i];
    previewImage.classList.remove("active");
    $("#why").textContent = descriptions[EXAMPLE_MODES[i]][0];
    $("#explain").textContent = descriptions[EXAMPLE_MODES[i]][1];
  }
  all("#panel .modes button").forEach((btn, i) => (btn.onclick = () => switchExample(i)));
  previewImage.onpointerdown = previewImage.onpointermove = (e) => {
    if (stage.dataset.mode !== "0") return;
    const r = previewImage.getBoundingClientRect();
    previewImage.style.setProperty("--x", e.clientX - r.left + "px");
    previewImage.style.setProperty("--y", e.clientY - r.top + "px");
    previewImage.classList.add("active");
    clearTimeout(timer);
    timer = setTimeout(() => previewImage.classList.remove("active"), 1450);
  };
  switchExample(0);
}

// Videa: přehrávají se jen ve chvíli, kdy jsou vidět
(() => {
  const vids = all("main video");
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const v = e.target;
        if (e.isIntersecting) {
          v.preload = "auto";
          const p = v.play();
          if (p && p.catch) p.catch(() => {});
        } else v.pause();
      }),
    { threshold: 0.35 },
  );
  vids.forEach((v) => {
    v.removeAttribute("autoplay");
    v.muted = true;
    io.observe(v);
  });
})();
