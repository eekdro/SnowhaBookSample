// =====================================================================
// 스테이지 데이터와 파이프 규칙 (엔진을 쓰지 않는 순수 코드 : tools/check-stages.mjs 에서도 읽는다)
// =====================================================================

// 방향 비트 : 위 1, 오른쪽 2, 아래 4, 왼쪽 8
export const eDir = { N: 1, E: 2, S: 4, W: 8 };
const N = 1, E = 2, S = 4, W = 8;
const STEP = [[N, -1, 0], [E, 0, 1], [S, 1, 0], [W, 0, -1]];
const OPP = { 1: S, 2: W, 4: N, 8: E };

// 파이프 종류 = pipe.webp 칸 번호 (0 일자, 1 꺾임, 2 세 갈래). 돌리지 않은 모양의 구멍.
// 물이 찬 그림은 칸 번호 + 3
export const PIPE_BASE = [E | W, E | S, E | S | W];

// 글자 → 구멍
const CHAR_MASK = {
    "─": E | W, "│": N | S,
    "┌": E | S, "┐": S | W, "└": N | E, "┘": N | W,
    "┬": E | S | W, "├": N | E | S, "┤": N | S | W, "┴": N | E | W,
};

// size : 칸 수, faucetRow : 수도꼭지 줄(왼쪽 벽), flowerRow : 꽃 줄(오른쪽 벽), best : 최소 돌린 횟수
// map : 처음 모양. 탭 한 번 = 시계 방향 90도
export const STAGES = [
    { size: 3, faucetRow: 0, flowerRow: 2, best: 3,
      map: ["└─│",
            "─┬│",
            "└┴─"] },
    { size: 3, faucetRow: 1, flowerRow: 0, best: 5,
      map: ["│┘─",
            "┌┴┤",
            "┤│┘"] },
    { size: 4, faucetRow: 0, flowerRow: 3, best: 6,
      map: ["┘└─┬",
            "─└┐─",
            "└─┌─",
            "├└├┤"] },
    { size: 4, faucetRow: 2, flowerRow: 1, best: 8,
      map: ["┘┌┐┬",
            "┌││┘",
            "│┌┐┬",
            "┘┤├└"] },
    { size: 5, faucetRow: 1, flowerRow: 4, best: 11,
      map: ["┬│┘┘─",
            "│└│┌└",
            "┌─┌┌┤",
            "─└┌┬│",
            "┴──┬┘"] },
    { size: 5, faucetRow: 4, flowerRow: 0, best: 14,
      map: ["┬┴┤┐┘",
            "┘│├└─",
            "─┐││┬",
            "││──│",
            "├─┬┌┬"] },
];

export class zPipe {
    // 시계 방향으로 k 번 돌린 구멍
    static Rotate(mask, k) {
        k = ((k % 4) + 4) % 4;
        for (let i = 0; i < k; i++) mask = ((mask << 1) | (mask >> 3)) & 15;
        return mask;
    }

    // 지금 구멍 (tile = { type, rot })
    static Mask(tile) {
        return zPipe.Rotate(PIPE_BASE[tile.type], tile.rot);
    }

    // 스테이지 글자 지도 → 칸 배열 [{ type, rot }] (왼쪽 위부터 줄 순서)
    static Parse(stage) {
        const tiles = [];
        for (const line of stage.map) {
            for (const ch of line) {
                const mask = CHAR_MASK[ch];
                let found = null;
                for (let type = 0; type < PIPE_BASE.length && !found; type++)
                    for (let rot = 0; rot < 4; rot++)
                        if (zPipe.Rotate(PIPE_BASE[type], rot) === mask) { found = { type, rot }; break; }
                if (!found) throw new Error("모르는 파이프 글자 : " + ch);
                tiles.push(found);
            }
        }
        return tiles;
    }

    // 수도꼭지에서 물이 닿는 칸. 반환 : 칸마다 몇 번째로 물이 닿는지 (0 부터, 안 닿으면 -1)
    // 물은 서로 마주 보는 구멍으로만 흐른다. 남는 구멍(세 갈래)으로 새어도 괜찮다.
    static Flow(tiles, n, faucetRow) {
        const depth = new Array(n * n).fill(-1);
        const start = faucetRow * n;
        if (!(zPipe.Mask(tiles[start]) & W)) return depth;
        depth[start] = 0;
        const queue = [start];
        for (let q = 0; q < queue.length; q++) {
            const i = queue[q], r = Math.floor(i / n), c = i % n, m = zPipe.Mask(tiles[i]);
            for (const [bit, dr, dc] of STEP) {
                if (!(m & bit)) continue;
                const rr = r + dr, cc = c + dc;
                if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
                const j = rr * n + cc;
                if (depth[j] >= 0 || !(zPipe.Mask(tiles[j]) & OPP[bit])) continue;
                depth[j] = depth[i] + 1;
                queue.push(j);
            }
        }
        return depth;
    }

    // 꽃까지 물이 닿았는지 (꽃 줄 맨 오른쪽 칸에 물이 있고 오른쪽 구멍이 열림)
    static Reached(tiles, n, flowerRow, depth) {
        const last = flowerRow * n + n - 1;
        return depth[last] >= 0 && (zPipe.Mask(tiles[last]) & E) !== 0;
    }

    // 가장 적게 돌리는 횟수 (확인용. 모든 길을 찾아본다)
    static Solve(stage) {
        const n = stage.size, tiles = zPipe.Parse(stage);
        const r1 = stage.flowerRow;
        const clicks = (t, need) => {
            for (let k = 0; k < 4; k++) if ((zPipe.Rotate(PIPE_BASE[t.type], t.rot + k) & need) === need) return k;
            return -1;
        };
        let best = Infinity;
        const seen = new Set();
        const dfs = (r, c, from, cost) => {
            if (cost >= best) return;
            const t = tiles[r * n + c];
            for (const [bit, dr, dc] of STEP) {
                if (bit === from) continue;
                const k = clicks(t, from | bit);
                if (k < 0 || cost + k >= best) continue;
                if (r === r1 && c === n - 1 && bit === E) { best = cost + k; continue; }
                const rr = r + dr, cc = c + dc, key = rr * n + cc;
                if (rr < 0 || rr >= n || cc < 0 || cc >= n || seen.has(key)) continue;
                seen.add(key);
                dfs(rr, cc, OPP[bit], cost + k);
                seen.delete(key);
            }
        };
        seen.add(stage.faucetRow * n);
        dfs(stage.faucetRow, 0, W, 0);
        return best;
    }
}
