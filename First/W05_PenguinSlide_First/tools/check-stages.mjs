// 스테이지가 정말 풀리는지, best 가 가장 적게 미는 횟수와 같은지 확인한다
// 실행 : node tools/check-stages.mjs   (W05_PenguinSlide 폴더에서)
import { STAGES, zSlide } from "../Modules/Stages.js";

let ok = true;
STAGES.forEach((st, i) => {
    const sol = zSlide.Solve(st);
    const good = sol != null && sol.length === st.best;
    if (!good) ok = false;
    console.log(`STAGE ${i + 1}  ${st.size}x${st.size}  best ${st.best}  찾은 풀이 ${sol ?? "없음"} (${sol?.length ?? "-"}회)  ${good ? "OK" : "틀림"}`);
});
process.exit(ok ? 0 : 1);
