import { useEffect, useState, useRef } from "react";
import { getProgress } from "../services/api";

function ProgressPengiriman() {
  const [data, setData] = useState(null);
  const intervalRef = useRef(null);

  const fetchProgress = async () => {
    try {
      const result = await getProgress();
      setData(result);
    } catch (e) {
      // ignore fetch errors
    }
  };

  useEffect(() => {
    fetchProgress();

    intervalRef.current = setInterval(() => {
      fetchProgress();
    }, 3000); // polling setiap 3 detik

    return () => clearInterval(intervalRef.current);
  }, []);

  // Stop polling jika sudah selesai atau idle
  useEffect(() => {
    if (data && (data.status === "selesai" || data.status === "idle")) {
      clearInterval(intervalRef.current);
    }
  }, [data]);

  if (!data || data.status === "idle") return null;

  const { total, terkirim, gagal, progress, batchSekarang, totalBatch, status } = data;

  const statusLabel = {
    mengirim: "Sedang mengirim...",
    menunggu_batch: `Menunggu batch berikutnya (jeda 15 menit)...`,
    selesai: "Pengiriman selesai!",
  };

  const barColor =
    status === "selesai" ? "bg-green-500" :
    status === "menunggu_batch" ? "bg-yellow-500" :
    "bg-blue-500";

  return (
    <div className="bg-white p-6 rounded-xl shadow mb-6">
      <h2 className="text-lg font-semibold mb-4">
        Progress Pengiriman WhatsApp
      </h2>

      <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
        <div>Total Pelanggan: <b>{total}</b></div>
        <div>Batch: <b>{batchSekarang}</b> dari <b>{totalBatch}</b></div>
        <div>Terkirim: <b className="text-green-600">{terkirim}</b></div>
        <div>Gagal: <b className="text-red-600">{gagal}</b></div>
      </div>

      <div className="w-full bg-gray-200 rounded h-4">
        <div
          className={`${barColor} h-4 rounded transition-all duration-500`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex justify-between items-center mt-2 text-sm">
        <span>{progress}% selesai</span>
        <span className={status === "selesai" ? "text-green-600 font-semibold" : "text-gray-600"}>
          {statusLabel[status] || status}
        </span>
      </div>
    </div>
  );
}

export default ProgressPengiriman;
