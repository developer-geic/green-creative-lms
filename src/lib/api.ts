import { getServerSession } from "next-auth";
import { getSession } from "next-auth/react";
import { authOptions } from "@/auth";
import { notifyForbidden, notifyUnauthorized } from "@/lib/auth-events";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8880/api/v1";

/** A failed API call. An Error, so `err.message` is the server's own explanation. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let clientAccessToken: string | undefined;

/** Keep client token in sync with SessionProvider to avoid getSession() per request. */
export function setClientAccessToken(token?: string | null) {
  clientAccessToken = token || undefined;
}

async function getToken() {
  if (typeof window === "undefined") {
    const session = await getServerSession(authOptions);
    return session?.accessToken as string | undefined;
  }
  if (clientAccessToken) {
    return clientAccessToken;
  }
  const session = await getSession();
  clientAccessToken = session?.accessToken as string | undefined;
  return clientAccessToken;
}

export async function lmsFetch<T = any>(
  path: string,
  options: RequestInit & { auth?: boolean; formData?: boolean } = {},
): Promise<T> {
  const { auth = true, formData, headers, ...rest } = options;
  const token = auth ? await getToken() : undefined;

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      Accept: "application/json",
      ...(formData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (auth && typeof window !== "undefined") {
      if (res.status === 401) {
        notifyUnauthorized();
      } else if (res.status === 403) {
        notifyForbidden({
          message: json.message || "Bạn chưa được phép làm việc này",
          reason: json.reason || "forbidden",
          missing: json.missing_permissions || [],
          kind: (rest.method || "GET") === "GET" ? "view" : "action",
        });
      }
    }
    // A validation error says more in its first field message than in its title.
    const detail = json.errors ? Object.values(json.errors as Record<string, string[]>)[0]?.[0] : null;
    throw new ApiError(detail || json.message || "Không thực hiện được", res.status, json.errors);
  }

  return json as T;
}

