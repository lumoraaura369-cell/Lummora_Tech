const f = document.getElementById("f");
if (f)
  f.onsubmit = (e) => {
    e.preventDefault();
    const d = new FormData(f);
    window.open(
      "https://wa.me/918141473449?text=" +
        encodeURIComponent(
          `Name: ${d.get("n")}\nService: ${d.get("s")}\nDetails: ${d.get("m")}`,
        ),
      "_blank",
    );
  };
if (
  location.protocol !== "file:" &&
  (document.querySelector("[data-k=hero]") || document.querySelector("#db"))
)
  fetch("/api/content")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((D) => {
      document.querySelectorAll("[data-k]").forEach((e) => {
        if (D.settings[e.dataset.k]) e.textContent = D.settings[e.dataset.k];
      });
      const b = document.getElementById("db");
      if (!b) return;
      const el = (t, v, cls) =>
        Object.assign(document.createElement(t), {
          textContent: v || "",
          className: cls || "",
        });
      b.replaceChildren(
        ...D.sections.slice(1).map((s) => {
          const q = el("section"),
            g = el("div", "", "grid");
          D.cards
            .filter((c) => c.section_id === s.id)
            .forEach((c) => {
              const a = el("article", "", "card");
              a.append(
                el("h3", c.title),
                el("p", c.body),
                el("p", c.price, "tag"),
              );
              g.append(a);
            });
          q.append(el("h2", s.title), g);
          return q;
        }),
      );
    })
    .catch(() => {});
(() => {
  const s = document.getElementById("lang"),
    m = /googtrans=\/en\/([\w-]+)/.exec(document.cookie);
  s.value = m ? m[1] : "en";
  const load = () => {
    window.gtInit = () =>
      new google.translate.TranslateElement(
        { pageLanguage: "en", autoDisplay: false },
        "gt",
      );
    document.body.append(
      Object.assign(document.createElement("script"), {
        src: "https://translate.google.com/translate_a/element.js?cb=gtInit",
      }),
    );
  };
  s.onchange = () => {
    const v = s.value,
      exp = v === "en" ? ";expires=Thu, 01 Jan 1970 00:00:00 GMT" : "",
      val = v === "en" ? "" : "/en/" + v,
      h = location.hostname.split(".").slice(-2).join(".");
    document.cookie = `googtrans=${val};path=/${exp}`;
    document.cookie = `googtrans=${val};path=/;domain=.${h}${exp}`;
    location.reload();
  };
  if (s.value !== "en") load();
})();
(() => {
  const S = [
      "Website",
      "Web app",
      "Android APK",
      "iOS app",
      "Windows EXE",
      "Linux app",
      "E-commerce",
      "IT projects",
    ],
    D = {
      Website: [
        "Responsive design for mobile and desktop|Home, About, Services and Contact pages|Contact form and WhatsApp button|Basic SEO setup|Animations matched to your brand",
        "Source code|Live deployment|Admin access if included",
      ],
      "Web app": [
        "Secure login and user roles|Dashboard with charts and KPIs|Forms, search and filters|Excel and PDF export|SQL database and admin panel",
        "Source code|Database setup|Deployed app and login details",
      ],
      "Android APK": [
        "Screens designed for Android phones|Login and notifications|Camera and file upload|Offline data where needed|Testing on real devices",
        "Installable APK file|Source code|Play Store submission guidance",
      ],
      "iOS app": [
        "Screens designed for iPhone and iPad|Login and notifications|Camera and file upload|TestFlight testing",
        "Source code|TestFlight build|App Store submission help",
      ],
      "Windows EXE": [
        "One-click installer|Local database|Printing and reports|Excel import and export",
        "Setup EXE file|Source code|Installation guidance",
      ],
      "Linux app": [
        "Desktop or command-line tool|Server scripts and automation|Scheduled jobs|Logs and error reporting",
        "Install package or script|Source code|Setup notes",
      ],
      "E-commerce": [
        "Product catalogue with images|Cart, checkout and orders|Payment gateway integration|Admin panel for stock and orders|Web and mobile versions",
        "Online store|Admin login|Source code",
      ],
      "IT projects": [
        "Project dashboards and trackers|Document registers|Custom reports|Integration with your existing tools",
        "Working solution|Source code|Usage walkthrough",
      ],
    },
    STEPS =
      "Requirement|Plan and quotation|Design approval|Development with progress updates|Testing and bug fixing|Handover after your approval";
  const p = Object.assign(document.createElement("dialog"), { id: "pop" });
  document.body.append(p);
  const bar = Object.assign(document.createElement("div"), { id: "bar" });
  document.body.append(bar);
  addEventListener(
    "scroll",
    () => {
      const h = document.documentElement;
      bar.style.width =
        (h.scrollTop / (h.scrollHeight - h.clientHeight || 1)) * 100 + "%";
    },
    { passive: true },
  );
  const list = (t, s, tag = "ul") =>
    `<h3>${t}</h3><${tag}>${s
      .split("|")
      .map((x, i) => `<li style="animation-delay:${i * 70}ms">${x}</li>`)
      .join("")}</${tag}>`;
  const open = (c) => {
    const n = S[c.dataset.s],
      [f, g] = D[n];
    p.innerHTML =
      `<button class="close">Close</button><h2>${n}</h2>` +
      list("Features", f) +
      list("What you receive", g) +
      list("How we deliver", STEPS, "ol") +
      `<p>Domain and third-party charges are paid by the customer. Maintenance: ₹900 a month or ₹9,000 a year.</p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/918141473449?text=${encodeURIComponent("I am interested in: " + n)}">Enquire on WhatsApp</a>`;
    p.showModal();
    p.scrollTop = 0;
  };
  document.addEventListener("click", (e) => {
    const c = e.target.closest(".svc");
    if (c) open(c);
    if (e.target === p || e.target.closest("#pop .close")) p.close();
  });
  document.addEventListener("keydown", (e) => {
    if (
      (e.key === "Enter" || e.key === " ") &&
      e.target.classList.contains("svc")
    ) {
      e.preventDefault();
      open(e.target);
    }
  });
  addEventListener("hashchange", () => p.open && p.close());
})();
const $ = (s) => document.querySelector(s),
  menu = $("#menu"),
  links = $("#links");
