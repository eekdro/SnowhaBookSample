// 가게를 사람 대신 1,000일씩 열어 본다 : node tools/check-shop.mjs
import { zShop, MENU, DAY } from "../Modules/Shop.js";
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// 0.6초마다 한 번 누르는 사람. plan : 주문을 보고 만드나, 아무거나 미리 만드나
const PLAYERS = {
    "주문을 보고 만들기": s => { const left = s.Tray.filter(f => f).map(f => f.k); for (const g of s.Seats) if (g?.state == "wait") { const i = left.indexOf(g.k); if (i >= 0) left.splice(i, 1); else return g.k; } return -1; },
    "아무거나 만들기": (s, r) => Math.floor(r() * MENU.length),
};
const N = 1000, UP = { "처음 가게": {}, "빠른 오븐": { oven: true }, "테이블 하나 더": { table: true }, "둘 다": { oven: true, table: true } };
for (const [name, up] of Object.entries(UP)) for (const [who, pick] of Object.entries(PLAYERS)) {
    let earn = 0, lost = 0, sold = 0, long = 0;
    for (let n = 1; n <= N; n++) {
        const r = seeded(n * 7919), s = new zShop(up, r); let tap = 0, now = 0;
        while (!s.Over && now < DAY * 3) {
            s.Step(1 / 30); now += 1 / 30; tap -= 1 / 30;
            if (tap > 0) continue; tap = 0.6;
            if (s.Seats.some((g, i) => s.Serve(i))) continue;
            const k = pick(s, r); if (k >= 0 && !s.Make(k)) s.Drop(Math.floor(r() * 2));
        }
        earn += s.Earn; lost += s.Lost; sold += s.Sold.reduce((a, b) => a + b); long = Math.max(long, now);
    }
    console.log(`${name} · ${who} : 하루 ${Math.round(earn / N)}코인, 손님 ${(sold / N).toFixed(1)}명, 화난 손님 ${(lost / N).toFixed(1)}명, 가장 긴 하루 ${long.toFixed(0)}초`);
}
