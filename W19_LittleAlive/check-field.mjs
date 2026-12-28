// 사람 대신 여러 판을 해 본다 : node tools/check-field.mjs
import { zField, TIME, RADIUS } from "../Modules/Field.js";
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647, N = 60;
// 가까운 적 여섯과 가장자리에서 멀어지는 쪽으로 간다
const Away = f => {
    const h = f.Hero; let x = 0, z = 0;
    for (const m of f.Mobs.map(m => ({ m, d: Math.hypot(m.x - h.x, m.z - h.z) })).sort((a, b) => a.d - b.d).slice(0, 6)) if (m.d < 5) { x += (h.x - m.m.x) / m.d ** 2; z += (h.z - m.m.z) / m.d ** 2; }
    const r = Math.hypot(h.x, h.z) / RADIUS; x -= h.x / RADIUS * r * 1.2; z -= h.z / RADIUS * r * 1.2;
    return [x * 3, z * 3];
};
const MOVE = { "가만히 서기": () => [0, 0], "피하기만": Away, "피하며 보석 줍기": f => { const [x, z] = Away(f), h = f.Hero, g = f.Gems.map(g => ({ g, d: Math.hypot(g.x - h.x, g.z - h.z) })).sort((a, b) => a.d - b.d)[0]; return g ? [x + (g.g.x - h.x) / g.d, z + (g.g.z - h.z) / g.d] : [x, z]; } };
const PICK = { "힘만": () => 0, "빠르기만": () => 1, "개수만": () => 2, "골고루": n => n % 3 };
function Play(move, pick, seed, late = 0.15) {
    const f = new zField(seeded(seed)); let n = 0, m = [0, 0], think = 0;
    while (!f.Over) { think -= 1 / 30; if (think <= 0) { m = move(f); think = late; } for (const e of f.Step(1 / 30, ...m)) if (e.what == "level") f.Pick(pick(n++)); }
    return f;
}
for (const [mv, pk] of [["가만히 서기", "골고루"], ["피하기만", "골고루"], ...Object.keys(PICK).map(p => ["피하며 보석 줍기", p])]) {
    let win = 0, time = 0, score = 0, lv = 0;
    for (let i = 1; i <= N; i++) { const f = Play(MOVE[mv], PICK[pk], i * 7919); win += f.Win; time += Math.min(TIME, f.Time); score += f.Score; lv += f.Level; }
    console.log(`${mv} · 강화 ${pk} : ${N}판 중 ${win}판 버팀, 평균 ${(time / N).toFixed(0)}초 ${Math.round(score / N)}점 레벨 ${(lv / N).toFixed(1)}`);
}
