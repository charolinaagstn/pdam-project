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

/* Warna batang chart sesuai jumlah bulan tunggakan (Fluent 2 AA+ ramp) */
const WARNA = {
  1: { batang: "#0f5499", lembut: "#ecf3fa", border: "#b8d2ec", teks: "#0f5499" },
  2: { batang: "#c87000", lembut: "#fff6e5", border: "#f5ce87", teks: "#8a4b00" },
  3: { batang: "#c50f1f", lembut: "#fdf1f1", border: "#f2b6b8", teks: "#a4161a" },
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
      className="rounded-[6px] border border-[#c7cdd6] bg-white px-3 py-2.5 shadow-[var(--f2-shadow-16)]"
      style={{ maxWidth: 250 }}
    >
      <div className="text-[12px] font-semibold text-[#1b2028] leading-snug mb-1">
        {d.fullNama}
      </div>
      <div
        className="text-[15px] font-bold tabular-nums"
        style={{ color: hasTotal ? w.teks : "#525c6a" }}
      >
        {hasTotal ? `Rp ${Number(d.total).toLocaleString("id-ID")}` : "Data belum tersedia"}
      </div>
      <div
        className="mt-1.5 inline-block rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold"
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
  const angle = count > 15 ? -35 : 0;
  const xHeight = count > 15 ? 58 : 30;
  const textAnchor = count > 15 ? "end" : "middle";

  return (
    <div className="f2-panel overflow-hidden">
      <div className="f2-panel-header">
        <div>
          <h3 className="text-[14px] font-bold text-[#1b2028]">
            Statistik Total Tunggakan
          </h3>
          <p className="mt-0.5 text-[12px] text-[#525c6a] tabular-nums">
            Menampilkan {count} dari {data.length.toLocaleString("id-ID")} pelanggan (diurutkan tertinggi)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#374151]">
            {[
              [WARNA[1].batang, "1 Bulan"],
              [WARNA[2].batang, "2 Bulan"],
              [WARNA[3].batang, "3+ Bulan"],
            ].map(([c, l]) => (
              <span key={l} className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-[2px]"
                  style={{ background: c }}
                  aria-hidden="true"
                />
                {l}
              </span>
            ))}
          </div>

          <div
            className="f2-segmented"
            role="group"
            aria-label="Jumlah pelanggan teratas pada grafik"
          >
            {LIMIT_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={limit === n}
                onClick={() => setLimit(n)}
                className="f2-segmented-btn tabular-nums"
              >
                Top {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-3 pb-4 pt-5 sm:px-5" style={{ width: "100%", height: 310 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 6, left: 6 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e7ec" vertical={false} />
            <XAxis
              dataKey="nama"
              tick={{ fill: "#374151", fontSize, fontFamily: "var(--font-utama)" }}
              axisLine={{ stroke: "#c7cdd6" }}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={6}
              angle={angle}
              textAnchor={textAnchor}
              height={xHeight}
            />
            <YAxis
              tickFormatter={formatSumbuY}
              tick={{ fill: "#525c6a", fontSize: 11, fontFamily: "var(--font-utama)" }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip content={<TooltipKustom />} cursor={{ fill: "rgba(15, 84, 153, 0.06)" }} />
            <Bar dataKey="total" radius={[3, 3, 0, 0]} maxBarSize={44} isAnimationActive={false}>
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
