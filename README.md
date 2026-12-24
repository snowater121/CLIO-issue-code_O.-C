# CLIO: THE LAST BROADCAST (오류 코드 O>C)

1997년 대학 연구실을 배경으로 한 웹 공포 방탈출 게임입니다.

## 실행

Node.js가 필요합니다. API 키나 환경 변수는 필요 없습니다.

```bash
npm install
npm run dev
```

`main`에 올리면 GitHub Actions가 빌드해서 `gh-pages`에 배포합니다.

## CLIO의 대사

대화창에서 CLIO가 하는 말은 모두 `src/clioTalk.ts`에 적혀 있습니다. 바깥 AI 서비스는 쓰지 않습니다.

- `TOPICS`: 플레이어의 말을 위에서부터 맞춰 보고, 처음 맞은 주제의 대사로 답합니다. 비교할 때는 띄어쓰기를 지우고 소문자로 바꿉니다.
- `byMood`: 진행 단계에 따라 CLIO의 말투가 달라지는 주제에 씁니다.
- `FALLBACK`: 아무 주제에도 걸리지 않았을 때의 대답입니다.
- `SUGGESTIONS`: 대화창에 뜨는 추천 질문입니다.
