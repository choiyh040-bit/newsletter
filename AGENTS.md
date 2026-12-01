<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 사용자에게는 늘 한국어로 말한다

최종 답변뿐 아니라 **작업 중간의 진행 메시지까지 전부 한국어**로 쓴다.
사용자가 여러 번 지적했다(2026-10-15, 10-16). 코드·명령어·파일 이름은 그대로 둔다.

# 개발일지를 남긴다

작업 한 마디가 끝나면 `DEVLOG.md` 맨 위에 항목을 이어 적는다. 한 마디는
커밋 하나가 아니라 "하나의 목표가 끝난 지점"이다. 여러 커밋이 한 항목이 될
수도 있다.

무엇을 했는지가 아니라 **왜 그렇게 했는지**를 적는다. 무엇을 했는지는
`git log`에 있다. 나중에 다시 볼 때 아쉬운 쪽은 언제나 판단의 근거다.

항목에 넣을 것:

- **배경** — 무엇이 문제여서 손댔는가
- **결정과 근거** — 선택지가 여럿이었다면 왜 그것을 골랐는가
- **겪은 문제** — 원인과 해결. 특히 원인이 엉뚱한 곳에 있었던 경우
- **남은 일** — 알면서 안 한 것과 그 이유

빠뜨리기 쉬운 것들:

- 하려다 **안 하기로 한 것**과 그 이유. 나중에 같은 고민을 반복하지 않는다.
- 규칙이나 스펙을 **일부러 다르게 구현한 곳**. 예를 들어 SKILL.md는 `<br>`로
  줄을 끊으라고 하지만 여기서는 줄 배열을 쓴다.
- **저장소 밖에 있는 설정** 때문에 생긴 문제. Vercel 대시보드 설정 같은 것은
  코드를 아무리 봐도 원인을 알 수 없다.

# 제작 규칙

카드뉴스 제작 규칙의 원본은 `.claude/skills/mice-cardnews/SKILL.md`이다.
카드 생성이나 렌더링을 건드리기 전에 먼저 읽는다. 각 규칙이 어느 파일에
구현돼 있는지는 README의 대조표에 있다.

# 테스트가 통과하면 배포까지 한다

사용자가 정한 규칙이다(2026-10-15). 고친 것을 확인하는 테스트가 **모두**
통과하면 묻지 않고 main 에 합쳐 배포하고, **배포된 사이트에서 같은 테스트를
다시** 돌린다. 하나라도 실패하면 합치지 않고 결과부터 보고한다.

- 테스트는 바꾼 곳을 실제로 써 보는 것이다. 빌드·타입 검사만으로는 부족하다.
  화면을 바꿨으면 데스크톱과 **휴대폰 폭(360px 안팎)** 둘 다 본다.
- 배포 사이트: https://cardnewsmaker.com (2026-10-16 가비아에서 산 도메인, www 는 이리로
  넘어감. 예전 주소 https://newsletter-woad-seven.vercel.app 도 그대로 작동. main 에 푸시하면
  Vercel 이 1분 안팎에 새로 만든다).
- Gemini 호출은 할당량을 쓰므로 생성 테스트는 꼭 필요한 만큼만 한다. 화면만
  확인할 때는 이전 생성 결과를 `localStorage` 에 넣어 미리보기를 연다.
