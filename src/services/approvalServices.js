import api from "../api";

export async function approvePendingPhoto(approvedId) {
  const { data } = await api.post(`/approved/${approvedId}/approve`);
  if (!data?.success)
    throw new Error(data?.message || "Gagal menyetujui foto.");
  return data.data;
}

export async function declinePendingPhoto(approvedId) {
  const { data } = await api.post(`/approved/${approvedId}/decline`);
  if (!data?.success) throw new Error(data?.message || "Gagal menolak foto.");
  return data.data;
}
