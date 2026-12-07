import result from "./changes.result.json";

// scripts/changes.mjs 가 git log 에서 만든 생성물. 화면 id 는 src/screens/<id>.tsx 의 파일 이름
export type TokenChange = { dial: string; from: unknown; to: unknown };
export type Change = { hash: string; date: string; author: string; subject: string; files: string[]; screens: string[]; tokens: TokenChange[] };

export const hasGit: boolean = result.git;
export const changes: Change[] = result.commits as Change[];
export const changesOf = (screen: string) => changes.filter((c) => c.screens.includes(screen));
