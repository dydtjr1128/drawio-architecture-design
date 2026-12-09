# 배치 모델

UTF-8 JSON 하나가 편집 원본과 PNG의 공통 입력이다. 모든 좌표는 **캔버스 절대 좌표**, 단위는 논리 픽셀이다. draw.io에서는 부모의 위치를 뺀 상대 좌표로 변환한다.

```json
{
  "title": "서비스 아키텍처",
  "width": 1200,
  "height": 650,
  "groups": [{"id":"env", "title":"운영 환경 · 논리 구성", "x":40, "y":100, "w":1120, "h":440}],
  "nodes": [
    {"id":"api", "parent":"env", "x":100, "y":200, "w":260, "h":190,
     "title":"수집 API", "details":["HTTP 수신·검증"], "icon":"service"},
    {"id":"store", "parent":"env", "x":600, "y":200, "w":260, "h":190,
     "title":"원본 저장소", "details":["일자별 파일"], "icon":"database"}
  ],
  "edges": [{"id":"publish", "source":"api", "target":"store", "kind":"data",
    "points":[[360,295],[600,295]],
    "label":{"text":"파일 게시", "x":390, "y":250, "w":180, "h":30}}],
  "legend":[{"kind":"data","text":"데이터 이동"}]
}
```

## 필드

- 최상위: `type`(기본 architecture), `title`, `width`, `height`, `groups`(선택), `nodes`, `edges`, `legend`(선택). 지원 type은 architecture/network/flowchart/sequence/erd/state/organization/mindmap. `subtitle`은 짧은 기준일·설명이며 생략 가능하다. `footer`도 선택이다.
- `font_family`: 기본 `Malgun Gothic, Noto Sans KR, sans-serif`. PNG와 draw.io에 사용 가능한 한글 폰트를 선택한다.
- ID: 영문자로 시작하는 영문·숫자·밑줄·하이픈. 그룹·노드·연결 전체에서 중복 불가. 내부 편집 객체에는 별도 접두사가 붙는다.
- 그룹: `id`, `title`, `x/y/w/h`. `parent`를 지정하면 실제 중첩 그룹. 선택 스타일은 `fill`, `stroke`, `dashed`.
- 노드: `id`, `title`, `x/y/w/h`, `parent`(선택), `details`(문자열 배열), `shape`(선택). architecture/network의 기본 shape은 card, 나머지는 process. `icon`·`icon_path`는 card/actor에 사용하며 로컬 SVG·PNG를 최종 파일에 내장한다.
- shape: `card`, `process`, `decision`, `terminator`, `ellipse`, `circle`, `final`, `entity`, `lifeline`, `actor`, `badge`. `fill`, `stroke`, `title_size`, `detail_size`로 개별 스타일을 바꿀 수 있다. circle/final은 가로·세로가 같아야 한다. 빈 초기 상태 원은 title을 빈 문자열로 둔다.
- entity: `fields` 문자열 배열이 편집 가능한 개별 필드 행이 된다. `header_h`(42), `row_height`(28)로 구획 크기 조정. 예: `["PK id: UUID", "FK user_id: UUID"]`.
- lifeline: `header_h`(56) 아래 중앙선에 메시지를 연결한다. 연결점의 x는 `node.x + node.w/2`, y는 헤더 아래부터 도형 하단까지다. 중간 생명선을 메시지가 통과하는 것은 허용한다.
- 글자 스타일: 노드의 `title_size`(기본 20), `detail_size`(17), `title_y`(66), `title_h`(28), `detail_y`(95), `line_height`(24), `icon_size`(48). `title_y/detail_y`는 카드 상단부터의 라벨 영역 시작 위치다. 설명이 길면 details 배열의 여러 줄로 나누고 카드 높이를 늘린다. 제목을 두 줄로 쓰면 `title_h`와 `detail_y`도 함께 늘린다.
- 노드의 `badge`: 카드 위의 짧은 표기. 문자열 또는 `{ "text":"Auto Scaling", "h":30, "size":16 }`.
- 카드 안의 작은 기능 영역: 별도 노드에 `appearance:"badge"`, `parent:"카드 ID"`, `title`, `x/y/w/h`를 지정한다. 연결선의 실제 대상이 될 수 있다. 예제의 SFTP 기능 참고.
- 연결: `id`, `source`, `target`, `kind`, `points`. 기본 kind는 data, 기본 제공 종류는 data/analysis/control/flow/message/return/transition/relationship/hierarchy. `edge_styles`에 새 종류를 정의할 수 있다.
- `routing`: 기본 orthogonal. 대각선 가지는 straight로 명시한다. 시작·끝은 실제 도형 경계(마름모·타원의 외곽 포함)에 있어야 하며 생명선은 중앙선의 해당 시점에 붙인다. 자기 연결도 가능하다.
- `edge_styles`: `{ "dependency": { "color":"#526477", "dashed":true, "end_arrow":"open", "start_arrow":"none", "width":2.3 } }`. 화살표는 none/block/open/diamond/oval. 연결 개별 `style`로 덮어쓸 수 있다. relationship/hierarchy의 기본 끝 화살표는 none이다.
- 연결 라벨: `{text,x,y,w,h,align?,size?}`. `align`은 left/center/right, 기본 center. 선을 따라 긴 설명을 흩뿌리지 말고 충분한 라벨 영역을 잡는다.
- 자유 주석: `annotations` 배열에 `{id,text,x,y,w,h,size?,color?,bold?,align?,parent?}`. 좌표는 동일하게 절대 좌표다.
- 색상: 최상위 `colors`에 `data`, `analysis`, `control` 색을 선택적으로 덮어쓸 수 있다.
- `theme`: `ink`, `muted`, `border`, `fill`로 전체 글자·테두리·도형 색을 바꿀 수 있다. 개별 노드 스타일이 우선한다.
- 범례: `legend` 항목은 `{kind,text}`이며 기본 위치는 하단. 항목별 `x`, `y`, `w`로 위치·텍스트 폭 조정 가능하다. legend 영역까지 캔버스를 확보한다.

