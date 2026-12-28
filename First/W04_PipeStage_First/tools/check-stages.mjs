// 스테이지 확인 : 글자 지도를 읽고, 최소 횟수(best)가 맞는지, 처음부터 풀려 있지 않은지 본다.
// 실행 : node tools/check-stages.mjs   (W04_PipeStage 폴더에서)
import { STAGES, zPipe } from "../Modules/Stages.js";

let ok = true;
STAGES.forEach((st, i) => {
    const n = st.size;
    if (st.map.length !== n || st.map.some(l => [...l].length !== n)) { console.log(`Stage ${i + 1} : 지도 크기가 ${n}x${n} 가 아님`); ok = false; return; }
    const tiles = zPipe.Parse(st);
    const solved = zPipe.Reached(tiles, n, st.flowerRow, zPipe.Flow(tiles, n, st.faucetRow));
    const best = zPipe.Solve(st);
    const good = best === st.best && !solved;
    if (!good) ok = false;
    console.log(`Stage ${i + 1} ${n}x${n} best=${st.best} 계산=${best} 처음부터풀림=${solved} ${good ? "OK" : "틀림"}`);
});
process.exit(ok ? 0 : 1);
