// 막 누르는 사람과 노리는 사람의 점수를 견준다 : node tools/check-pond.mjs
import { zPond, PLANS, HOOK_X, TOP, POINT } from "../Modules/Pond.js";
function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// 지금 떨어뜨리면 무엇이 잡힐까
const guess = p => { let best = null; for (const f of p.Fish) { const t = (f.y - TOP) / p.Plan.drop; if (Math.abs(f.x + f.v * t - HOOK_X) < f.w / 2 && (!best || f.y < best.y)) best = f; } return best ? best.k : -1; };
// 고른 물고기가 걸릴 때를 보고 누른다. 사람처럼 0~0.12초 늦는다
const aim = ok => r => { let at = null; return (p, now) => { if (at == null && ok(guess(p))) at = now + r() * 0.12; if (at != null && now >= at) { at = null; return true; } return false; }; };
const PLAYERS = { "막 누르기": () => () => true, "보고 누르기": aim(k => k >= 0), "큰 것 노리기": aim(k => k == 2) };
for (const [name, plan] of Object.entries(PLANS)) {
    console.log(name == "first" ? "처음 숫자" : "고친 숫자");
    for (const [who, make] of Object.entries(PLAYERS)) {
        let sum = 0, miss = 0, cast = 0; const c = [0, 0, 0], N = 1000;
        for (let n = 1; n <= N; n++) {
            const r = seeded(n * 7919), p = new zPond(plan, r), want = make(r); let now = 0;
            while (p.Left > 0) { if (p.State == "wait" && want(p, now)) { p.Drop(); cast++; } p.Step(1 / 60); now += 1 / 60; }
            sum += p.Score; miss += p.Miss; p.Catch.forEach((v, i) => c[i] += v);
        }
        console.log(`  ${who} : 평균 ${Math.round(sum / N)}점, ${(cast / N).toFixed(1)}번 던져 ${(miss / N).toFixed(1)}번 빈손, 잡은 수 ${c.map((v, i) => POINT[i] + "점 " + (v / N).toFixed(1)).join(" · ")}`);
    }
}
