# Snowha 게임 프로젝트

이 폴더는 Snowha 엔진(https://console.snowha.com)으로 만드는 게임 하나다.
엔진과 에디터는 서버에 있고, 이 폴더에는 게임 파일만 있다. (Index.html 의 import map 이 서버 엔진의 버전 폴더 https://console.snowha.com/SnowhaEngine/v1/ 을 가리킨다. 프로젝트 폴더는 어디에 두어도 된다. 코드는 엔진을 "snowha/파일이름" 으로 import 한다)

## 엔진 문서 (서버에서 읽는다)
엔진 문서는 이 폴더에 없다. 서버의 엔진 버전 폴더에 있는 원문을 받아 읽는다. (버전 = Index.html import map 의 폴더, 지금 v1)
- 작업을 시작할 때(새 대화마다) Core.txt 를 한 번 읽는다 : https://console.snowha.com/SnowhaEngine/v1/docs/Core.txt
  기본 요청 · 제작 순서 · 자주 하는 실수 · Paper 이벤트 · API · 애니메이션 · 코드 규칙 · 스크롤이 한 파일에 있다. 같은 대화 안에서는 다시 읽지 않는다.
- 그다음 하는 일 · 게임 종류에 맞는 파일을 더 읽는다. (목차 : https://console.snowha.com/SnowhaEngine/v1/docs/index.txt)
  - Snowha.json 을 직접 만들거나 고칠 때 → SnowhaJson.txt (반드시),  연출 · 파티클 → Particle.txt   (새 게임은 둘 다)
  - 슈팅 · 타일맵 · 수백 개 그림 · 머리 위 숫자 → Draw.txt,  끌어 놓기 · 칠하기 · 퍼즐 → Drag.txt,  대사 · 스토리 → Novel.txt
  - 글자 입력칸 → Input.txt,  다국어 → Language.txt,  3D → ThreeJS.txt,  서버에 올리기 · 엔진 버전 · 폴더 규칙 → Server.txt
  - 문서 안의 '13. 스크롤' 같은 번호 참조는 목차의 '섹션 번호 → 파일' 에서 찾는다.
- 받는 법 : 원문 그대로 받는다.
  - snowha 도구가 있으면 engine_doc (name 에 Core, Draw ... 또는 섹션 번호. 비우면 목차)
  - 없으면 curl -s https://console.snowha.com/SnowhaEngine/v1/docs/Core.txt
  - 웹 읽기 도구(WebFetch 등)는 내용을 요약해 키 이름 · 예제 코드가 빠지므로 엔진 문서에는 쓰지 않는다.
  - 받은 문서를 이 폴더에 저장하지 않는다. (서버 문서가 원본이다. 저장해 두면 엔진이 바뀐 뒤에도 낡은 문서를 보게 된다)
- 엔진 변경 기록 : https://console.snowha.com/SnowhaEngine/v1/CHANGELOG.txt (엔진 버전을 올릴 때 확인)
- 엔진 소스 : https://console.snowha.com/SnowhaEngine/v1/{파일} (문서에 없는 동작은 소스에서 확인한다)
- 실행·확인 : 콘솔 에디터에서 이 폴더를 열고 'Play'

★ 게임을 새로 만들 때는 Core.txt 의 '0. 기본 요청' 4가지(출력 크기 webp 이미지, 파티클·애니메이션 많이, 화면마다 Paper, 목록은 스크롤)를 항상 지킨다.
  3D(three.js) 게임이면 ThreeJS.txt 의 '17-5. 3D 게임을 만들 때 기본 요청' 과 3D 규칙도 따른다.
★ 문서를 읽기 전에도 지킬 코드 규칙 (자세히는 Core.txt '8. 코드 작성 규칙')
  - 엔진은 "snowha/파일이름" 으로 import 하고, SnowhaEngine.js 는 항상 "snowha/SnowhaEngine.js?version=1" (다르면 엔진이 두 개로 나뉜다)
  - Paper · 오브젝트 번호는 숫자 대신 eDf, 시간 지연은 setTimeout 대신 zUpdateUtil.OnceTimer, 움직임은 DeltaTime 을 곱한다
  - 파일 이름 대소문자를 정확히 맞춘다 (서버에서는 다르면 404)
  - Data/Snowha.json 의 "EngineVersion" 은 고치거나 다시 생성할 때도 그대로 둔다 (빠지면 예전 게임으로 취급되어 글자 위치가 달라진다)

## 서버 기능 (랭킹 · 기록 저장 · 상점 · 출석 · 우편 · 공지)
랭킹처럼 서버가 필요한 기능은 Snowha 게임 서버로 붙인다. 브라우저 저장소(localStorage)로 흉내 내거나 서버를 따로 만들지 않는다.
- 붙이기 전에 snowha-api 안내의 [서버 기능 목록]을 보여 주고 사용자가 고른 기능만 붙인다. 고르지 않은 기능(계정 창 · 광고 · 상점 등)은 만들지 않는다.
- 게임 서버 도구는 둘이다 : snowha-settings(게임 만들기 · 랭킹 같은 서버 설정), snowha-api(서버 통신 규약 · 테스트 계정으로 시험). 이 폴더의 .mcp.json 에 주소가 있다.
- 두 도구가 안 보이거나 로그인을 요구하면(401 · 인증 필요) 사용자에게 "게임 서버에 연결합니다, 브라우저에서 로그인해 주세요" 한 줄로 알리고
  /mcp 에서 snowha-api, snowha-settings 를 차례로 골라 로그인(Authenticate)해 달라고 한다(Claude 데스크톱 앱 · 터미널 같음). 터미널에 claude 명령이 있으면
  claude mcp login snowha-api, claude mcp login snowha-settings 로 해도 된다(데스크톱 앱만 깐 PC 에는 이 명령이 없다). (Snowha 계정 · Google 로그인 한 번. 토큰을 발급하거나 복사하게 하지 않는다)
  그래도 도구가 안 보이면 /mcp 에서 두 서버를 허용해 달라고 하거나 새 대화를 열어 달라고 한다.
  로그인해도 401 이 계속되면 예전에 키 · 토큰을 직접 넣어 같은 이름으로 등록한 연결이 사용자 설정(~/.claude.json 의 mcpServers)에 남아 이 폴더의 연결을 가린 것이다:
  그 항목을 지우고(claude mcp remove snowha-api -s user · snowha-settings 도, 명령이 없으면 그 파일에서 직접) 앱을 다시 켠 뒤 로그인해 달라고 한다. Codex 는 .mcp.json 을 읽지 않으므로 codex mcp add snowha-api --url https://gmapi.snowha.com/mcp, codex mcp add snowha-settings --url https://gmapi.snowha.com/admin/mcp 로 등록하고 codex mcp login snowha-api, codex mcp login snowha-settings 를 실행한 뒤 새 세션을 열어 달라고 한다. 다른 에이전트도 .mcp.json 의 두 주소를 MCP 서버로 등록하고 로그인한다.
- 어느 게임인지 : 이 폴더(프로젝트) 이름과 같은 게임을 쓴다. snowha-settings 의 list_games 에 없을 때만 create_game 으로 만든다. 에디터 [올리기]도 이 이름의 게임으로 올린다.
- 서버 통신 코드는 snowha-api 의 안내(get_conventions)를 따르고, Modules/Comm.js 한 곳에서만 서버를 부른다.

## 콘솔 에디터 연결 (snowha 도구가 있을 때)
사용자가 에디터의 「에이전트 연결」을 켜고 snowha MCP 서버를 등록했으면 아래 도구를 쓸 수 있다. (없으면 파일만 고치고 사용자에게 확인을 부탁한다)
- 코드(Papers, Modules, Snowha.js)는 항상 이 폴더에서 직접 고친다. 에디터는 파일이 바뀌면 스스로 다시 불러오고, 열린 게임 창을 새로고침한다.
- 화면 구성(Snowha.json)을 고치는 방법은 둘이다. 사용자가 정해 주면 그대로 따르고, 아니면 아래처럼 고른다.
  - 처음 구성하거나 고칠 곳이 많을 때 : Data/Snowha.json 을 직접 고치거나 생성 스크립트로 만든 뒤 reload_project 로 검사한다.
  - 고칠 곳이 적을 때(오브젝트 몇 개 추가·이동, 글자·색 바꾸기) : 편집 도구 add_paper / add_objects / update_items / delete_items.
    에디터에 바로 반영하고 곧바로 저장한다. 한 번 호출 = 사용자의 실행 취소 한 번. 여러 개는 한 번의 호출에 모아서 보낸다.
    값은 Snowha.json 과 같다 (Rotation 라디안, Color 0~1). 이미지 등은 Resource 에 리소스 이름(파일 이름) 또는 번호, 텍스트는 Text/TextStyle.
- engine_doc : 엔진 문서를 원문 그대로 받는다 (에디터를 연결하지 않아도 된다). 위 '엔진 문서' 참고 (작업 시작 때 name = Core).
- editor_status : 작업 전에 열린 프로젝트(이 폴더인지), Paper 목록, 저장하지 않은 편집 여부를 본다.
- get_paper : Paper 하나의 오브젝트 이름·위치·글자를 읽는다 (편집 도구를 쓰기 전에 확인).
- reload_project : Data/Snowha.json 을 고친 뒤 부른다. 형식 오류가 있으면 내용을 돌려주므로 고치고 다시 부른다.
- screenshot_editor : 편집 화면(배치) 이미지. 시안과 비교해 위치·크기를 맞춘다.
- run_game : 게임을 실행해 화면과 오류(스크립트 오류, 404)를 받는다. 로딩이 끝날 때까지 기다린 뒤 seconds 초 더 실행하고 찍는다. 코드를 고친 뒤 확인한다.
- select_item : 바꾼 오브젝트를 에디터에서 선택해 사용자에게 보여 준다.
- 만든 이미지·음악·영상·글꼴 파일 : 이 폴더의 Resources/ 아래(예: Resources/Characters/Hero.png, Resources/Sound/Bgm.m4a)에 복사한 뒤 add_resources 로 경로를 주어 등록한다.
  (place 를 주면 등록하면서 바로 배치. 이미지팩·파티클 정의도 add_resources 로 만든다. 파일 내용은 연결로 보내지 않는다)
- 리소스 삭제 : delete_items 에 resource(종류) + name. Snowha.json 의 등록만 지우고 파일은 남는다. 쓰는 오브젝트가 있으면 거절되므로 함께 지운다.
- 에디터에 저장하지 않은 편집이 있으면(unsavedEdits) 편집 도구는 거절되고, Data/Snowha.json 을 직접 고쳐도 충돌한다. 먼저 사용자에게 저장을 부탁한다.
- 오브젝트·Paper 이름을 바꾸거나 지웠으면 게임 코드의 eDf 참조도 고친다.
