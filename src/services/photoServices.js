import api from "../api";
export async function deletePhoto(dataId, type) {
  const { data } = await api.delete(
    `/photos/${encodeURIComponent(dataId)}/${type}`,
  );
  if (data?.success !== true)
    throw new Error(data?.message || "Gagal menghapus foto.");
  return data.data;
}