## 실행 옵션

```text
node <skill>/scripts/build_diagram.mjs <model.json> --out <folder>/architecture
node <skill>/scripts/build_diagram.mjs <model.json> --out <folder>/architecture --scale 2 --module-dir <node_modules> --force
```

- `--out`: `.drawio`/`.png`/`.validation.json`을 붙일 접두 경로. 기본은 입력 JSON의 확장자를 뺀 경로.
- `--scale`: PNG 배율, 기본 2. 논리 캔버스 2200 × 1270이면 PNG 4400 × 2540.
- `--module-dir`: Playwright 패키지가 있는 `node_modules`. 패키지를 매번 새로 설치하기 전에 제공된 런타임을 확인한다.
- `--browser`: Chromium 계열 실행 파일. 없으면 Playwright 브라우저 또는 설치된 Chrome·Edge를 사용한다.
- `--force`: 지정한 결과 세 파일의 덮어쓰기 허용. 다른 파일은 지우지 않는다.

검사는 ID·부모 관계, 포함 경계, 카드 겹침, 직교 연결, 연결점, 관련 없는 카드 통과, 실제 폰트로 렌더링한 텍스트의 영역 초과·겹침을 확인한다. 보고서가 경고를 내면 원인을 확인한다. 여러 가지 의미의 선이 교차하는 배치나 눈에 잘 안 읽히는 크기는 사람이 PNG를 보며 추가로 조정한다.

형식 근거: draw.io의 그래프 객체·도형·화살표는 [mxGraph 상수](https://github.com/jgraph/mxgraph/blob/master/javascript/src/js/util/mxConstants.js)와 [마커 구현](https://github.com/jgraph/mxgraph/blob/master/javascript/src/js/shape/mxMarker.js)의 이름을 사용한다. 노드·라벨·필드·생명선은 개별 편집 객체이며 PNG를 배경으로 넣지 않는다.
