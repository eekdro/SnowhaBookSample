// 길 따라가기 검사 : 줄을 이어서 만들고, 여우가 줄에서 줄로 실제로 옮겨 갈 수 있는지 시간으로 따진다.   node tools/check-path.mjs
//  - 한 줄 : 높은 벽이 없는 길이 하나 이상 있는가
//  - 줄 사이 : 앞 줄을 몸이 다 지나간 뒤 남은 시간 안에 다음 줄의 열린 길로 옮길 수 있는가 (길 하나 = LANE_TIME)
//  - 낮은 상자 : 뛴 높이가 상자보다 높은 동안 상자를 다 지나가는가, 상자가 잇달아 있으면 다시 뛸 시간이 있는가
import { MakeRow, RowGap, NONE, LOW, TALL } from "../Modules/Road.js";
import { SPEED, JUMP, LANE_TIME, ROW, SIZE, SEE } from "../Modules/Define.js";

const N = 20000;
let fail = 0;

// 1) 뛰어 넘기 : 상자 높이보다 높이 떠 있는 시간 vs 몸이 상자를 지나는 시간 (가장 느릴 때가 가장 어렵다)
const above = JUMP.time * Math.sqrt(1 - SIZE.LOW[1] / JUMP.height);
const cross = (SIZE.LOW[2] + SIZE.FOX[2]) / SPEED.start;
const jumpOk = JUMP.height > SIZE.LOW[1] && above > cross;
console.log(`뛰어 넘기 : 상자 위로 ${above.toFixed(2)}초 떠 있음, 지나가는 데 ${cross.toFixed(2)}초 → ${jumpOk ? "OK" : "실패"}`);
if (!jumpOk) fail++;

// 2) 줄을 이어 만들며 길 찾기 (속도별)
for (const v of [SPEED.start, (SPEED.start + SPEED.max) / 2, SPEED.max]) {
    const gapT = RowGap(v, ROW) / v;                                  // 줄 사이 시간
    const clearT = (Math.max(SIZE.LOW[2], SIZE.TALL[2]) + SIZE.FOX[2]) / v;   // 앞 줄을 몸이 다 빠져나가는 시간
    const moveT = gapT - clearT;                                      // 옆으로 옮길 수 있는 시간
    let reach = [true, true, true];                                   // 지금 서 있을 수 있는 길
    let closed = 0, stuck = 0;
    for (let i = 0; i < N; i++) {
        const { row } = MakeRow();
        if (row.every(b => b == TALL)) closed++;
        const next = [false, false, false];
        for (let to = 0; to < 3; to++) {
            if (row[to] == TALL) continue;
            for (let from = 0; from < 3; from++) {
                if (!reach[from]) continue;
                const need = Math.abs(to - from) * LANE_TIME;
                const jumpReady = row[to] != LOW || gapT >= JUMP.time;  // 상자를 넘으려면 앞 점프가 끝나 있어야 한다
                if (need <= moveT && jumpReady) next[to] = true;
            }
        }
        if (!next.some(Boolean)) { stuck++; next.fill(true); }       // 막히면 세고 다시 시작
        reach = next;
    }
    const ok = closed == 0 && stuck == 0;
    if (!ok) fail++;
    console.log(`1초에 ${v}m : 보이는 시간 ${(SEE / v).toFixed(1)}초, 줄 사이 ${gapT.toFixed(2)}초 (옮길 시간 ${moveT.toFixed(2)}초) · ` +
        `${N}줄 중 꽉 막힌 줄 ${closed}, 갈 길이 없던 곳 ${stuck} → ${ok ? "OK" : "실패"}`);
}
console.log(fail == 0 ? "결과 : 모든 길을 지나갈 수 있다" : `결과 : 실패 ${fail}건`);
process.exitCode = fail ? 1 : 0;