function toggle(on) {
  menu.setAttribute("aria-expanded", on);
  menu.textContent = on ? "Close" : "Menu";
  links.classList.toggle("show", on);
}
menu.onclick = () => toggle(!links.classList.contains("show"));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggle(false);
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("nav")) toggle(false);
});
const headline = $("[data-k=hero]");
function accent() {
  if (
    headline?.textContent === "Your idea, on every screen" &&
    !headline.children.length
  )
    headline.innerHTML = "Your idea, <br>on <em>every screen</em>";
}
if (headline) {
  accent();
  new MutationObserver(accent).observe(headline, { childList: true });
}
const pop = $("#pop");
pop.setAttribute("aria-label", "Details");
const shots = [...document.querySelectorAll(".shot")];
function preview(card) {
  const title = card.querySelector("img").alt.replace(" concept preview", ""),
    pic = card.querySelector("img").cloneNode();
  pic.loading = "eager";
  pop.innerHTML =
    '<button class="close">Close ×</button><small>Design preview</small><h2></h2><p></p><a class="btn" target="_blank" rel="noopener">Enquire on WhatsApp →</a>';
  pop.querySelector("h2").textContent = title;
  pop.querySelector("p").textContent = card.querySelector("p").textContent;
  pop.querySelector("h2").after(pic);
  pop.querySelector("a").href =
    "https://wa.me/918141473449?text=" +
    encodeURIComponent("I would like to discuss " + title + ".");
  if (!pop.open) pop.showModal();
  pop.scrollTop = 0;
}
shots.forEach(
  (card) => (card.querySelector("button").onclick = () => preview(card)),
);
const search = $("#search"),
  kind = $("#kind");
if (search) {
  const chips = [...document.querySelectorAll("#chips button")];
  let selected = chips[0];
  function filter() {
    let count = 0;
    for (const c of shots) {
      const terms = (
        c.innerText +
        " " +
        c.textContent +
        " " +
        c.dataset.id +
        " " +
        c.dataset.cat
      ).toLowerCase();
      c.hidden = !!(
        (selected !== chips[0] &&
          selected.dataset.category !== c.dataset.cat) ||
        (kind.value && kind.value !== c.dataset.kind) ||
        !search.value
          .toLowerCase()
          .trim()
          .split(/\s+/)
          .every((w) => terms.includes(w))
      );
      if (!c.hidden) count++;
    }
    $("#results").textContent = count
      ? count + (count === 1 ? " result" : " results")
      : "No matches. Try another name or category.";
    $("#reset").hidden = !!count;
    chips.forEach((b) => b.setAttribute("aria-pressed", b === selected));
  }
  chips.forEach((b) => {
    b.dataset.category = b.textContent;
    b.onclick = () => {
      selected = b;
      filter();
    };
  });
  search.oninput = kind.onchange = filter;
  $("#reset").onclick = () => {
    search.value = kind.value = "";
    selected = chips[0];
    filter();
    search.focus();
  };
  filter();
}
const icons = [
  "M3 4H21V20H3ZM3 9H21M7 6.5H8",
  "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
  "M6 2H18V22H6ZM11 19H13",
  "M6 2H18V22H6ZM10 5H14",
  "M2 4H22V17H2ZM12 17V21M7 21H17",
  "M3 4H21V20H3ZM7 9L10 12L7 15M13 15H17",
  "M4 7H20L21 22H3ZM8 10V6A4 4 0 0 1 16 6V10",
  "M8 6L2 12L8 18M16 6L22 12L16 18M14 3L10 21",
];
for (const s of document.querySelectorAll(".svc"))
  s.insertAdjacentHTML(
    "afterbegin",
    '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="' +
      icons[s.dataset.s] +
      '"/></svg>',
  );
