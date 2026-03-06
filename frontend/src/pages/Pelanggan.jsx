import { useEffect, useState, useCallback } from "react";
import { getPelanggan } from "../services/api";
import Header from "../components/Header";
import UploadSection from "../components/UploadSection";
import PelangganTable from "../components/PelangganTable";
import ProgressPengiriman from "../components/ProgressPengiriman";

function Pelanggan() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getPelanggan();
      setData(result);
    } catch (error) {
      console.error("Gagal mengambil data pelanggan:", error);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <>
      <Header />
      <div className="px-8 py-7 pb-16">
        <ProgressPengiriman />

        <UploadSection onUploadSuccess={fetchData} />
        <PelangganTable data={data} loading={loading} />
      </div>
    </>
  );
}

export default Pelanggan;
