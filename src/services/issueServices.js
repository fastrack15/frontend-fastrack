import api from "../api";

export async function getIssueAccess() {
  const { data } = await api.get("/issues/access");
  return data.data ?? { all: false, contracts: [] };
}

export async function getRuases() {
  const { data } = await api.get("/issues/ruas");
  return data.data ?? [];
}
export async function getContracts(ruasId) {
  if (!ruasId) return [];
  const { data } = await api.get("/issues/kontrak", {
    params: { ruas_id: ruasId },
  });
  return data.data ?? [];
}
export async function getIssues() {
  const { data } = await api.get("/issues");
  return data.data ?? [];
}
export async function createIssue(payload) {
  const { data } = await api.post("/issues", payload);
  return data;
}
export async function updateIssue(issueKey, payload) {
  const { data } = await api.put(`/issues/${issueKey}`, payload);
  return data;
}
export async function getIssueHistory(issueKey) {
  const { data } = await api.get(`/issues/${issueKey}/history`);
  return data.data ?? [];
}
export async function deleteIssue(issueKey) {
  const { data } = await api.delete(`/issues/${issueKey}`);
  return data;
}
