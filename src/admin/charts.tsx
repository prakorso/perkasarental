import { fmtNum } from "./mock";

const W = 600, H = 230, PL = 46, PR = 10, PT = 12, PB = 28;
const niceMax = (m: number) => { const p = 10 ** Math.floor(Math.log10(m || 1)); return Math.ceil(m / p * 2) / 2 * p || 1; };
const smooth = (pts: [number, number][]) =>
  pts.map(([x, y], i) => { if (i === 0) return `M${x},${y}`; const [px, py] = pts[i - 1]; const mx = (px + x) / 2; return `C${mx},${py} ${mx},${y} ${x},${y}`; }).join(" ");

export interface Series { name: string; color: string; values: number[]; area?: boolean }

export function LineChart({ labels, series, label, format = fmtNum }: { labels: string[]; series: Series[]; label: string; format?: (n: number) => string }) {
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const x = (i: number) => PL + (i / (labels.length - 1)) * (W - PL - PR);
  const y = (v: number) => PT + (1 - v / max) * (H - PT - PB);
  const ticks = [0, 1, 2, 3, 4].map((t) => (max / 4) * t);
  const step = Math.ceil(labels.length / 7);
  return (
    <figure className="adm-chart">
      <figcaption className="sr-only">{label}</figcaption>
      <div className="adm-legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (<g key={t}><line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} stroke="#ececee" /><text x={PL - 8} y={y(t) + 4} textAnchor="end" className="adm-axis">{format(t)}</text></g>))}
        {labels.map((l, i) => i % step === 0 && <text key={l} x={x(i)} y={H - 8} textAnchor={i === labels.length - 1 ? "end" : "middle"} className="adm-axis">{l}</text>)}
        {series.map((s) => {
          const pts = s.values.map((v, i) => [x(i), y(v)] as [number, number]);
          const d = smooth(pts);
          return (<g key={s.name}>
            {s.area !== false && <path d={`${d} L${x(labels.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={s.color} opacity=".1" />}
            <path d={d} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinecap="round" />
          </g>);
        })}
      </svg>
    </figure>
  );
}

export function BarChart({ labels, series, label, format }: { labels: string[]; series: Series[]; label: string; format: (n: number) => string }) {
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const y = (v: number) => PT + (1 - v / max) * (H - PT - PB);
  const group = (W - PL - PR) / labels.length;
  const bw = Math.min(26, (group - 16) / series.length);
  const ticks = [0, 1, 2, 3, 4].map((t) => (max / 4) * t);
  return (
    <figure className="adm-chart">
      <figcaption className="sr-only">{label}</figcaption>
      <div className="adm-legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (<g key={t}><line x1={PL} x2={W - PR} y1={y(t)} y2={y(t)} stroke="#ececee" /><text x={PL - 8} y={y(t) + 4} textAnchor="end" className="adm-axis">{format(t)}</text></g>))}
        {labels.map((l, i) => {
          const cx = PL + group * i + group / 2;
          return (<g key={l}>
            {series.map((s, j) => <rect key={s.name} x={cx - (bw * series.length) / 2 + j * bw} y={y(s.values[i])} width={bw - 3} height={y(0) - y(s.values[i])} rx="4" fill={s.color} />)}
            <text x={cx} y={H - 8} textAnchor="middle" className="adm-axis">{l}</text>
          </g>);
        })}
      </svg>
    </figure>
  );
}

export function Donut({ data, center, sub }: { data: { label: string; value: number; color: string }[]; center: string; sub: string }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const R = 54, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="adm-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={`${sub}: ${center}`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#f0f0f2" strokeWidth="20" />
        {data.map((d) => {
          const len = (d.value / total) * C; const off = -acc; acc += len;
          return <circle key={d.label} cx="70" cy="70" r={R} fill="none" stroke={d.color} strokeWidth="20" strokeDasharray={`${Math.max(len - 1.5, 0)} ${C}`} strokeDashoffset={off} transform="rotate(-90 70 70)" />;
        })}
        <text x="70" y="68" textAnchor="middle" className="adm-donut__n">{center}</text>
        <text x="70" y="86" textAnchor="middle" className="adm-donut__s">{sub}</text>
      </svg>
      <ul>{data.map((d) => <li key={d.label}><i style={{ background: d.color }} />{d.label}<strong>{Math.round((d.value / total) * 100)}%</strong></li>)}</ul>
    </div>
  );
}
