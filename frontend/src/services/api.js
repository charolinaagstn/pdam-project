const BASE_URL = "http://localhost:3000/api";

export async function getDashboard() {
  const response = await fetch(`${BASE_URL}/dashboard`);
  const data = await response.json();
  return data;
}