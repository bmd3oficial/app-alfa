import type {
  PermissionGroupDto,
  PermissionGroupWithPermissionsDto,
} from "@alfa/contracts/identity/permission-groups";
import type { PermissionDto } from "@alfa/contracts/identity/permissions";
import type { IdentityUserDto } from "@alfa/contracts/identity/users";
import { createAxiosInstance } from "./axios-config";
import { edenApi, unwrapEdenResponse } from "./api/eden-client";
import { unwrapResponse } from "./api-helpers";

interface UserData {
  email: string;
  password: string;
  full_name?: string;
  name?: string;
  contato?: string;
  is_active?: boolean;
  role?: string;
  status?: string;
  image?: string | null;
  emailVerified?: boolean;
  permission_group_ids?: number[];
}

interface PasswordData {
  new_password: string;
  confirm_password: string;
}

interface PermissionGroupData {
  name?: string;
  description?: string;
  active?: boolean;
  permission_ids?: number[];
  permissionIds?: number[];
}

// Use the centralized axios instance with all interceptors
const api = createAxiosInstance();

type LegacyUserListItem = {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: string;
  status: string;
  cpf: string;
  endereco: string;
  inscricao: string;
  numero: string;
  contato: string;
  image?: string | null;
  emailVerified?: boolean;
  created_at?: string;
  updated_at?: string;
};

type LegacyPermission = PermissionDto & {
  created_at: string;
};

type LegacyPermissionGroup = PermissionGroupWithPermissionsDto & {
  created_at: string;
  updated_at: string;
  permissions: LegacyPermission[];
};

