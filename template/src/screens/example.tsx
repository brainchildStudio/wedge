import { t } from "../copy";
import { Button, Card } from "../components";
import "./sample.css";

// 화면 하나 = 파일 하나. meta 는 화면 모음과 (이후) 흐름도가 읽음.
export const meta = {
  id: "example",
  name: "__NAME__ Example",
  next: ["list"], // 이어지는 화면: "id" 또는 { to: "id", when: "조건 문구" }
};

export default function Example() {
  const c = t.screens.samples.example;
  return (
    <div className="sx">
      <p className="sx-eyebrow">{c.eyebrow}</p>
      <h2 className="sx-title">__NAME__</h2>
      <Card title={c.cardTitle}>
        <span>{c.cardBody}</span>
      </Card>
      <div className="sx-actions">
        <Button>{c.action}</Button>
      </div>
    </div>
  );
}
