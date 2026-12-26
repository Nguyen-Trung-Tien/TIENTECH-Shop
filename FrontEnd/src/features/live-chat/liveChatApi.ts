import axiosClient from "../../utils/axiosClient";

export interface LiveChatSessionItem {
  id: string;
  customerName?: string;
  status: "ai" | "waiting_agent" | "active_agent" | "closed";
  aiContextSummary?: string;
  lastMessageAt: string;
  assignedAdminId?: number | null;
}

export interface LiveChatAttachmentItem {
  url: string;
  publicId?: string | null;
  mimeType: string;
  fileName: string;
  size: number;
}

export interface LiveChatMessageItem {
  id: number;
  sessionId: string;
  senderRole: "user" | "ai" | "agent" | "system";
  content: string;
  attachments?: LiveChatAttachmentItem[] | null;
  createdAt: string;
}

export const createHandoffApi = (payload: {
  customerName?: string;
  aiContextSummary?: string;
  initialHistory?: Array<{ role: string; content: string }>;
}) => axiosClient.post("/live-chat/handoff", payload);

export const listLiveChatSessionsApi = (status = "all", page = 1, limit = 10) =>
  axiosClient.get("/live-chat/admin/sessions", { params: { status, page, limit } });

export const deleteLiveChatSessionApi = (sessionId: string) =>
  axiosClient.delete(`/live-chat/${sessionId}`);

export const bulkDeleteLiveChatSessionsApi = (sessionIds: string[]) =>
  axiosClient.post("/live-chat/admin/bulk-delete", { sessionIds });

export const assignLiveChatSessionApi = (sessionId: string) =>
  axiosClient.post(`/live-chat/${sessionId}/assign`);

export const getLiveChatMessagesApi = (sessionId: string, guestToken?: string | null) =>
  axiosClient.get(`/live-chat/${sessionId}/messages`, {
    headers: guestToken ? { "X-Chat-Guest-Token": guestToken } : undefined,
  });

export const uploadLiveChatAttachmentApi = (
  file: File,
  options?: { sessionId?: string | null; guestToken?: string | null }
) => {
  const formData = new FormData();
  formData.append("file", file);
  if (options?.sessionId) {
    formData.append("sessionId", options.sessionId);
  }
  const headers: Record<string, string> = { "Content-Type": "multipart/form-data" };
  if (options?.guestToken) {
    headers["X-Chat-Guest-Token"] = options.guestToken;
  }
  if (options?.sessionId) {
    headers["X-Chat-Session-Id"] = options.sessionId;
  }
  return axiosClient.post("/live-chat/attachments", formData, { headers });
};

export const sendLiveChatMessageApi = (
  sessionId: string,
  content: string,
  guestToken?: string | null,
  attachments: LiveChatAttachmentItem[] = []
) =>
  axiosClient.post(
    `/live-chat/${sessionId}/messages`,
    { content, guestToken, attachments },
    { headers: guestToken ? { "X-Chat-Guest-Token": guestToken } : undefined }
  );

export const closeLiveChatSessionApi = (sessionId: string, guestToken?: string | null) =>
  axiosClient.post(
    `/live-chat/${sessionId}/close`,
    { guestToken },
    { headers: guestToken ? { "X-Chat-Guest-Token": guestToken } : undefined }
  );
