// pnpm dev 에서만 도는 vite 플러그인. 리뷰 댓글을 reviews/<화면 id>/<시각>.json 파일로 쓰고, 해결 표시를 고쳐 씀.
// POST /__reviews          { screen, frame, x, y, text, author }          -> 새 파일
// POST /__reviews/resolve  { screen, file, resolved }                      -> resolved 고쳐 쓰기
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";

const ID = /^[a-z0-9-]+$/; // 화면 id. 경로 조작을 막음
const STAMP = /^[0-9A-Za-z-]+$/; // 파일 이름(확장자 뺀 시각)

export const validId = (s) => typeof s === "string" && s.length <= 64 && ID.test(s);
export const validStamp = (s) => typeof s === "string" && s.length <= 64 && STAMP.test(s);
export const stampOf = (iso) => iso.replace(/[:.]/g, "-");

const ratio = (n) => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : null);

// 요청 본문을 검사해 저장할 댓글로 바꿈. 잘못되면 null
export function buildReview(body, now = new Date()) {
  if (!body || !validId(body.screen) || !["phone", "pc"].includes(body.frame)) return null;
  const x = ratio(body.x);
  const y = ratio(body.y);
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 2000) : "";
  if (x === null || y === null || !text) return null;
  const author = typeof body.author === "string" ? body.author.trim().slice(0, 60) : "";
  return { screen: body.screen, frame: body.frame, x, y, text, author, at: now.toISOString(), resolved: false };
}

const readBody = (req) =>
  new Promise((ok, fail) => {
    let s = "";
    req.on("data", (c) => {
      s += c;
      if (s.length > 20000) fail(new Error("too large"));
    });
    req.on("end", () => {
      try {
        ok(JSON.parse(s || "{}"));
      } catch (e) {
        fail(e);
      }
    });
    req.on("error", fail);
  });

export default function reviewsPlugin() {
  let base = "";
  return {
    name: "wedge-reviews",
    apply: "serve",
    configResolved(c) {
      base = resolve(c.root, "reviews");
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? "").split("?")[0];
        if (req.method !== "POST" || (url !== "/__reviews" && url !== "/__reviews/resolve")) return next();
        const send = (code, obj) => {
          res.statusCode = code;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(obj));
        };
        try {
          const body = await readBody(req);
          if (url === "/__reviews") {
            const review = buildReview(body);
            if (!review) return send(400, { ok: false, error: "invalid" });
            const dir = join(base, review.screen);
            mkdirSync(dir, { recursive: true });
            let stamp = stampOf(review.at);
            for (let n = 2; existsSync(join(dir, `${stamp}.json`)); n++) stamp = `${stampOf(review.at)}-${n}`;
            writeFileSync(join(dir, `${stamp}.json`), JSON.stringify(review, null, 2) + "\n");
            return send(200, { ok: true, file: `reviews/${review.screen}/${stamp}.json` });
          }
          if (!validId(body.screen) || !validStamp(body.file) || typeof body.resolved !== "boolean") return send(400, { ok: false, error: "invalid" });
          const path = join(base, body.screen, `${body.file}.json`);
          if (!path.startsWith(base + sep) || !existsSync(path)) return send(404, { ok: false, error: "not found" });
          const review = JSON.parse(readFileSync(path, "utf8"));
          review.resolved = body.resolved;
          writeFileSync(path, JSON.stringify(review, null, 2) + "\n");
          return send(200, { ok: true });
        } catch {
          return send(400, { ok: false, error: "bad request" });
        }
      });
    },
  };
}
