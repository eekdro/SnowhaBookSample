import { zDebug } from "snowha/SnowhaDebug.js?version=1";
import { UICtrl, eDf, eObjectType } from "snowha/SnowhaEngine.js?version=1";
import { zConfig, zSave } from "./Modules/Define.js";
import { zComm } from "./Modules/Comm.js";

// 화면 구성 파일 위치. (파일명 대소문자를 맞춘다)
// Index.html 은 먼저 이 파일과 같은 폴더의 Loading.json(로딩 화면/배경 설정)을 읽어 로딩 화면을 그린다.
const DataFile = zConfig.DataFile;

let OnLoading = null;
let OnloadResourceDynamicCallback = null;
// 순서 : 로딩 화면(Loading.json) → 화면 구성 데이터(zComm.GetGameData : 로컬 파일 또는 서버) → 리소스 로딩 → Init()
function StartSnowha(RootUrl, onloading, isEdit = false)
{
    OnLoading = onloading;
    UICtrl.LoadSnowhaUI(RootUrl, () => zComm.GetGameData(RootUrl), onloadResource, onloadResourceDynamic, isEdit);
    return UICtrl; // UICtrl를 반환하여 체이닝 가능하게 함
}

function onloadResource(ObjType, res, rate)
{
    // OnLoading 이 Promise 를 돌려주면 (Index.html: 로딩 화면 최소 대기 시간) 끝난 뒤 게임을 시작한다.
    const wait = OnLoading ? OnLoading(rate) : null;
    if (rate == 1) Promise.resolve(wait).then(Init);
}

// 동적으로 이미지를 로드할 때 호출되는 콜백을 설정하는 함수
function SetOnloadResourceDynamicCallback(cb) {
    OnloadResourceDynamicCallback = cb;
}

function onloadResourceDynamic(ObjType, res)
{
    if (OnloadResourceDynamicCallback) OnloadResourceDynamicCallback(ObjType, res);
}

function Init()
{
    zDebug.write('---> Init Game <---');
    UICtrl.Init();
    // 첫 화면 : 배경(Back) + 타이틀
    zSave.Load();
    UICtrl.AllPaperVisibleFalse();
    UICtrl.Paper[eDf.Back].Event.Open();
    UICtrl.Paper[eDf.Title].Event.Open();
    // 로딩 화면을 숨기고 캔버스 해상도를 맞춘다 (SnowhaLoading.js 의 StartGamePage 가 만든 전역 함수. 지우면 로딩 화면이 남는다)
    OnReadySnowFlower();
}

document.addEventListener("visibilitychange", () => {
    if (UICtrl.UseEditor) return;
    // 탭이 숨겨질 때 게임을 멈추려면 여기서 처리한다. (예: 일시 정지 화면 열기)
});

export { StartSnowha, SetOnloadResourceDynamicCallback, DataFile }
