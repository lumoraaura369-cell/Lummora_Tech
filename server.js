const http = require("http"),
  fs = require("fs"),
  crypto = require("crypto");
const PASS = process.env.ADMIN_PASSWORD;
const HAS_DB = () => !!(process.env.INSTANCE_CONNECTION_NAME || pool);
const KEY = crypto
  .createHash("sha256")
  .update("session:" + (PASS || "") + (process.env.SESSION_SECRET || ""))
  .digest();
const DEF = require("./content.json");
let pool, ready;
async function connect() {
  const { Pool } = require("pg"),
    { Connector } = require("@google-cloud/cloud-sql-connector"),
    { GoogleAuth } = require("google-auth-library");
  const auth = new GoogleAuth({
    credentials: JSON.parse(process.env.GOOGLE_CREDENTIALS),
    scopes: ["https://www.googleapis.com/auth/sqlservice.admin"],
  });
  const opts = await new Connector({ auth }).getOptions({
    instanceConnectionName: process.env.INSTANCE_CONNECTION_NAME,
    ipType: "PUBLIC",
  });
  return new Pool({
    ...opts,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    max: 3,
  });
}
const q = async (sql, args = []) => {
  let i = 0;
  return (
    await pool.query(
      sql.replace(/\?/g, () => "$" + ++i),
      args,
    )
  ).rows;
};
async function init() {
  pool = pool || (await connect());
  for (const t of [
    "settings(k TEXT PRIMARY KEY,v TEXT)",
    "sections(id SERIAL PRIMARY KEY,title TEXT,pos INTEGER DEFAULT 0)",
    "cards(id SERIAL PRIMARY KEY,section_id INTEGER,title TEXT,body TEXT,price TEXT,pos INTEGER DEFAULT 0)",
    "fails(ip TEXT PRIMARY KEY,n INTEGER,t BIGINT)",
  ])
    await q("CREATE TABLE IF NOT EXISTS " + t);
  if ((await q("SELECT 1 FROM settings LIMIT 1")).length) return;
  for (const e of Object.entries(DEF.settings))
    await q("INSERT INTO settings VALUES(?,?)", e);
  for (const [p, [t, list]] of DEF.sections.entries()) {
    const [{ id }] = await q(
      "INSERT INTO sections(title,pos) VALUES(?,?) RETURNING id",
      [t, p + 1],
    );
    for (const [i, x] of list.entries())
      await q(
        "INSERT INTO cards(section_id,title,body,price,pos) VALUES(?,?,?,?,?)",
        [id, x[0], x[1], x[2] || "", i],
      );
  }
}
const fallback = () => ({
  settings: DEF.settings,
  sections: DEF.sections.map(([title], i) => ({ id: i + 1, title })),
  cards: DEF.sections.flatMap(([, list], i) =>
    list.map(([title, body, price = ""]) => ({
      section_id: i + 1,
      title,
      body,
      price,
    })),
  ),
});
const FIELDS = {
  sections: ["title", "pos"],
  cards: ["section_id", "title", "body", "price", "pos"],
};
const h = (s) => crypto.createHash("sha256").update(String(s)).digest();
const send = (res, code, data, extra = {}) => {
  res.writeHead(code, { "Content-Type": "application/json", ...extra });
  res.end(JSON.stringify(data));
};
async function handler(req, res) {
  try {
    const u = new URL(req.url, "http://x"),
      p = u.searchParams.get("p"),
      url = p ? "/api/" + p : u.pathname,
      m = req.method;
    if (m === "GET" && url === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(__dirname + "/public/index.html"));
    }
    if (m === "GET" && url === "/logo.jpg") {
      res.writeHead(200, { "Content-Type": "image/jpeg" });
      return res.end(fs.readFileSync(__dirname + "/public/logo.jpg"));
    }
    if (
      m === "GET" &&
      (/^\/projects\/[a-z0-9-]+\.webp$/.test(url) ||
        url === "/manrope.woff2") &&
      fs.existsSync(__dirname + "/public" + url)
    ) {
      res.writeHead(200, {
        "Content-Type": url.endsWith("woff2") ? "font/woff2" : "image/webp",
        "Cache-Control": "public,max-age=86400",
      });
      return res.end(fs.readFileSync(__dirname + "/public" + url));
    }
    const st =
      /^\/(index|portfolio|services|process|pricing|contact|admin)\.html$|^\/(style\.css|app\.js|logo\.png|emblem\.png)$/.test(
        url,
      );
    if (m === "GET" && st) {
      res.writeHead(200, {
        "Content-Type": url.endsWith("png")
          ? "image/png"
          : url.endsWith("css")
            ? "text/css"
            : url.endsWith("js")
              ? "text/javascript"
              : "text/html; charset=utf-8",
      });
      return res.end(fs.readFileSync(__dirname + "/public" + url));
    }
    if (
      m === "GET" &&
      /^\/projects\/[a-z0-9-]+\.jpg$/.test(url) &&
      fs.existsSync(__dirname + "/public" + url)
    ) {
      res.writeHead(200, { "Content-Type": "image/jpeg" });
      return res.end(fs.readFileSync(__dirname + "/public" + url));
    }
    if (!url.startsWith("/api/")) return send(res, 404, {});
    let b = {};
    if (m === "POST") {
      if (!(req.headers["content-type"] || "").startsWith("application/json"))
        return send(res, 415, {});
      if (req.body !== undefined) b = req.body;
      else {
        let raw = "";
        for await (const d of req) {
          raw += d;
          if (raw.length > 1e5) return send(res, 413, {});
        }
        b = JSON.parse(raw || "{}");
      }
    }
    if (!HAS_DB())
      return m === "GET" && url === "/api/content"
        ? send(res, 200, fallback())
        : send(res, 503, { error: "Database is not set up" });
    if (m === "POST" && (!PASS || PASS.length < 8))
      return send(res, 503, {
        error: "ADMIN_PASSWORD (min 8 characters) is required",
      });
    await (ready =
      ready ||
      init().catch((e) => {
        ready = null;
        throw e;
      }));
    if (m === "GET" && url === "/api/content")
      return send(res, 200, {
        settings: Object.fromEntries(
          (await q("SELECT * FROM settings")).map((r) => [r.k, r.v]),
        ),
        sections: await q("SELECT * FROM sections ORDER BY pos,id"),
        cards: await q("SELECT * FROM cards ORDER BY pos,id"),
      });
    if (m !== "POST") return send(res, 404, {});
    const secure = process.env.VERCEL ? "; Secure" : "",
      cookie = (v, age) => ({
        "Set-Cookie": `sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure}`,
      });
    const sign = (x) =>
      crypto.createHmac("sha256", KEY).update(x).digest("hex");
    if (url === "/api/login") {
      const ip = String(req.headers["x-real-ip"] || req.socket.remoteAddress);
      const [f] = await q("SELECT * FROM fails WHERE ip=?", [ip]),
        recent = f && Date.now() - Number(f.t) < 9e5;
      if (recent && f.n >= 5)
        return send(res, 429, { error: "Try again after 15 minutes" });
      if (!crypto.timingSafeEqual(h(b.password), h(PASS))) {
        await q(
          "INSERT INTO fails VALUES(?,?,?) ON CONFLICT(ip) DO UPDATE SET n=excluded.n,t=excluded.t",
          [ip, recent ? f.n + 1 : 1, Date.now()],
        );
        return send(res, 401, { error: "Wrong password" });
      }
      await q("DELETE FROM fails WHERE ip=?", [ip]);
      const exp = String(Date.now() + 36e5);
      return send(res, 200, { ok: 1 }, cookie(exp + "." + sign(exp), 3600));
    }
    const [, exp, sig] =
      /sid=(\d+)\.([a-f0-9]{64})/.exec(req.headers.cookie || "") || [];
    if (!(exp > Date.now() && crypto.timingSafeEqual(h(sig), h(sign(exp)))))
      return send(res, 401, { error: "Please log in" });
    if (url === "/api/logout") return send(res, 200, { ok: 1 }, cookie("", 0));
    if (url === "/api/settings") {
      await q(
        "INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
        [String(b.k), String(b.v)],
      );
      return send(res, 200, { ok: 1 });
    }
    const t = b.table;
    if (url !== "/api/item" || !Object.hasOwn(FIELDS, t))
      return send(res, 404, {});
    if (b.remove) {
      await q(`DELETE FROM ${t} WHERE id=?`, [b.id]);
      if (t === "sections")
        await q("DELETE FROM cards WHERE section_id=?", [b.id]);
    } else {
      const f = FIELDS[t],
        v = f.map((k) => b.data[k] ?? "");
      if (b.id)
        await q(`UPDATE ${t} SET ${f.map((k) => k + "=?")} WHERE id=?`, [
          ...v,
          b.id,
        ]);
      else await q(`INSERT INTO ${t}(${f}) VALUES(${f.map(() => "?")})`, v);
    }
    send(res, 200, { ok: 1 });
  } catch (e) {
    console.error(e.message);
    send(res, 500, { error: "Server or database error" });
  }
}
handler.usePool = (x) => {
  pool = x;
};
module.exports = handler;
if (require.main === module)
  http
    .createServer(handler)
    .listen(process.env.PORT || 3000, () =>
      console.log("http://localhost:" + (process.env.PORT || 3000)),
    );
