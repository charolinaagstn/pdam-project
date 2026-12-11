const BASE_URL = "http://localhost:3000/api";

export async function getDashboard() {
  const response = await fetch(`${BASE_URL}/dashboard`);
  const data = await response.json();
  return data;
}

export async function uploadExcel(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${BASE_URL}/upload`, {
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
  const response = await fetch(`${BASE_URL}/pelanggan`);
  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function getProgress() {
  const res = await fetch(`${BASE_URL}/progress`);
  return res.json();
}

export async function kirimPesan() {
  const response = await fetch(`${BASE_URL}/kirim`, {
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
  const response = await fetch(`${BASE_URL}/stop`, {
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
  const response = await fetch(`${BASE_URL}/pelanggan/hapus-semua`, {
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

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengambil riwayat pengiriman.");
  }

  return data;
}

export async function getWhatsAppStatus() {
  const response = await fetch(`${BASE_URL}/whatsapp/status`);
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal mengambil status koneksi WhatsApp.");
  }

  return data;
}

export async function reconnectWhatsApp() {
  const response = await fetch(`${BASE_URL}/whatsapp/reconnect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Gagal menghubungkan ulang WhatsApp.");
  }

  return data;
}
