# 유형별 설계와 예제

모든 유형은 같은 모델 형식을 사용한다. `type`은 목적을 표시하며 임의로 의미를 추론해 연결을 추가하지 않는다. 캔버스 좌표는 명시적으로 배치한다. 자동 레이아웃 엔진이나 원본 코드·DB의 자동 역공학 도구는 아니다.

| 유형 | 시작 모델 | 확인할 의미 |
|---|---|---|
| 아키텍처 | [example.json](../assets/example.json) | 서비스 역할, 데이터·조회·제어 분리 |
| 네트워크 | [network.json](../assets/examples/network.json) | 네트워크 경계, 영역, 통신 방향·프로토콜 |
| 흐름도 | [flowchart.json](../assets/examples/flowchart.json) | 판단 조건, 예/아니오, 종료·재시도 |
| 시퀀스 | [sequence.json](../assets/examples/sequence.json) | 시간은 위→아래, 호출·반환, 자기 호출 |
| ERD | [erd.json](../assets/examples/erd.json) | 엔터티, 필드, PK/FK, 관계 수 |
| 상태도 | [state.json](../assets/examples/state.json) | 초기·최종 상태, 전이 이벤트, 실패·재시도 |
| 조직도 | [organization.json](../assets/examples/organization.json) | 보고·소속의 계층, 방향 없는 연결 |
| 마인드맵 | [mindmap.json](../assets/examples/mindmap.json) | 중심 주제, 가지, 의미별 색상 |

## 선택 기준

- 시스템이 **무엇으로 구성되는지**는 architecture 또는 network. 실제 네트워크 근거가 없는 서비스 구성을 VNet·서브넷으로 표현하지 않는다.
- 업무가 **어떤 조건으로 진행되는지**는 flowchart. `decision`의 각 출구에 조건을 표시한다. 시작·종료는 `terminator`가 적합하다.
- 참여자가 **어떤 순서로 호출하는지**는 sequence. `lifeline`의 중앙선에 메시지 시작·끝 점을 붙인다. 동기·비동기 구분은 제공된 계약에 따른다. 기본 `message`는 열린 화살표, `return`은 열린 화살표의 점선이다. UML의 모든 실행 명세·활성화 표기를 자동 지원한다고 주장하지 않는다.
- 데이터가 **어떻게 연결되는지**는 erd. `entity.fields`에 PK/FK·자료형을 적고 `relationship` 라벨로 `1 : N` 등의 카디널리티를 표시한다. 전용 crow's-foot 기호나 SQL 파서가 제공되는 것은 아니다.
- 대상이 **어떤 상태로 변하는지**는 state. 초기 상태는 채운 `circle`, 최종 상태는 `final`을 사용한다. 전이 라벨은 이벤트·조건을 표현한다.
- **책임·소속**은 organization, **주제·분류**는 mindmap. 후자는 `routing: straight`, `end_arrow: none`으로 방사형 가지를 만들 수 있다.

## 확장

CI/CD, ETL, 인증 흐름, 배포 토폴로지, 의사결정 트리, 업무 swimlane은 위 유형과 그룹·도형을 조합한다. 새로운 `type`을 무작정 늘리는 대신 목적과 표기법을 먼저 정한다. 프로젝트 고유 관계에는 `edge_styles`로 이름·색·점선·시작/끝 화살표를 정의한다. 추가 도형이 필요하면 SVG 미리보기와 draw.io 객체를 모두 구현하고 구조 검사·렌더링 검증을 함께 추가한다.
