// =====================================================================
// 서버 통신 자리. 랭킹·기록·상점처럼 서버가 필요한 기능은 이 파일의 함수로 모은다. (Snowha 서버 통신 규약 v14)
// 이 게임이 쓰는 서버 기능 : 아직 없음 (사용자가 고른 기능만 여기에 적는다. 엔진 검사는 이 목록에 있는 기능만 본다)
// 화면·게임 코드는 서버를 직접 부르지 않고 zComm 의 함수만 부른다.
// =====================================================================

const API = "https://gmapi.snowha.com";   // 게임 API 주소

export class zComm {

    // "auto" : 에디터 [올리기]로 game.snowha.com 에 올리는 게임. 서비스 주소에서만 운영 서버, 그 밖(테스트 링크·내 PC·에디터)은 테스트 서버.
    // 다른 값 : "test" 테스트 서버(개발용 키) | "live" 운영(운영용 키). [올리기]는 "auto" 만 받는다.
    static SERVER = "auto";
    static LIVE_KEY = "";   // 운영용 키 (WAS 게임 설정 > API 키). 서비스를 시작하기 전에 넣는다. Server Secret 은 넣지 않는다.

    // 화면 구성 데이터(Snowha.json). 로딩이 시작될 때 엔진이 부른다. (Snowha.js → UICtrl.LoadSnowhaUI)
    // 프로젝트에 Data/Snowha.json 이 있으면 그 파일(내 PC·에디터), 없으면(올린 게임) 게임 API 에서 받는다.
    static async GetGameData(RootUrl) {
        return SnowhaGameData(RootUrl, API, zComm.LIVE_KEY);
    }

    // 게임 키트로 서버 기능을 붙일 때 서버와 키는 이렇게 고른다.
    //   const live = SnowhaServer(zComm.SERVER) === "live";   key: live ? zComm.LIVE_KEY : 개발용 키
}

// 아래 코드는 글자 하나도 고치지 않는다. ([올리기] 때 서버가 규약과 같은지 검사한다)
// ===== SNOWHA AUTO START (SNOWHA_API.md v14 · 글자 하나도 고치지 않음) =====
// game.snowha.com(과 그 시험 사이트 testgame.snowha.com)의 서비스 주소만 운영 서버입니다. 그 밖(테스트 링크·내 PC·에디터·모르는 주소)은 테스트 서버입니다.
// Snowha.json은 게임 폴더의 Data/Snowha.json이 있으면 그 파일, 없으면 테스트 링크·서비스 주소에서만 게임 API로 받습니다. 게임 사이트에 올린 게임에는 그 파일이 없어 찾지 않고 바로 게임 API로 받습니다.
function SnowhaPlace() {
    const files = new URL("./", document.baseURI).pathname;
    const site = location.origin === "https://game.snowha.com" || location.origin === "https://testgame.snowha.com";
    const build = site ? /^\/files\/([0-9a-f]{32})\/$/.exec(files)?.[1] : undefined;
    if (!build) return { server: "test" };
    const test = /^\/test\/([A-Za-z0-9_-]{43})\/(?:Index\.html)?$/.exec(location.pathname);
    if (test) return { server: "test", build, testCode: test[1] };
    if (/^\/(?!(?:files|test)\/)[a-z0-9][a-z0-9_-]{0,99}\/[a-z0-9][a-z0-9_-]{0,99}\/(?:Index\.html)?$/.test(location.pathname)) return { server: "live", build };
    return { server: "test" };
}
function SnowhaServer(server) {
    return server === "auto" ? SnowhaPlace().server : server;
}
async function SnowhaGameData(rootUrl, api, liveKey) {
    let status = 404;
    if (!SnowhaPlace().build) {
        const local = await fetch(new URL("Data/Snowha.json", rootUrl).href, { cache: "no-cache" });
        if (local.ok) return local.json();
        status = local.status;
    }
    const build = /^\/files\/([0-9a-f]{32})\/$/.exec(new URL("./", document.baseURI).pathname)?.[1];
    const test = /^\/test\/([A-Za-z0-9_-]{43})\/(?:Index\.html)?$/.exec(location.pathname);
    if (!build || !test && SnowhaPlace().server !== "live") throw new Error("Data/Snowha.json " + status);
    const headers = { "X-Game-Build": build };
    if (test) headers["X-Test-Code"] = test[1]; else headers["X-Game-Key"] = liveKey;
    const response = await fetch(api + "/api/v1/game-data", { headers });
    if (!response.ok) throw new Error("game-data " + response.status);
    return response.json();
}
// ===== SNOWHA AUTO END =====
