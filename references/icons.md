# 아이콘

기본 아이콘: `client`, `download`, `user`, `service`, `database`, `queue`. 제품 브랜드를 뜻하지 않는 일반 구성 요소다.

번들 Azure 아이콘:

| icon 값 | 서비스 |
|---|---|
| azure-gateway | Azure Application Gateway |
| azure-kubernetes | Azure Kubernetes Service |
| azure-event-hubs | Azure Event Hubs |
| azure-storage | Azure Storage Account |
| azure-databricks | Azure Databricks |
| azure-functions | Azure Functions |
| azure-data-factory | Azure Data Factory |

파일은 `assets/icons/`에 있다. 참고 구성도에 사용한 Microsoft 공식 SVG의 원본 바이트를 보존한 자산이며, 최신 모든 Azure 서비스를 포함한 카탈로그는 아니다.

출처 및 이용 조건: [Microsoft Azure architecture icons](https://learn.microsoft.com/en-us/azure/architecture/icons/).
Microsoft는 아키텍처 다이어그램·교육 자료·문서에 이 아이콘의 사용을 허용한다. 아이콘을 변형하거나 자체 서비스의 로고로 사용하지 않는다. 제품 이름을 아이콘 가까이에 표시한다. 새 서비스나 다른 클라우드의 아이콘이 필요하면 해당 공급자의 공식 자료와 이용 조건을 확인한다.

로컬 아이콘을 추가할 때는 JSON의 `icon_path`를 쓴다. 아이콘은 draw.io와 PNG 안에 내장되므로 외부 URL이나 사용자 컴퓨터의 아이콘 경로가 최종 파일에 남지 않는다.
