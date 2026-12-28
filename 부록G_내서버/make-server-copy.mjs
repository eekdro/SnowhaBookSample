// 내 웹서버에 올릴 사본을 만든다. 원본 게임 폴더는 고치지 않는다.
//   node make-server-copy.mjs <게임 폴더>          → <게임 폴더>_server      (운영 서버에 연결)
//   node make-server-copy.mjs <게임 폴더> --test   → <게임 폴더>_servertest  (테스트 서버에 연결. 화면만 먼저 확인할 때)
import fs from "node:fs";
import path from "node:path";

const test = process.argv.includes("--test"), src = path.resolve(process.argv.slice(2).find(a => !a.startsWith("--")) ?? ".");
const out = src + (test ? "_servertest" : "_server");
const KEEP = ["Index.html", "Snowha.js", "Data", "Modules", "Papers", "Resources"];       // 게임이 돌아가는 데 필요한 것만
const stop = m => { console.error("멈춤 : " + m); process.exit(1); };
if (!fs.existsSync(path.join(src, "Index.html"))) stop("Index.html 이 없습니다. 게임 폴더가 맞는지 보세요 : " + src);
if (fs.existsSync(out)) stop("이미 있습니다. 이름을 바꾸거나 직접 지운 뒤 다시 하세요 : " + out);

const commFile = path.join(src, "Modules", "Comm.js");
let comm = fs.existsSync(commFile) ? fs.readFileSync(commFile, "utf8") : null;
if (comm && /static LIVE_KEY\s*=/.test(comm) && !test && /static GAME_KEY\s*=\s*"[^"]/.test(comm)) {
    if (/static LIVE_KEY\s*=\s*""/.test(comm)) stop("Comm.js 의 LIVE_KEY 가 비어 있습니다. 운영용 키를 먼저 넣으세요.");
    if (!/static SERVER\s*=\s*"auto"/.test(comm)) stop('Comm.js 에서 SERVER = "auto" 를 찾지 못했습니다.');
    comm = comm.replace(/(static SERVER\s*=\s*)"auto"/, '$1"live"');
    console.log("서버 : 운영 서버 (사본의 SERVER 만 live 로 바꿈)");
} else console.log("서버 : " + (test ? "테스트 서버" : "쓰지 않거나 키가 없음. 그대로 복사"));

fs.mkdirSync(out);
const skip = f => /^\./.test(path.basename(f)) || /\.(md|psd|txt)$/i.test(f);
for (const k of KEEP) if (fs.existsSync(path.join(src, k))) fs.cpSync(path.join(src, k), path.join(out, k), { recursive: true, filter: f => !skip(f) });
if (comm) fs.writeFileSync(path.join(out, "Modules", "Comm.js"), comm);

let n = 0, size = 0; const bad = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else { n++; size += fs.statSync(f).size; if (/[^\x20-\x7e]| /.test(e.name)) bad.push(e.name); } } })(out);
console.log(`만듦 : ${out}\n파일 ${n}개, ${(size / 1048576).toFixed(1)}MB`);
if (bad.length) console.log("파일 이름에 한글이나 빈칸이 있습니다. 열리지 않으면 영어로 바꾸세요 : " + bad.join(", "));
