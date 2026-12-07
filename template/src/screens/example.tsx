// 화면 하나 = 파일 하나. meta 는 화면 모음과 (이후) 흐름도가 읽음.
export const meta = {
  id: "example",
  name: "__NAME__ Example",
  next: [] as string[], // 이어지는 화면의 id
};

export default function Example() {
  return (
    <div style={{ padding: "var(--space-4)", display: "grid", gap: "var(--space-3)" }}>
      <h2 style={{ margin: 0, fontSize: "var(--text-xl)" }}>__NAME__</h2>
      <div className="card" style={{ display: "grid", gap: "var(--space-2)" }}>
        <strong>Sample</strong>
        <span style={{ color: "var(--text-muted)", fontSize: "var(--text-sm)" }}>Edit src/screens/example.tsx</span>
      </div>
      <button className="btn">Continue</button>
    </div>
  );
}
