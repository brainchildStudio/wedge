import config from "../studio.config.json";

const ko = {
  nav: { home: "홈", tokens: "토큰", components: "컴포넌트", screens: "화면", rules: "규칙" },
  home: {
    title: "AI 에게 맡기기",
    lead: "화면을 고르고 바꿀 내용을 적으면, 에이전트가 바로 고칠 수 있는 요청문 생성",
    screen: "화면",
    ask: "바꿀 내용",
    askPlaceholder: "예: 버튼을 아래쪽에 고정",
    preview: "요청문 미리보기",
    copy: "요청문 복사",
    soon: "준비 중",
    noScreen: "화면 없음",
    template: (file: string, ask: string) =>
      `화면 파일: ${file}\n읽을 것: DESIGN.md, llms.txt, src/tokens.css\n요청: ${ask || "(바꿀 내용을 적어 주세요)"}\n지킬 것: 색·간격·글자 크기는 토큰만 사용`,
  },
  tokens: {
    title: "토큰",
    lead: "브랜드 색 하나와 몇 가지 다이얼에서 만들어진 값 표. 값은 tokens/tokens.json 의 다이얼로만 변경",
    dials: "다이얼",
    color: "색",
    colorHint: "밝게 / 어둡게 값",
    ramp: "단계",
    other: "간격 · 글자 크기 · 반경",
    theme: "어둡게 보기",
    todo: "다이얼 조절과 내보내기는 이후 단계에서 추가",
  },
  components: {
    title: "컴포넌트",
    lead: "컴포넌트 목록과 상태별 견본이 놓일 자리",
    empty: "아직 등록된 컴포넌트 없음",
    hint: "src/components 에 파일을 더하면 이 목록에 나타나게 할 예정",
  },
  screens: {
    title: "화면",
    lead: "화면 하나는 파일 하나. src/screens 의 파일이 여기에 모임",
    next: "다음 화면",
    none: "없음",
    phone: "폰",
    pc: "PC",
    file: "파일",
  },
  rules: {
    title: "규칙",
    lead: "AI 와 팀이 함께 지키는 규칙 요약. 전문은 DESIGN.md",
    items: [
      "색은 토큰으로만 사용, hex 값을 코드에 직접 쓰지 않음",
      "간격은 4의 배수 단계, 글자 크기는 정해진 단계만 사용",
      "누르는 것의 높이는 44px 이상",
      "버튼과 라벨은 명사형, 설명 문장은 한 화면 안에서 말투 통일",
      "긴 줄표(em-dash)와 세리프 글꼴 사용 금지",
    ],
    lint: "규칙 검사 결과",
    lintEmpty: "검사기는 이후 단계에서 연결",
  },
};

const en: typeof ko = {
  nav: { home: "Home", tokens: "Tokens", components: "Components", screens: "Screens", rules: "Rules" },
  home: {
    title: "Hand it to the AI",
    lead: "Pick a screen and describe the change to get a request an agent can act on right away",
    screen: "Screen",
    ask: "Change",
    askPlaceholder: "e.g. Pin the button to the bottom",
    preview: "Request preview",
    copy: "Copy request",
    soon: "Coming soon",
    noScreen: "No screens",
    template: (file, ask) =>
      `Screen file: ${file}\nRead: DESIGN.md, llms.txt, src/tokens.css\nRequest: ${ask || "(describe the change)"}\nRules: use tokens only for color, spacing and type size`,
  },
  tokens: {
    title: "Tokens",
    lead: "Values generated from one brand color and a few dials. Change values only through the dials in tokens/tokens.json",
    dials: "Dials",
    color: "Color",
    colorHint: "light / dark values",
    ramp: "Steps",
    other: "Spacing, type size, radius",
    theme: "Preview dark",
    todo: "Dial controls and export come in a later step",
  },
  components: {
    title: "Components",
    lead: "A list of components with state samples goes here",
    empty: "No components registered yet",
    hint: "Files added under src/components are planned to appear in this list",
  },
  screens: {
    title: "Screens",
    lead: "One screen is one file. Files in src/screens gather here",
    next: "Next screens",
    none: "None",
    phone: "Phone",
    pc: "Desktop",
    file: "File",
  },
  rules: {
    title: "Rules",
    lead: "A summary of the rules the team and the AI follow together. Full text in DESIGN.md",
    items: [
      "Use tokens for color, never raw hex values in code",
      "Spacing uses multiples of 4, type sizes use the defined steps only",
      "Touch targets are at least 44px tall",
      "Keep one voice for copy within a screen",
      "No em-dashes and no serif fonts",
    ],
    lint: "Lint results",
    lintEmpty: "The linter is connected in a later step",
  },
};

export const t = config.lang === "en" ? en : ko;
export const studioName: string = config.name;
