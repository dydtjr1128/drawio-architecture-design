# 공식 아이콘 참고 자료

클라우드·제품 구성도를 그릴 때 해당 공급자의 공식 아이콘과 사용 지침을 참고한다. 코덱스가 대상 서비스에 맞게 선택하며, 특정 서비스 목록이나 고정된 아이콘 팩으로 범위를 제한하지 않는다.

## 공식 출처

| 대상 | 참고할 자료 | 선택 기준 |
|---|---|---|
| Microsoft Azure | [Azure architecture icons](https://learn.microsoft.com/en-us/azure/architecture/icons/) | 공식 SVG와 제품명을 확인한다. 자르기·뒤집기·회전·형태 왜곡을 피하고 제품명을 가까이 표시한다. |
| Amazon Web Services | [AWS architecture icons](https://aws.amazon.com/architecture/icons/) | 공식 Icon package의 해당 서비스 아이콘을 선택한다. 서드파티 도형 라이브러리는 오래된 아이콘이 섞일 수 있으므로 공식 배포본과 대조한다. |
| Google Cloud | [Google Cloud product icons](https://cloud.google.com/icons) | 현행 Core product·Product category 아이콘과 Product icons overview를 확인한다. Legacy console 아이콘을 현행 제품 아이콘으로 혼동하지 않는다. |

다른 제품도 공급자의 공식 아키텍처·브랜드 자료를 우선한다. 새 아이콘이 필요할 때 공식 페이지의 현재 배포본과 이용 조건을 확인한다. 위 링크는 출발점이며 특정 버전을 영구적으로 최신이라고 간주하지 않는다.

## 그림에 적용하는 법

- 공급자와 제품을 먼저 확인한다. Azure Kubernetes Service, Amazon EKS, 일반 Kubernetes를 같은 제품으로 표시하지 않는다. 회사 로고 하나로 서로 다른 모든 서비스를 표현하지 않는다.
- 가능한 경우 공식 SVG를 사용한다. PNG도 충분한 해상도라면 사용할 수 있다. 여기서 말하는 아이콘은 서비스 그림이며 `.ico` 확장자가 필수인 것은 아니다.
- 아이콘의 색·가로세로 비율을 유지하고 일정한 크기의 영역에 맞춘다. 제품명·역할·부가 설명은 아이콘과 분리해 읽기 쉽게 배치한다. 서비스가 같은 경우 그림 안에서 같은 아이콘과 표기를 사용한다.
- 문서에 필요한 서비스만 가져온다. 공식 아이콘을 찾을 수 없으면 일반 도형과 정확한 텍스트를 사용하며, 비슷한 다른 제품 아이콘으로 대신하지 않는다.
- 이미지 생성 도구에는 공식 자료와 참고 이미지의 스타일을 함께 참고시킨다. 정확한 로고 재현이 필요하면 원본 SVG·PNG를 직접 배치하는 제작 방식을 선택한다. 재해석된 로고를 공식 원본으로 설명하지 않는다.
- 편집 가능한 draw.io에서는 아이콘도 개별 이미지 객체로 두고 가능하면 파일 안에 내장한다. 다른 컴퓨터에서 열 때 로컬 경로나 외부 이미지 서버에 의존하지 않도록 한다.

Microsoft와 AWS는 공식 페이지에서 아키텍처 다이어그램·문서 등에 대한 사용 범위를 안내한다. 각 아이콘의 권리와 이용 조건은 공급자의 안내를 따른다. 공급자의 승인·제휴를 뜻하는 표시로 사용하지 않는다.

## 포함된 예제 자산과 보조 스크립트

Azure 예제를 바로 열어볼 수 있도록 `assets/icons/`에 공식 SVG 7개를 포함했다. 별도 서비스 카탈로그나 자동 다운로드 기능은 두지 않는다. 새 구성도는 위 공식 자료에서 필요한 아이콘을 참고해 만든다.

JSON 보조 스크립트를 사용할 때는 `icon_path`에 모델 파일 기준의 로컬 SVG·PNG 경로를 지정하면 된다. 아이콘 원본은 결과 draw.io와 PNG에 내장된다.

```json
{
  "id": "processor", "title": "AWS Lambda", "shape": "card",
  "x": 400, "y": 220, "w": 260, "h": 180,
  "icon_path": "icons/lambda.svg", "details": ["이벤트 처리"]
}
```

기존 Azure 예제의 `icon` 별칭은 `azure-gateway`, `azure-kubernetes`, `azure-event-hubs`, `azure-storage`, `azure-databricks`, `azure-functions`, `azure-data-factory`다. 일반 구성 요소에는 `client`, `download`, `user`, `service`, `database`, `queue`를 사용할 수 있다. 이 별칭 목록은 보조 스크립트의 편의 기능이며 스킬이 그릴 수 있는 서비스의 범위는 아니다.