function normalizeUserForLegacyUi(user: IdentityUserDto): LegacyUserListItem {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: "Usuário",
    permissions: "",
    status: "Ativo",
    cpf: "",
    endereco: "",
    inscricao: "",
    numero: "",
    contato: "",
    image: user.image,
    emailVerified: user.emailVerified,
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

function normalizePermission(permission: PermissionDto): LegacyPermission {
  return {
    ...permission,
    created_at: permission.createdAt,
  };
}

function normalizePermissionGroup(group: PermissionGroupWithPermissionsDto): LegacyPermissionGroup {
  return {
    ...group,
    created_at: group.createdAt,
    updated_at: group.updatedAt,
    permissions: group.permissions.map(normalizePermission),
  };
}

async function getPermissionGroupWithPermissions(id: number): Promise<LegacyPermissionGroup> {
  const response = await edenApi.api.v1["permission-groups"]({ id }).get();
  const group = unwrapEdenResponse<PermissionGroupWithPermissionsDto>(
    response,
    "Erro ao carregar grupo de permissões"
  );
  return normalizePermissionGroup(group);
}

function getPermissionIdsFromLegacyPayload(groupData: PermissionGroupData): number[] | undefined {
  if (Array.isArray(groupData.permissionIds)) {
    return groupData.permissionIds;
  }
  if (Array.isArray(groupData.permission_ids)) {
    return groupData.permission_ids;
  }
  return undefined;
}

// Auth services — BetterAuth (session cookies, JSON body)
export const authService = {
  login: async (email: string, password: string) => {
    const response = await api.post("/api/v1/auth/login", { email, password });
    return response.data;
  },
  register: async (userData: UserData) => {
    const response = await api.post("/api/v1/auth/register", {
      email: userData.email,
      password: userData.password,
      name: userData.full_name || userData.name || userData.email,
    });
    return response.data;
  },
  requestPasswordReset: async (email: string) => {
    const response = await api.post("/api/v1/auth/forgot-password", { email });
    return response.data;
  },
  resetPassword: async (
    token: string,
    newPassword: string,
    confirmPassword: string
  ) => {
    if (newPassword !== confirmPassword) {
      throw new Error("As senhas não coincidem");
    }
    const response = await api.post("/api/v1/auth/reset-password", {
      token,
      password: newPassword,
    });
    return response.data;
  },
  logout: async () => {
    const response = await api.post("/api/v1/auth/logout");
    return response.data;
  },
  getMe: async () => {
    const response = await api.get("/api/v1/auth/me");
    return response.data;
  },
};

export const userService = {
  getUsers: async () => {
    const response = await edenApi.api.v1.users.get();
    const users = unwrapEdenResponse<IdentityUserDto[]>(response, "Erro ao carregar usuários");
    return users.map(normalizeUserForLegacyUi);
  },
  getUser: async (id: number | string) => {
    const response = await edenApi.api.v1.users({ id: String(id) }).get();
    const user = unwrapEdenResponse<IdentityUserDto>(response, "Erro ao carregar usuário");
    return normalizeUserForLegacyUi(user);
  },
  // TODO(monorepo-eden): migrate user mutations after aligning admin create/update semantics with BetterAuth
  createUser: async (userData: UserData) => {
    const response = await api.post("/api/v1/users", userData);
    return unwrapResponse(response.data);
  },
  updateUser: async (id: number | string, userData: UserData) => {
    const response = await api.patch(`/api/v1/users/${id}`, userData);
    return unwrapResponse(response.data);
  },
  deleteUser: async (id: number | string) => {
    const response = await api.delete(`/api/v1/users/${id}`);
    return response.data;
  },
  changePassword: async (id: number | string, passwordData: PasswordData) => {
    const response = await api.post("/api/v1/auth/change-password", {
      userId: id,
      ...passwordData,
    });
    return response.data;
  },
};

export const permissionService = {
  getPermissionGroups: async () => {
    const response = await edenApi.api.v1["permission-groups"].get();
    const groups = unwrapEdenResponse<PermissionGroupDto[]>(
      response,
      "Erro ao carregar grupos de permissão"
    );
    const detailedGroups = await Promise.all(groups.map((group) => getPermissionGroupWithPermissions(group.id)));
    return detailedGroups;
  },
  createPermissionGroup: async (groupData: PermissionGroupData) => {
    if (!groupData.name) {
      throw new Error("Nome do grupo é obrigatório");
    }

    const permissionIds = getPermissionIdsFromLegacyPayload(groupData);
    const createdResponse = await edenApi.api.v1["permission-groups"].post({
      name: groupData.name,
      description: groupData.description ?? null,
    });
    const createdGroup = unwrapEdenResponse<PermissionGroupDto>(
      createdResponse,
      "Erro ao criar grupo de permissões"
    );

    if (permissionIds && permissionIds.length > 0) {
      const assignedResponse = await edenApi.api.v1["permission-groups"]({ id: createdGroup.id }).permissions.post({
        permissionIds,
      });
      const updatedGroup = unwrapEdenResponse<PermissionGroupWithPermissionsDto>(
        assignedResponse,
        "Erro ao atribuir permissões ao novo grupo"
      );
      return normalizePermissionGroup(updatedGroup);
    }

    return getPermissionGroupWithPermissions(createdGroup.id);
  },
  updatePermissionGroup: async (id: number | string, groupData: PermissionGroupData) => {
    const groupId = Number(id);
    const permissionIds = getPermissionIdsFromLegacyPayload(groupData);

    if (
      groupData.name !== undefined ||
      groupData.description !== undefined ||
      groupData.active !== undefined
    ) {
      const patchResponse = await edenApi.api.v1["permission-groups"]({ id: groupId }).patch({
        name: groupData.name,
        description: groupData.description ?? undefined,
        active: groupData.active,
      });
      unwrapEdenResponse<PermissionGroupDto>(patchResponse, "Erro ao atualizar grupo de permissões");
    }

    if (permissionIds) {
      const setPermissionsResponse = await edenApi.api.v1["permission-groups"]({
        id: groupId,
      }).permissions.post({
        permissionIds,
      });
      const updatedGroup = unwrapEdenResponse<PermissionGroupWithPermissionsDto>(
        setPermissionsResponse,
        "Erro ao salvar permissões do grupo"
      );
      return normalizePermissionGroup(updatedGroup);
    }

    return getPermissionGroupWithPermissions(groupId);
  },
  deletePermissionGroup: async (id: number | string) => {
    const response = await edenApi.api.v1["permission-groups"]({ id: Number(id) }).delete();
    return unwrapEdenResponse(response, "Erro ao excluir grupo de permissões");
  },
  getPermissions: async () => {
    const response = await edenApi.api.v1.permissions.get();
    const permissions = unwrapEdenResponse<PermissionDto[]>(response, "Erro ao carregar permissões");
    return permissions.map(normalizePermission);
  },
  getPermissionsByModule: async (module: string) => {
    const response = await edenApi.api.v1.permissions.get({ query: { module } });
    const permissions = unwrapEdenResponse<PermissionDto[]>(response, "Erro ao carregar permissões");
    return permissions.map(normalizePermission);
  },
};

export const operationsService = {
  getFornecedores: async (params?: {
    status?: string;
    search?: string;
    skip?: number;
    limit?: number;
  }) => {
    const response = await api.get("/api/v1/suppliers", { params });
    return unwrapResponse(response.data);
  },
  getFornecedor: async (id: number) => {
    const response = await api.get(`/api/v1/suppliers/${id}`);
    return unwrapResponse(response.data);
  },
  createFornecedor: async (data: Record<string, unknown>) => {
    const response = await api.post("/api/v1/suppliers", data);
    return unwrapResponse(response.data);
  },
  updateFornecedor: async (id: number, data: Record<string, unknown>) => {
    const response = await api.put(`/api/v1/suppliers/${id}`, data);
    return unwrapResponse(response.data);
  },
  deleteFornecedor: async (id: number) => {
    const response = await api.delete(`/api/v1/suppliers/${id}`);
    return response.data;
  },
};

export const financeiroService = {
  getContas: async (params: {
    account_type?: string;
    status?: string;
    search?: string;
    skip?: number;
    limit?: number;
    provider?: string;
    payment_method?: string;
    cost_center?: string;
    start_date?: string;
    end_date?: string;
  }) => {
    const response = await api.get("/api/v1/financeiro/contas", { params });
    return response.data;
  },
  getConta: async (id: number) => {
    const response = await api.get(`/api/v1/financeiro/contas/${id}`);
    return response.data;
  },
  createConta: async (data: Record<string, unknown>) => {
    const response = await api.post("/api/v1/financeiro/contas", data);
    return response.data;
  },
  updateConta: async (id: number, data: Record<string, unknown>) => {
    const response = await api.put(`/api/v1/financeiro/contas/${id}`, data);
    return response.data;
  },
  deleteConta: async (id: number) => {
    const response = await api.delete(`/api/v1/financeiro/contas/${id}`);
    return response.data;
  },
  marcarComoPago: async (id: number) => {
    const response = await api.patch(`/api/v1/financeiro/contas/${id}/pagar`);
    return response.data;
  },
  bulkAction: async (data: { account_ids: number[]; action: string }) => {
    const response = await api.post("/api/v1/financeiro/contas/bulk-action", data);
    return response.data;
  },
  bulkDeleteAccounts: async (account_ids: number[]) => {
    const response = await api.post("/api/v1/financeiro/contas/bulk-action", {
      action: "delete",
      account_ids,
    });
    return response.data;
  },
  getResumo: async (params: { account_type?: string }) => {
    const response = await api.get("/api/v1/financeiro/summary", { params });
    return response.data;
  },

  // Transactions — mapped to finance accounts in the new backend
  getTransactions: async (params?: {
    transaction_type?: string;
    search?: string;
    skip?: number;
    limit?: number;
    status?: string;
    start_date?: string;
    end_date?: string;
  }) => {
    const response = await api.get("/api/v1/financeiro/contas", { params });
    const data = response.data?.data ?? response.data;
    return Array.isArray(data) ? data : [];
  },
  createTransaction: async (data: Record<string, unknown>) => {
    const response = await api.post("/api/v1/financeiro/contas", data);
    return response.data;
  },
  updateTransaction: async (id: number, data: Record<string, unknown>) => {
    const response = await api.put(`/api/v1/financeiro/contas/${id}`, data);
    return response.data;
  },
  deleteTransaction: async (id: number) => {
    const response = await api.delete(`/api/v1/financeiro/contas/${id}`);
    return response.data;
  },

  // Categories (transaction types)
  getCategories: async () => {
    const response = await api.get("/api/v1/financeiro/transaction-types");
    return unwrapResponse(response.data);
  },
  createCategory: async (data: {
    name: string;
    description?: string;
    color?: string;
  }) => {
    const response = await api.post("/api/v1/financeiro/transaction-types", data);
    return unwrapResponse(response.data);
  },
  updateCategory: async (
    id: number,
    data: {
      name?: string;
      description?: string;
      color?: string;
      is_active?: boolean;
    }
  ) => {
    const response = await api.put(`/api/v1/financeiro/transaction-types/${id}`, data);
    return unwrapResponse(response.data);
  },
  deleteCategory: async (id: number) => {
    const response = await api.delete(`/api/v1/financeiro/transaction-types/${id}`);
    return response.data;
  },

  // Cost Centers
  getCostCenters: async () => {
    const response = await api.get("/api/v1/financeiro/cost-centers");
    return unwrapResponse(response.data);
  },
  createCostCenter: async (data: {
    code: string;
    name: string;
    description?: string;
    budget?: number;
    manager?: string;
  }) => {
    const response = await api.post("/api/v1/financeiro/cost-centers", data);
    return unwrapResponse(response.data);
  },
  updateCostCenter: async (
    id: number,
    data: {
      code?: string;
      name?: string;
      description?: string;
      budget?: number;
      manager?: string;
      is_active?: boolean;
    }
  ) => {
    const response = await api.put(`/api/v1/financeiro/cost-centers/${id}`, data);
    return unwrapResponse(response.data);
  },
  deleteCostCenter: async (id: number) => {
    const response = await api.delete(`/api/v1/financeiro/cost-centers/${id}`);
    return response.data;
  },

  // Payment Methods
  getPaymentMethods: async (params?: {
    active_only?: boolean;
    skip?: number;
    limit?: number;
  }) => {
    const response = await api.get("/api/v1/financeiro/payment-methods", { params });
    return unwrapResponse(response.data);
  },
  getPaymentMethod: async (id: number) => {
    const response = await api.get(`/api/v1/financeiro/payment-methods/${id}`);
    return unwrapResponse(response.data);
  },
  createPaymentMethod: async (data: {
    name: string;
    description?: string;
    is_active?: boolean;
  }) => {
    const response = await api.post("/api/v1/financeiro/payment-methods", data);
    return unwrapResponse(response.data);
  },
  updatePaymentMethod: async (
    id: number,
    data: { name?: string; description?: string; is_active?: boolean }
  ) => {
    const response = await api.put(`/api/v1/financeiro/payment-methods/${id}`, data);
    return unwrapResponse(response.data);
  },
  deletePaymentMethod: async (id: number) => {
    const response = await api.delete(`/api/v1/financeiro/payment-methods/${id}`);
    return response.data;
  },

  // File Upload — mapped to account attachments
  uploadFile: async (file: File, accountId?: number) => {
    if (!accountId) {
      throw new Error("accountId is required for file upload in the new backend");
    }
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post(`/api/v1/financeiro/contas/${accountId}/attachments`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  uploadFiles: async (files: FileList | File[], accountId?: number) => {
    if (!accountId) {
      throw new Error("accountId is required for file upload in the new backend");
    }
    const results = [];
    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append("file", file);
      const response = await api.post(`/api/v1/financeiro/contas/${accountId}/attachments`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      results.push(response.data);
    }
    return results;
  },
};

export default api;
