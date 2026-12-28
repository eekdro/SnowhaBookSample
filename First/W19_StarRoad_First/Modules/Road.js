// =====================================================================
// 길 만들기 : 장애물 한 줄(길 세 개)을 만든다.  ★ 엔진을 import 하지 않는다 (node 검사 도구가 읽는다)
// =====================================================================
import { STAR_Y } from "./Define.js";

export const NONE = 0, LOW = 1, TALL = 2;      // 빈 길, 낮은 상자, 높은 벽

// 한 길에 무엇이 놓일 확률 (나머지는 빈 길)
export const ROAD = { tall: 0.34, low: 0.28, star: 0.55 };

function Lane(rand) {
    const r = rand();
    return r < ROAD.tall ? TALL : r < ROAD.tall + ROAD.low ? LOW : NONE;
}

// 규칙 없이 길마다 따로 뽑은 줄 (검사 도구가 비교용으로 쓴다)
export function RawRow(rand = Math.random) {
    return [Lane(rand), Lane(rand), Lane(rand)];
}

// 규칙대로 만든 줄 : 세 길이 모두 높은 벽이면 한 길을 연다. 별은 벽이 없는 길에 놓는다.
//  → { row: [길0, 길1, 길2], star: 별 길 번호(-1 = 없음), starY: 별 높이 }
export function MakeRow(rand = Math.random) {
    const row = RawRow(rand);
    if (row.every(b => b == TALL)) row[Math.floor(rand() * 3)] = rand() < 0.5 ? NONE : LOW;
    let star = -1, starY = STAR_Y.ground;
    if (rand() < ROAD.star) {
        const open = [0, 1, 2].filter(i => row[i] != TALL);
        star = open[Math.floor(rand() * open.length)];
        starY = row[star] == LOW ? STAR_Y.overLow : STAR_Y.ground;
    }
    return { row, star, starY };
}

// 줄 사이 거리 (m) : 빠를수록 넓힌다
export function RowGap(speed, ROW) {
    return Math.max(ROW.min, speed * ROW.sec);
}