export const lmsApi = {
  lookup: (email: string) =>
    lmsFetch("/lms/auth/lookup", {
      method: "POST",
      body: JSON.stringify({ email }),
      auth: false,
    }),
  requestAccess: (payload: { email: string; name: string }) =>
    lmsFetch("/lms/auth/request-access", {
      method: "POST",
      body: JSON.stringify(payload),
      auth: false,
    }),
  setPassword: (payload: {
    email: string;
    password: string;
    password_confirmation: string;
    name?: string;
  }) =>
    lmsFetch("/lms/auth/set-password", {
      method: "POST",
      body: JSON.stringify(payload),
      auth: false,
    }),
  me: () => lmsFetch("/lms/auth/me"),
  uploadAvatar: (file: File) => {
    const fd = new FormData();
    fd.append("avatar", file);
    return lmsFetch("/lms/auth/avatar", {
      method: "POST",
      body: fd,
      formData: true,
    });
  },
  uploadStudentAvatar: (id: number | string, file: File) => {
    const fd = new FormData();
    fd.append("avatar", file);
    return lmsFetch(`/lms/students/${id}/avatar`, {
      method: "POST",
      body: fd,
      formData: true,
    });
  },
  uploadUserAvatar: (id: number | string, file: File) => {
    const fd = new FormData();
    fd.append("avatar", file);
    return lmsFetch(`/lms/users/${id}/avatar`, {
      method: "POST",
      body: fd,
      formData: true,
    });
  },
  changePassword: (body: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }) =>
    lmsFetch("/lms/auth/change-password", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  dashboard: () => lmsFetch("/lms/dashboard"),
  classes: (query = "") => lmsFetch(`/lms/classes${query}`),
  classDetail: (id: number | string) => lmsFetch(`/lms/classes/${id}`),
  createClass: (body: unknown) =>
    lmsFetch("/lms/classes", { method: "POST", body: JSON.stringify(body) }),
  updateClass: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/classes/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  endClass: (id: number | string) =>
    lmsFetch(`/lms/classes/${id}/end`, { method: "POST" }),
  deleteClass: (id: number | string) =>
    lmsFetch(`/lms/classes/${id}`, { method: "DELETE" }),
  updateClassStatus: (id: number | string, status: string) =>
    lmsFetch(`/lms/classes/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
  students: (query = "") => lmsFetch(`/lms/students${query}`),
  createStudent: (body: unknown) =>
    lmsFetch("/lms/students", { method: "POST", body: JSON.stringify(body) }),
  updateStudent: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/students/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteStudent: (id: number | string) =>
    lmsFetch(`/lms/students/${id}`, { method: "DELETE" }),
  studentDetail: (id: number | string, query = "") =>
    lmsFetch(`/lms/students/${id}${query}`),
  classEnrollments: (classId: number | string) =>
    lmsFetch(`/lms/classes/${classId}/enrollments`),
  createEnrollment: (classId: number | string, body: unknown) =>
    lmsFetch(`/lms/classes/${classId}/enrollments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateEnrollment: (classId: number | string, enrollmentId: number | string, body: unknown) =>
    lmsFetch(`/lms/classes/${classId}/enrollments/${enrollmentId}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteEnrollment: (classId: number | string, enrollmentId: number | string) =>
    lmsFetch(`/lms/classes/${classId}/enrollments/${enrollmentId}`, { method: "DELETE" }),
  catalogPrograms: (includeInactive = false) =>
    lmsFetch(`/lms/catalogs/programs${includeInactive ? "?include_inactive=1" : ""}`),
  catalogCourses: (programId?: number | null, includeInactive = false) => {
    const params = new URLSearchParams();
    if (programId) params.set("program_id", String(programId));
    if (includeInactive) params.set("include_inactive", "1");
    const qs = params.toString();
    return lmsFetch(`/lms/catalogs/courses${qs ? `?${qs}` : ""}`);
  },
  catalogStudentStatuses: (includeInactive = false) =>
    lmsFetch(`/lms/catalogs/student-statuses${includeInactive ? "?include_inactive=1" : ""}`),
  catalogAbsorptionLevels: (includeInactive = false) =>
    lmsFetch(`/lms/catalogs/absorption-levels${includeInactive ? "?include_inactive=1" : ""}`),
  createCatalogProgram: (body: unknown) =>
    lmsFetch("/lms/catalogs/programs", { method: "POST", body: JSON.stringify(body) }),
  updateCatalogProgram: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/catalogs/programs/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteCatalogProgram: (id: number | string) =>
    lmsFetch(`/lms/catalogs/programs/${id}`, { method: "DELETE" }),
  createCatalogCourse: (body: unknown) =>
    lmsFetch("/lms/catalogs/courses", { method: "POST", body: JSON.stringify(body) }),
  updateCatalogCourse: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/catalogs/courses/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteCatalogCourse: (id: number | string) =>
    lmsFetch(`/lms/catalogs/courses/${id}`, { method: "DELETE" }),
  createCatalogStatus: (body: unknown) =>
    lmsFetch("/lms/catalogs/student-statuses", { method: "POST", body: JSON.stringify(body) }),
  updateCatalogStatus: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/catalogs/student-statuses/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteCatalogStatus: (id: number | string) =>
    lmsFetch(`/lms/catalogs/student-statuses/${id}`, { method: "DELETE" }),
  createCatalogAbsorption: (body: unknown) =>
    lmsFetch("/lms/catalogs/absorption-levels", { method: "POST", body: JSON.stringify(body) }),
  updateCatalogAbsorption: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/catalogs/absorption-levels/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteCatalogAbsorption: (id: number | string) =>
    lmsFetch(`/lms/catalogs/absorption-levels/${id}`, { method: "DELETE" }),
  updateUser: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/users/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteUser: (id: number | string) =>
    lmsFetch(`/lms/users/${id}`, { method: "DELETE" }),
  resetUserPassword: (id: number | string) =>
    lmsFetch(`/lms/users/${id}/reset-password`, { method: "POST" }),
  logout: () => lmsFetch("/lms/auth/logout", { method: "POST" }),
  rbacPermissions: () => lmsFetch("/lms/rbac/permissions"),
  rbacRoles: () => lmsFetch("/lms/rbac/roles"),
  rbacRoleOptions: () => lmsFetch("/lms/rbac/roles-options"),
  createRbacRole: (body: unknown) =>
    lmsFetch("/lms/rbac/roles", { method: "POST", body: JSON.stringify(body) }),
  updateRbacRole: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/rbac/roles/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteRbacRole: (id: number | string) =>
    lmsFetch(`/lms/rbac/roles/${id}`, { method: "DELETE" }),
  rbacMenus: () => lmsFetch("/lms/rbac/menus"),
  createRbacMenu: (body: unknown) =>
    lmsFetch("/lms/rbac/menus", { method: "POST", body: JSON.stringify(body) }),
  updateRbacMenu: (id: number | string, body: unknown) =>
    lmsFetch(`/lms/rbac/menus/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteRbacMenu: (id: number | string) =>
    lmsFetch(`/lms/rbac/menus/${id}`, { method: "DELETE" }),
  attendance: (classId: number | string, query = "") =>
    lmsFetch(`/lms/classes/${classId}/attendance${query}`),
  upsertAttendance: (sessionId: number | string, records: unknown[]) =>
    lmsFetch(`/lms/attendance-sessions/${sessionId}/records`, {
      method: "PUT",
      body: JSON.stringify({ records }),
    }),
  progress: (classId: number | string, query = "") =>
    lmsFetch(`/lms/classes/${classId}/progress${query}`),
  upsertProgress: (sessionId: number | string, records: unknown[]) =>
    lmsFetch(`/lms/attendance-sessions/${sessionId}/progress`, {
      method: "PUT",
      body: JSON.stringify({ records }),
    }),
  assessments: (query = "") => lmsFetch(`/lms/assessments${query}`),
  saveAssessment: (body: unknown) =>
    lmsFetch("/lms/assessments", { method: "POST", body: JSON.stringify(body) }),
  deleteAssessment: (id: number | string) =>
    lmsFetch(`/lms/assessments/${id}`, { method: "DELETE" }),
  announcements: (query = "") => lmsFetch(`/lms/announcements${query}`),
  unreadCount: () => lmsFetch("/lms/announcements/unread-count"),
  createAnnouncement: (body: unknown) =>
    lmsFetch("/lms/announcements", { method: "POST", body: JSON.stringify(body) }),
  recallAnnouncement: (id: number | string) =>
    lmsFetch(`/lms/announcements/${id}/recall`, { method: "POST" }),
  markAnnouncementRead: (id: number | string) =>
    lmsFetch(`/lms/announcements/${id}/read`, { method: "POST" }),
  teacherProfile: () => lmsFetch("/lms/teacher-profile"),
  updateTeacherProfile: (body: unknown) =>
    lmsFetch("/lms/teacher-profile", { method: "PUT", body: JSON.stringify(body) }),
  stats: (query = "") => lmsFetch(`/lms/stats${query}`),
  users: (query = "") => lmsFetch(`/lms/users${query}`),
  userDetail: (id: number | string) => lmsFetch(`/lms/users/${id}`),
  classOptions: () => lmsFetch("/lms/class-options"),
  teacherOptions: () => lmsFetch("/lms/teacher-options"),
  approveUser: (id: number | string, lmsRoleId: number) =>
    lmsFetch(`/lms/users/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ lms_role_id: lmsRoleId }),
    }),
  createUser: (body: unknown) =>
    lmsFetch("/lms/users", { method: "POST", body: JSON.stringify(body) }),
  rejectUser: (id: number | string) =>
    lmsFetch(`/lms/users/${id}/reject`, { method: "POST" }),
  reviewProfileRequest: (id: number | string, action: "approve" | "reject", note?: string) =>
    lmsFetch(`/lms/teacher-profile-requests/${id}/review`, {
      method: "POST",
      body: JSON.stringify({ action, review_note: note }),
    }),
  importExcel: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return lmsFetch("/lms/import/excel", {
      method: "POST",
      body: fd,
      formData: true,
    });
  },
};
