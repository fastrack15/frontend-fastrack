import api from "../api";

const unwrap = (response) => {
  const body = response.data;
  if (body?.success !== true) {
    throw new Error(body?.message || "Permintaan Admin Panel gagal.");
  }
  return body.data;
};

export async function getDeletedDefects() {
  return unwrap(await api.get("/admin/restore"));
}

export async function restoreDefect(dataId) {
  return unwrap(await api.put(`/admin/restore/${encodeURIComponent(dataId)}`));
}

export async function permanentlyDeleteDefect(dataId) {
  return unwrap(
    await api.delete(`/admin/restore/${encodeURIComponent(dataId)}`),
  );
}

export async function deleteAllDeletedDefects() {
  return unwrap(await api.delete("/admin/restore"));
}

export async function getRuasOptions() {
  return unwrap(await api.get("/admin/ruas"));
}

export async function getUsers() {
  return unwrap(await api.get("/admin/users"));
}

export async function createUser(payload) {
  return unwrap(await api.post("/admin/users", payload));
}

export async function updateUser(userId, payload) {
  return unwrap(await api.put(`/admin/users/${userId}`, payload));
}

export async function deleteUser(userId) {
  return unwrap(await api.delete(`/admin/users/${userId}`));
}

export async function getEvents() {
  return unwrap(await api.get("/admin/events"));
}

export async function createEvent(payload) {
  return unwrap(await api.post("/admin/events", payload));
}

export async function updateEvent(secretId, payload) {
  return unwrap(
    await api.put(`/admin/events/${encodeURIComponent(secretId)}`, payload),
  );
}

export async function deleteEvent(secretId) {
  return unwrap(
    await api.delete(`/admin/events/${encodeURIComponent(secretId)}`),
  );
}

export async function getIssueContractOptions() {
  const { data: ruasResponse } = await api.get("/issues/ruas");
  const ruas = ruasResponse.data ?? [];
  const groups = await Promise.all(
    ruas.map(async (ruas) => {
      const { data } = await api.get("/issues/kontrak", {
        params: { ruas_id: ruas.id },
      });
      return (data.data ?? []).map((contract) => ({
        ...contract,
        ruas_nama: ruas.nama,
        ruas_inisial: ruas.inisial,
      }));
    }),
  );
  return groups.flat();
}
