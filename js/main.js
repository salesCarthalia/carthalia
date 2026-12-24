(() => {
  "use strict";
  const C = window.CARTHALIA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ITEMS = ["b500", "b750"], MAX = 999;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: keep going */ } }
  };

  // English is read from the page itself, so the HTML stays the single source for it.
  const en = {};
  $$("[data-t]").forEach(e => { en[e.dataset.t] = e.textContent; });
  $$("[data-t-alt]").forEach(e => { en[e.dataset.tAlt] = e.alt; });
  const dict = { en, ...window.T };
  let lang = "en";
  const t = k => dict[lang][k] ?? en[k] ?? k;
  const ui = k => window.UI[lang][k];
  const price = id => typeof C.prices[id] === "number" ? C.prices[id] : null;
  const money = n => `${n.toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 3 })} ${C.currency}`;

  // ---- Order quantities
  const clean = n => Math.min(MAX, Math.max(0, Math.floor(Number(n)) || 0));
  let qty = {};
  try { qty = JSON.parse(store.get("carthalia-order")) || {}; } catch { /* ignore damaged data */ }
  ITEMS.forEach(id => { qty[id] = clean(qty[id]); });

  $$(".stepper").forEach(box => {
    const id = box.dataset.item;
    box.innerHTML = '<button type="button" class="add btn line-btn"></button><span class="ctl"><button type="button" class="dec">−</button><input inputmode="numeric" maxlength="3"><button type="button" class="inc">+</button></span>';
    const input = $("input", box);
    $(".add", box).onclick = () => { setQty(id, 1); input.focus(); };
    $(".inc", box).onclick = () => setQty(id, qty[id] + 1);
    $(".dec", box).onclick = () => { setQty(id, qty[id] - 1); if (!qty[id]) $(".add", box).focus(); };
    input.onchange = () => setQty(id, input.value);
  });

  function setQty(id, n) {
    qty[id] = clean(n);
    store.set("carthalia-order", JSON.stringify(qty));
    if (count()) $("#e-bottles").textContent = "";
    $("#done").hidden = true;
    renderOrder();
  }
  const count = () => ITEMS.reduce((s, id) => s + qty[id], 0);
  function total() {
    const chosen = ITEMS.filter(id => qty[id]);
    if (!chosen.length || chosen.some(id => price(id) === null)) return null;
    return chosen.reduce((s, id) => s + qty[id] * price(id), 0);
  }
  function renderOrder() {
    $$(".stepper").forEach(box => {
      const id = box.dataset.item, name = t(id + ".name");
      box.classList.toggle("on", qty[id] > 0);
      $(".add", box).textContent = ui("add");
      $(".add", box).setAttribute("aria-label", `${ui("add")}, ${name}`);
      $(".dec", box).setAttribute("aria-label", `${ui("less")}, ${name}`);
      $(".inc", box).setAttribute("aria-label", `${ui("more")}, ${name}`);
      $("input", box).setAttribute("aria-label", `${ui("qty")}, ${name}`);
      $("input", box).value = qty[id];
    });
    $$("[data-price]").forEach(e => { const p = price(e.dataset.price); e.textContent = p === null ? ui("ask") : money(p); });
    const n = count(), sum = total();
    $("#count").hidden = !n; $("#count").textContent = n;
    $("#total").hidden = sum === null;
    if (sum !== null) $("#total").textContent = `${ui("total")}: ${money(sum)}`;
  }

  // ---- Language
  function setLang(l) {
    lang = dict[l] ? l : "en";
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = ui("title");
    $$("[data-t]").forEach(e => { e.textContent = t(e.dataset.t); });
    $$("[data-t-alt]").forEach(e => { e.alt = t(e.dataset.tAlt); });
    $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    $$("#form .err").forEach(e => { e.textContent = ""; });
    $("#done").hidden = true;
    renderOrder();
  }
  $$("[data-lang]").forEach(b => { b.onclick = () => { setLang(b.dataset.lang); store.set("carthalia-lang", b.dataset.lang); }; });

  // ---- Menu on small screens
  const menu = $(".menu"), top = $(".top");
  const openMenu = o => { top.classList.toggle("open", o); menu.setAttribute("aria-expanded", o); };
  menu.onclick = () => openMenu(!top.classList.contains("open"));
  $$("#nav a").forEach(a => a.addEventListener("click", () => openMenu(false)));
  addEventListener("keydown", e => { if (e.key === "Escape" && top.classList.contains("open")) { openMenu(false); menu.focus(); } });

  // ---- Label: light up the part being read
  const spot = $(".spot"), lines = $$("[data-spot]");
  function light() {
    const d = lines.find(x => x.open);
    spot.classList.toggle("on", !!d);
    if (!d) return;
    const [x, y, w, h] = d.dataset.spot.split(" ");
    Object.assign(spot.style, { left: x + "%", top: y + "%", width: w + "%", height: h + "%" });
  }
  // On phones the label scrolls out of view, so each line carries its own close-up.
  lines.forEach(d => {
    const [x, y, w, h] = d.dataset.spot.split(" ").map(Number), c = document.createElement("span");
    c.className = "crop"; c.setAttribute("aria-hidden", "true");
    Object.assign(c.style, { width: Math.round(w * 8) + "px", aspectRatio: `${w * 501} / ${h * 782}`, backgroundSize: `${1e4 / w}% ${1e4 / h}%`, backgroundPosition: `${100 * x / (100 - w)}% ${100 * y / (100 - h)}%` });
    $("summary", d).after(c);
  });
  lines.forEach(d => d.addEventListener("toggle", () => {
    if (d.open) lines.forEach(o => { if (o !== d) o.open = false; }); // for browsers without exclusive details
    light();
  }));
  light();

  // ---- Order email
  const form = $("#form"), f = form.elements;
  let body = "";
  function invalid(id, msg) {
    $("#e-" + id).textContent = msg;
    if (f[id]) f[id].setAttribute("aria-invalid", !!msg);
    return !!msg;
  }
  ["name", "place"].forEach(id => f[id].addEventListener("input", () => { if (f[id].value.trim()) invalid(id, ""); }));

  form.addEventListener("submit", e => {
    e.preventDefault();
    const business = f.kind.value === "biz" && f.note.value.trim(); // a business can ask about volume without picking bottles
    const bad = [
      invalid("bottles", count() || business ? "" : ui("eBottles")) && $(".add", form),
      invalid("name", f.name.value.trim() ? "" : ui("eName")) && f.name,
      invalid("place", f.place.value.trim() ? "" : ui("ePlace")) && f.place
    ].filter(Boolean);
    if (bad.length) { bad[0].focus(); return; }

    const sum = total(), v = k => f[k].value.trim();
    body = [
      ui("hello"), "",
      ...ITEMS.filter(id => qty[id]).map(id => `${qty[id]} x ${t(id + ".name")}${price(id) === null ? "" : ` (${money(price(id))})`}`),
      sum === null ? null : `${ui("total")}: ${money(sum)}`, "",
      `${t("f.name")}: ${v("name")}`,
      v("phone") ? `${t("f.phone").replace(/\s*\(.*\)/, "")}: ${v("phone")}` : null,
      `${t("f.place")}: ${v("place")}`,
      `${t("f.kind")}: ${f.kind.selectedOptions[0].textContent}`,
      v("note") ? `\n${v("note")}` : null
    ].filter(x => x !== null).join("\n");

    const subject = `${ui("subject")}, ${v("name")}`, q = encodeURIComponent;
    $("#gmail").href = `https://mail.google.com/mail/?view=cm&fs=1&to=${q(C.email)}&su=${q(subject)}&body=${q(body)}`;
    $("#copy").textContent = t("d.copy");
    $("#done").hidden = false;
    $("#done").focus({ preventScroll: true });
    $("#done").scrollIntoView({ block: "nearest" });
    location.href = `mailto:${C.email}?subject=${q(subject)}&body=${q(body.replace(/\n/g, "\r\n"))}`;
  });

  $("#copy").onclick = async () => {
    const text = `${C.email}\n\n${body}`;
    try { await navigator.clipboard.writeText(text); $("#copy").textContent = ui("copied"); }
    catch {
      let a = $("#manual");
      if (!a) { a = document.createElement("textarea"); a.id = "manual"; a.readOnly = true; a.rows = 8; $("#done").append(a); }
      a.value = text; a.setAttribute("aria-label", ui("copyFail")); a.select(); $("#copy").textContent = ui("copyFail");
    }
  };

  // ---- Contact details from config
  $$('a[href^="mailto:"]').forEach(a => { a.href = "mailto:" + C.email; a.textContent = C.email; });
  if (C.whatsapp) { $("#wa").hidden = false; $("#wa a").href = "https://wa.me/" + C.whatsapp.replace(/\D/g, ""); }
  $("#year").textContent = new Date().getFullYear();

  const wanted = store.get("carthalia-lang") || (navigator.language || "en").slice(0, 2);
  setLang(wanted);
})();
