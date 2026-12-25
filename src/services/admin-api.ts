import { http } from './http'
import type {
  DataScope,
  ListQuery,
  ListResult,
  ProjectSpace,
  ResourceRecord,
  RoleRecord,
  SpaceAccessOverview,
  SpaceMemberAccess,
  UserRecord,
} from '@/types/admin'

async function get<T>(url: string, params?: object): Promise<T> {
  return (await http.get<T>(url, { params })).data
}

async function post<T>(url: string, data?: object): Promise<T> {
  return (await http.post<T>(url, data)).data
}

export const adminApi = {
  listProjectSpaces: (query: ListQuery) => post<ListResult<ProjectSpace>>('/permission/getProjectSpaces', query),
  createProjectSpace: (data: ProjectSpace) => post('/permission/addProjectSpace', data),
  updateProjectSpace: (data: Partial<ProjectSpace>) => post('/permission/updateProjectSpace', data),
  getSpaceAccessOverview: (spaceId: number) =>
    get<SpaceAccessOverview>('/permission/getSpaceAccessOverview', { spaceId }),
  getSpaceMemberAccess: (spaceId: number, userid: number) =>
    get<SpaceMemberAccess>('/permission/getSpaceMemberAccess', { spaceId, userid }),
  saveSpaceMemberAccess: (
    spaceId: number,
    userid: number,
    roleIds: number[],
    dataScopes: Array<DataScope & { entityType: string }>,
  ) => post('/permission/saveSpaceMemberAccess', { spaceId, userid, roleIds, dataScopes }),
  removeSpaceMember: (spaceId: number, userid: number) => post('/permission/removeSpaceMember', { spaceId, userid }),
  getUserProjectSpaces: (userid: number) =>
    get<ListResult<ProjectSpace>>('/permission/getUserProjectSpaces', { userid }),
  getUserRoles: (userid: number, spaceId?: number) =>
    get<ListResult<RoleRecord>>('/permission/getUserRoles', { userid, spaceId }),
  setUserRoles: (userid: number, roleIds: number[], spaceId?: number) =>
    post('/permission/setUserRoles', { userid, roleIds, spaceId }),

  listRoles: (query: ListQuery) => post<ListResult<RoleRecord>>('/permission/getRoles', query),
  createRole: (data: RoleRecord) => post('/permission/addRole', data),
  updateRole: (data: Partial<RoleRecord>) => post('/permission/updateRole', data),
  deleteRole: (id: number) => post('/permission/deleteRole', { id }),
  getRolePermissions: (roleId: number) => get<ListResult<ResourceRecord>>('/permission/getRolePermissions', { roleId }),
  setRolePermissions: (roleId: number, resourceIds: number[]) =>
    post('/permission/setRolePermissions', { roleId, resourceIds }),

  listResources: (query: ListQuery) => post<ListResult<ResourceRecord>>('/permission/getResources', query),
  createResource: (data: ResourceRecord) => post('/permission/addResource', data),
  updateResource: (data: Partial<ResourceRecord>) => post('/permission/updateResource', data),
  deleteResource: (id: number) => post('/permission/deleteResource', { id }),

  listUsers: (query: ListQuery) => get<ListResult<UserRecord>>('/manage/getUsers', query),
  createUser: (data: Partial<UserRecord>) => post('/manage/addUser', data),
  updateUser: (data: Partial<UserRecord>) => post('/manage/updateUser', data),
  deleteUser: (userid: number) => post('/manage/deleteUser', { userid }),
}
