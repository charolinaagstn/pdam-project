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
