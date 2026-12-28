// 길 검사 : 줄을 많이 만들어 지나갈 수 없는 줄이 있는지 센다.   node tools/check-road.mjs
import { MakeRow, RawRow, TALL } from "../Modules/Road.js";
import { SPEED, JUMP, LANE_TIME, SEE, ROW } from "../Modules/Define.js";
const N = 10000, shut = f => { let n = 0; for (let i = 0; i < N; i++) if (f().every(b => b == TALL)) n++; return n; };
console.log(`규칙 없이 만든 ${N}줄 중 꽉 막힌 줄`, shut(RawRow));
console.log(`규칙대로 만든 ${N}줄 중 꽉 막힌 줄`, shut(() => MakeRow().row));
for (const v of [SPEED.start, 18, SPEED.max]) {
    const gap = Math.max(ROW.min, v * ROW.sec) / v, need = LANE_TIME * 2 + JUMP.time;
    console.log(`1초에 ${v}m : 보이고 나서 ${(SEE / v).toFixed(1)}초, 줄 사이 ${gap.toFixed(2)}초, 끝에서 끝으로 옮기고 뛰는 데 ${need.toFixed(2)}초`);
}
