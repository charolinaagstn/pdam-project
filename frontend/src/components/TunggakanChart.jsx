import { useState, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";

const WARNA = {
  1: { batang: "#6366f1", lembut: "#eef2ff", border: "#c7d2fe", teks: "#4338ca" },
  2: { batang: "#f59e0b", lembut: "#fffbeb", border: "#fde68a", teks: "#92400e" },
  3: { batang: "#f43f5e", lembut: "#fff1f2", border: "#fecdd3", teks: "#be123c" },
};

const LIMIT_OPTIONS = [10, 20, 50];

const TooltipKustom = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const w = WARNA[d.bulan] || WARNA[3];
  const hasTotal = d.total !== null && d.total !== undefined;
  const hasBulan = d.bulan !== null && d.bulan !== undefined;
  return (
    <div
      className="rounded-xl border border-[#e6e9f2] bg-white px-3.5 py-3 shadow-[var(--pm-shadow-popover)]"
      style={{ maxWidth: 250 }}
    >
      <div className="text-[12.5px] font-semibold text-[#111827] leading-snug mb-1">
        {d.fullNama}
      </div>
      <div
        className="text-[16px] font-semibold tabular-nums"
        style={{ color: hasTotal ? w.teks : "#64748b" }}
      >
        {hasTotal ? `Rp ${Number(d.total).toLocaleString("id-ID")}` : "Belum tersedia"}
      </div>
      <div
        className="mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
        style={{ background: w.lembut, borderColor: w.border, color: w.teks }}
      >
        {hasBulan ? `${d.bulan} bulan tunggakan` : "Bulan belum tersedia"}
      </div>
    </div>
  );
};

function formatSumbuY(v) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)} jt`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)} rb`;
  return v;
}

function namaLabel(nama, maxLen) {
  if (!nama) return "";
  const kata = nama.trim().split(/\s+/)[0];
  if (kata.length <= maxLen) return kata;
  return `${kata.slice(0, maxLen - 1)}…`;
}

export default function TunggakanChart({ data }) {
  const [limit, setLimit] = useState(20);

  const sorted = useMemo(() => {
    if (!data?.length) return [];
    return [...data].sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
  }, [data]);

  if (!sorted.length) return null;

  const sliced = sorted.slice(0, limit);
  const count = sliced.length;
  const maxLabelLen = count > 30 ? 6 : count > 15 ? 8 : 11;

  const chartData = sliced.map((item, i) => ({
    idx: i + 1,
    nama: namaLabel(item.nama, maxLabelLen),
    fullNama: item.nama,
    total: item.total,
    bulan: item.bulan,
  }));

  const fontSize = count > 30 ? 10 : count > 15 ? 11 : 12;
  const angle = count > 15 ? -32 : 0;
  const xHeight = count > 15 ? 56 : 32;
  const textAnchor = count > 15 ? "end" : "middle";

  return (
    <div className="pm-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eef0f6] px-6 py-5">
        <div>
          <h3 className="text-[15px] font-semibold text-[#111827] tracking-tight">
            Peringkat Total Tunggakan
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[#64748b] tabular-nums">
            {count} dari {data.length.toLocaleString("id-ID")} pelanggan tertinggi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#475569]">
            {[
              [WARNA[1].batang, "1 Bulan"],
              [WARNA[2].batang, "2 Bulan"],
              [WARNA[3].batang, "3+ Bulan"],
            ].map(([c, l]) => (
              <span key={l} className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: c }}
                  aria-hidden="true"
                />
                {l}
              </span>
            ))}
          </div>

          <div
            className="pm-tabs"
            role="group"
            aria-label="Jumlah pelanggan teratas pada grafik"
          >
            {LIMIT_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={limit === n}
                onClick={() => setLimit(n)}
                className="pm-tab min-h-[30px] px-3 text-[12px] tabular-nums"
              >
                Top {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 pb-6 pt-6 sm:px-6" style={{ width: "100%", height: 316 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 8, left: 4 }}>
            <CartesianGrid strokeDasharray="3 4" stroke="#eef0f6" vertical={false} />
            <XAxis
              dataKey="nama"
              tick={{ fill: "#64748b", fontSize, fontFamily: "var(--font-sans)" }}
              axisLine={{ stroke: "#e6e9f2" }}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={6}
              angle={angle}
              textAnchor={textAnchor}
              height={xHeight}
            />
            <YAxis
              tickFormatter={formatSumbuY}
              tick={{ fill: "#64748b", fontSize: 11.5, fontFamily: "var(--font-sans)" }}
              axisLine={false}
              tickLine={false}
              width={58}
            />
            <Tooltip content={<TooltipKustom />} cursor={{ fill: "rgba(99, 102, 241, 0.06)" }} />
            <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={42} isAnimationActive={false}>
              {chartData.map((entry, i) => {
                const w = WARNA[entry.bulan] || WARNA[3];
                return <Cell key={i} fill={w.batang} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
