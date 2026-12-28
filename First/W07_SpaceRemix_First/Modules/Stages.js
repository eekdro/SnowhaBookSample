// =====================================================================
// 스테이지 지도와 미끄럼 규칙 (엔진을 쓰지 않는 순수 코드 : tools/check-stages.mjs 에서도 읽는다)
// =====================================================================

// 글자 : # 바위, . 얼음, P 펭귄 시작, F 물고기, H 집
// size : 한 변 칸 수 (바깥 # 줄 포함), best : 가장 적게 민 횟수 (tools/check-stages.mjs 로 확인)
export const STAGES = [
    { size: 6, best: 3, map: [
        "######",
        "#....#",
        "#....#",
        "#PF.##",
        "#.#.H#",
        "######"] },
    { size: 7, best: 4, map: [
        "#######",
        "#.#...#",
        "#F...##",
        "#.P.#.#",
        "#HF.#.#",
        "#.#...#",
        "#######"] },
    { size: 7, best: 5, map: [
        "#######",
        "#..##.#",
        "#..#..#",
        "#.##F.#",
        "#..P..#",
        "#HF..##",
        "#######"] },
    { size: 8, best: 6, map: [
        "########",
        "#.....##",
        "#..#.#.#",
        "#F...H.#",
        "###..#.#",
        "#.#..PF#",
        "##.F...#",
        "########"] },
    { size: 8, best: 7, map: [
        "########",
        "#...F..#",
        "#.F....#",
        "#P.#...#",
        "#....FH#",
        "#..##..#",
        "#......#",
        "########"] },
    { size: 9, best: 8, map: [
        "#########",
        "##.....F#",
        "#.....#H#",
        "#F..#...#",
        "#..#F##.#",
        "#..FP...#",
        "#...#...#",
        "#...#...#",
        "#########"] },
];

// 방향 : 0 위, 1 오른쪽, 2 아래, 3 왼쪽
export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
export const DIR_NAME = ["U", "R", "D", "L"];

export class zSlide {
    // 글자 지도 → { n, rock[r][c], start, house, fish:[{r,c}] }
    static Parse(stage) {
        const n = stage.size, rock = [], fish = [];
        let start = null, house = null;
        stage.map.forEach((line, r) => {
            if (line.length !== n) throw new Error(`줄 길이가 ${n} 이 아님 : ${line}`);
            rock.push([...line].map((ch, c) => {
                if (ch === "P") start = { r, c };
                else if (ch === "H") house = { r, c };
                else if (ch === "F") fish.push({ r, c });
                else if (ch !== "#" && ch !== ".") throw new Error("모르는 글자 : " + ch);
                return ch === "#";
            }));
        });
        if (stage.map.length !== n) throw new Error("줄 수가 size 와 다름");
        for (let i = 0; i < n; i++)
            if (!rock[0][i] || !rock[n - 1][i] || !rock[i][0] || !rock[i][n - 1]) throw new Error("바깥 줄이 모두 # 가 아님");
        if (!start || !house) throw new Error("P 또는 H 가 없음");
        return { n, rock, start, house, fish };
    }

    // 한 번 밀기. eaten = 먹은 물고기 표시 배열(true/false). 바꾸지 않는다.
    // 반환 : { path:[{r,c}], eat:[{step, fish}], openStep, win, moved }
    //   path  : 지나가는 칸 (시작 칸 제외, 마지막 = 멈춘 칸 또는 들어간 집)
    //   eat   : step 번째 칸에서 fish 번 물고기를 먹음
    //   openStep : 이 칸에서 마지막 물고기를 먹어 집이 열림 (-1 = 없음)
    static Slide(level, pos, eaten, dir) {
        const [dr, dc] = DIRS[dir];
        let r = pos.r, c = pos.c;
        let left = eaten.filter(e => !e).length;
        const path = [], eat = [];
        let openStep = -1, win = false;
        for (;;) {
            const nr = r + dr, nc = c + dc;
            if (level.rock[nr][nc]) break;
            if (nr === level.house.r && nc === level.house.c) {
                if (left === 0) { path.push({ r: nr, c: nc }); win = true; }
                break;                                      // 닫힌 집은 바위처럼 막는다
            }
            r = nr; c = nc;
            path.push({ r, c });
            const f = level.fish.findIndex((p, i) => !eaten[i] && p.r === r && p.c === c && !eat.some(e => e.fish === i));
            if (f >= 0) {
                eat.push({ step: path.length - 1, fish: f });
                left--;
                if (left === 0) openStep = path.length - 1;
            }
        }
        return { path, eat, openStep, win, moved: path.length > 0 };
    }

    // 가장 적게 미는 횟수와 그 순서 (모든 상태를 넓게 찾아본다). 못 풀면 null
    static Solve(stage) {
        const lv = zSlide.Parse(stage);
        const key = (p, m) => p.r * 64 + p.c + "|" + m;
        const start = { pos: lv.start, mask: 0, moves: "" };
        const seen = new Set([key(lv.start, 0)]);
        const queue = [start];
        for (let q = 0; q < queue.length; q++) {
            const s = queue[q];
            const eaten = lv.fish.map((_, i) => (s.mask >> i & 1) === 1);
            for (let d = 0; d < 4; d++) {
                const res = zSlide.Slide(lv, s.pos, eaten, d);
                if (!res.moved) continue;
                if (res.win) return s.moves + DIR_NAME[d];
                let mask = s.mask;
                for (const e of res.eat) mask |= 1 << e.fish;
                const pos = res.path[res.path.length - 1];
                const k = key(pos, mask);
                if (seen.has(k)) continue;
                seen.add(k);
                queue.push({ pos, mask, moves: s.moves + DIR_NAME[d] });
            }
        }
        return null;
    }
}
