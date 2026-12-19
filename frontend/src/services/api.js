const BASE_URL = "http://localhost:3000/api";

let authProvider = null;

export function setAuthContextProvider(provider) {
  authProvider = provider;
}

async function buildAuthHeaders(extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (authProvider) {
    try {
      if (typeof authProvider.getToken === "function") {
        const token = await authProvider.getToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }
      if (authProvider.adminIdentity) {
        headers["X-Admin-User"] = authProvider.adminIdentity;
      }
    } catch {
      // Abaikan jika token tidak tersedia saat fallback
    }
  }
  return headers;
}

async function apiFetch(url, options = {}) {
  const headers = await buildAuthHeaders(options.headers || {});
  return fetch(url, {
    ...options,
    headers,
  });
}

export async function downloadBlobFromApi(pathWithQuery, fallbackFilename) {
  const response = await apiFetch(`${BASE_URL}${pathWithQuery}`);
  if (!response.ok) {
    let errMsg = "Gagal mengunduh file.";
    try {
      const errData = await response.json();
      if (errData?.error) errMsg = errData.error;
    } catch {
      // bukan JSON
    }
    throw new Error(errMsg);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function getDashboard() {
  const response = await apiFetch(`${BASE_URL}/dashboard`);
  const data = await response.json();
  return data;
}

export async function uploadExcel(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiFetch(`${BASE_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengupload file");
  }

  return data;
}

export async function getPelanggan() {
  const response = await apiFetch(`${BASE_URL}/pelanggan`);
  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function getProgress() {
  const res = await apiFetch(`${BASE_URL}/progress`);
  return res.json();
}

export async function kirimPesan() {
  const response = await apiFetch(`${BASE_URL}/kirim`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function stopPengiriman() {
  const response = await apiFetch(`${BASE_URL}/stop`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function hapusSemuaData() {
  const response = await apiFetch(`${BASE_URL}/pelanggan/hapus-semua`, {
    method: "DELETE",
  });
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal menghapus data.");
  }

  return data;
}

export async function getRiwayat(params = {}) {
  const searchParams = new URLSearchParams();

  if (params.search && String(params.search).trim() !== "") {
    searchParams.set("search", String(params.search).trim());
  }
  if (
    params.status &&
    String(params.status).trim() !== "" &&
    params.status !== "semua"
  ) {
    searchParams.set("status", String(params.status).trim());
  }
  if (params.tanggal_mulai) {
    searchParams.set("tanggal_mulai", params.tanggal_mulai);
  }
  if (params.tanggal_akhir) {
    searchParams.set("tanggal_akhir", params.tanggal_akhir);
  }
  if (params.page) {
    searchParams.set("page", String(params.page));
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }

  const queryString = searchParams.toString();
  const url = `${BASE_URL}/pengiriman${queryString ? `?${queryString}` : ""}`;

  const response = await apiFetch(url);
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengambil riwayat pengiriman.");
  }

  return data;
}

export async function getWhatsAppStatus() {
  const response = await apiFetch(`${BASE_URL}/whatsapp/status`);
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengambil status koneksi WhatsApp.");
  }

  return data;
}

export async function reconnectWhatsApp() {
  const response = await apiFetch(`${BASE_URL}/whatsapp/reconnect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal menghubungkan ulang WhatsApp.");
  }

  return data;
}

// ── API Modul Status Tindak Lanjut ──

export async function getTindakLanjut(params = {}) {
  const searchParams = new URLSearchParams();
  for (const key of [
    "search",
    "bulan",
    "status_pembayaran",
    "status_tindak_lanjut",
    "kandidat",
    "tanggal_mulai",
    "tanggal_akhir",
    "page",
    "limit",
  ]) {
    const val = params[key];
    if (val !== undefined && val !== null && String(val).trim() !== "" && val !== "semua") {
      searchParams.set(key, String(val).trim());
    }
  }
  const qs = searchParams.toString();
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut${qs ? `?${qs}` : ""}`);
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengambil data status tindak lanjut.");
  }
  return data;
}

export async function getDetailTindakLanjut(id) {
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut/${id}`);
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengambil detail tindak lanjut.");
  }
  return data;
}

export async function terbitkanDokumenTindakLanjut(id, formData) {
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut/${id}/dokumen`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal menyimpan dokumen tindak lanjut.");
  }
  return data;
}

export async function updateStatusPelaksanaanDokumen(dokumenId, formData) {
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut/dokumen/${dokumenId}/status`, {
    method: "PATCH",
    body: formData,
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal memperbarui status pelaksanaan.");
  }
  return data;
}

export async function verifikasiPembayaranTindakLanjut(id, payload) {
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut/${id}/verifikasi-pembayaran`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal menyimpan verifikasi pembayaran.");
  }
  return data;
}

export async function tambahKeTindakLanjut(pelangganId) {
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut/tambah-dari-pelanggan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pelanggan_id: pelangganId }),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal menambahkan pelanggan ke pemantauan.");
  }
  return data;
}

export async function getKonfigurasiTindakLanjut() {
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut/konfigurasi`);
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengambil konfigurasi tindak lanjut.");
  }
  return data;
}

export async function updateKonfigurasiTindakLanjut(payload) {
  const response = await apiFetch(`${BASE_URL}/tindak-lanjut/konfigurasi`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal memperbarui konfigurasi tindak lanjut.");
  }
  return data;
}

export async function eksporLaporanExcel({ jenis, tanggal_mulai, tanggal_akhir, status }) {
  const searchParams = new URLSearchParams();
  searchParams.set("jenis", jenis);
  if (tanggal_mulai) searchParams.set("tanggal_mulai", tanggal_mulai);
  if (tanggal_akhir) searchParams.set("tanggal_akhir", tanggal_akhir);
  if (status && status !== "semua") searchParams.set("status", status);

  const today = new Date().toISOString().slice(0, 10);
  return downloadBlobFromApi(
    `/laporan/ekspor?${searchParams.toString()}`,
    `laporan_${jenis}_${today}.xlsx`,
  );
}
