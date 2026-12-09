# drawio-architecture-design

설명·코드·참고 이미지에서 **편집 가능한 draw.io와 PNG**를 함께 만드는 Codex 스킬. 아키텍처뿐 아니라 흐름도·시퀀스·ERD·상태·계층·주제 관계를 표현한다.

코덱스가 관계·배치·가독성을 설계할 때 참고하는 지침을 중심으로 구성했다. Azure·AWS·Google Cloud의 [공식 아이콘 자료](references/icons.md)를 참고해 필요한 서비스 아이콘을 선택한다. 예제와 JSON 생성 스크립트는 선택적으로 사용할 수 있다.

아키텍처 예제의 공식 컬러 아이콘·읽기 쉬운 한글·명확한 흐름을 기본 스타일 기준으로 삼는다. 코덱스가 내용을 분석하고 좌표와 연결을 설계하며, 렌더러가 그 설계로 이미지를 만든다. [예제의 제작 과정과 배치 기준](references/design-process.md)에 입력 정리부터 최종 검수까지 설명했다.

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="assets/example.png" alt="아키텍처 다이어그램 예제" width="300"><br>
      <b>아키텍처</b><br>
      <a href="assets/example.drawio">draw.io</a> · <a href="assets/example.json">모델</a>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="assets/examples/network.png" alt="네트워크 다이어그램 예제" width="300"><br>
      <b>네트워크</b><br>
      <a href="assets/examples/network.drawio">draw.io</a> · <a href="assets/examples/network.json">모델</a>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="assets/examples/flowchart.png" alt="흐름도 예제" width="300"><br>
      <b>흐름도</b><br>
      <a href="assets/examples/flowchart.drawio">draw.io</a> · <a href="assets/examples/flowchart.json">모델</a>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="assets/examples/sequence.png" alt="시퀀스 다이어그램 예제" width="300"><br>
      <b>시퀀스</b><br>
      <a href="assets/examples/sequence.drawio">draw.io</a> · <a href="assets/examples/sequence.json">모델</a>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="assets/examples/erd.png" alt="ERD 예제" width="300"><br>
      <b>ERD</b><br>
      <a href="assets/examples/erd.drawio">draw.io</a> · <a href="assets/examples/erd.json">모델</a>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="assets/examples/state.png" alt="상태도 예제" width="300"><br>
      <b>상태도</b><br>
      <a href="assets/examples/state.drawio">draw.io</a> · <a href="assets/examples/state.json">모델</a>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="assets/examples/organization.png" alt="조직도 예제" width="300"><br>
      <b>조직도</b><br>
      <a href="assets/examples/organization.drawio">draw.io</a> · <a href="assets/examples/organization.json">모델</a>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="assets/examples/mindmap.png" alt="마인드맵 예제" width="300"><br>
      <b>마인드맵</b><br>
      <a href="assets/examples/mindmap.drawio">draw.io</a> · <a href="assets/examples/mindmap.json">모델</a>
    </td>
    <td></td>
  </tr>
</table>

## Codex에서 사용

저장소를 개인 스킬 디렉터리의 `drawio-architecture` 폴더로 clone한다. 기존 폴더가 있다면 먼저 변경 내용을 확인하고 갱신한다. 스킬 디렉터리는 환경의 `CODEX_HOME/skills` 또는 기본 `~/.codex/skills`다.

```text
git clone https://github.com/dydtjr1128/drawio-architecture-design.git <skills-directory>/drawio-architecture
```

호출 이름은 `$drawio-architecture`다.

```text
$drawio-architecture 스킬로 이 시스템의 서비스와 데이터 흐름을 그려줘.
$drawio-architecture 스킬로 회원가입 절차를 판단 조건이 있는 흐름도로 만들어줘.
$drawio-architecture 스킬로 API 호출 순서를 시퀀스 다이어그램으로 만들어줘.
$drawio-architecture 스킬로 이 테이블 정의의 PK/FK와 관계를 ERD로 정리해줘.
```

## 선택적 CLI

Node.js 20 이상, Playwright 및 Chromium 계열 브라우저가 필요하다. 한글은 시스템에 설치된 Malgun Gothic 또는 Noto Sans CJK 계열 폰트를 사용한다.

```sh
npm ci
npx playwright install chromium
node scripts/build_diagram.mjs assets/examples/flowchart.json --out diagrams/flowchart
node scripts/build_diagram.mjs --list-types
```

Codex가 제공하는 런타임을 사용한다면 패키지를 다시 설치하지 않고 `--module-dir <node_modules>`로 Playwright 위치를 지정할 수 있다. 여러 예제를 렌더링할 때는 `PLAYWRIGHT_MODULE_DIR` 환경변수도 사용할 수 있다. 브라우저 경로는 `--browser`로 지정할 수 있다.

출력은 `.drawio`, 2배 해상도 `.png`, 검사 결과 `.validation.json`이다. 별도 SVG 산출물은 생성하지 않는다. 기존 출력 파일을 바꾸려면 `--force`를 명시한다.

```sh
npm test
npm run examples
```

## 범위

- 도형·제목·본문·필드·아이콘·연결은 개별 편집 객체다. 연결에는 source/target과 부모 관계를 보존한다.
- JSON 모델에서 draw.io와 PNG를 함께 생성한다. PNG는 공유 모델의 Chromium 미리보기이며, draw.io 편집기의 export와 픽셀 단위로 같다는 의미는 아니다. 폰트에 따라 미리보기도 달라질 수 있다.
- 모델은 명시적인 좌표를 사용한다. 자동 레이아웃, SQL 파싱, 완전한 UML 표기 엔진은 제공하지 않는다. 유형별 의미를 정리한 뒤 모델을 구성한다.
- 구조·도형 경계·연결·텍스트 검사를 수행한다. 최종 가독성은 PNG를 열어 추가로 확인한다.
- 예제는 일반화한 설계 샘플이며 특정 운영 환경의 현황을 뜻하지 않는다.

[스킬 지침](SKILL.md) · [유형별 안내](references/types.md) · [모델 형식](references/model.md) · [아이콘 출처·이용 조건](references/icons.md)
