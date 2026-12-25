import type { DataScope, ProjectSpace, ResourceRecord, RoleRecord, UserRecord } from '@/types/admin'
import type { SystemSettingItem } from '@/types/settings'
import type { OperationItem } from '@/types/operation'

export interface MockMember {
  spaceId: number
  userid: number
  roleIds: number[]
  dataScopes: Array<DataScope & { entityType: string }>
}

export interface MockDatabase {
  version: 1
  nextId: number
  users: UserRecord[]
  roles: RoleRecord[]
  resources: ResourceRecord[]
  spaces: ProjectSpace[]
  members: MockMember[]
  rolePermissions: Record<string, number[]>
  settings: SystemSettingItem[]
  operations: OperationItem[]
}

const prefix = import.meta.env.VITE_STORAGE_PREFIX ?? 'admin'
export const databaseKey = `${prefix}_mock_database_v1`
const scenarioKey = `${prefix}_mock_scenario`
export type MockScenario = 'normal' | 'empty' | 'error' | 'slow'

export function createSeedDatabase(): MockDatabase {
  const pages = [
    ['全局概览', 'dashboard', '/dashboard'],
    ['活动管理', 'operations', '/operations'],
    ['用户授权', 'permission_access', '/permission/access'],
    ['身份目录', 'permission_users', '/permission/users'],
    ['角色模板', 'permission_roles', '/permission/roles'],
    ['资源目录', 'permission_resources', '/permission/resources'],
    ['空间管理', 'platform_project_spaces', '/platform/project-spaces'],
    ['系统设置', 'system_settings', '/platform/settings'],
  ]
  const resources: ResourceRecord[] = pages.map(([resourceName, code, path], index) => ({
    id: index + 1,
    resourceName: resourceName!,
    resourceCode: `page:${code}`,
    resourceType: 'page',
    parentId: 0,
    path: path!,
    method: '',
    icon: '',
    sortOrder: index,
    status: 1,
  }))
  for (const [index, action] of ['create', 'edit', 'delete'].entries()) {
    resources.push({
      id: 20 + index,
      resourceName: `活动 ${action}`,
      resourceCode: `button:operations:${action}`,
      resourceType: 'button',
      parentId: 2,
      path: `operations:${action}`,
      method: '',
      icon: '',
      sortOrder: index,
      status: 1,
    })
  }
  return {
    version: 1,
    nextId: 100,
    users: [
      { userid: 1, username: 'admin', cnname: '技术平台管理员', position: '平台管理', status: 1 },
      { userid: 2, username: 'operator', cnname: '运营负责人', position: '运营', status: 1 },
      { userid: 3, username: 'viewer', cnname: '只读访客', position: '产品评审', status: 1 },
    ],
    roles: [
      { id: 1, roleName: '平台管理员', roleCode: 'platform_admin', description: '演示平台管理能力', status: 1 },
      { id: 2, roleName: '运营', roleCode: 'operator', description: '查看和维护活动', status: 1 },
      { id: 3, roleName: '只读', roleCode: 'viewer', description: '只读查看活动', status: 1 },
    ],
    resources,
    spaces: [
      {
        id: 1,
        spaceCode: '__default__',
        spaceName: '默认空间',
        description: '默认授权空间',
        spaceType: 'system',
        visible: 0,
        immutable: 1,
        status: 1,
      },
      {
        id: 2,
        spaceCode: 'demo',
        spaceName: '演示项目',
        description: '原型演示项目',
        spaceType: 'business',
        visible: 1,
        status: 1,
      },
    ],
    members: [1, 2].flatMap((spaceId) =>
      [1, 2, 3].map((userid) => ({ spaceId, userid, roleIds: [userid], dataScopes: [] })),
    ),
    rolePermissions: { '1': resources.map((resource) => resource.id!), '2': [1, 2, 20, 21, 22], '3': [1, 2] },
    settings: [],
    operations: Array.from({ length: 24 }, (_, index) => ({
      id: index + 1,
      name: ['夏日庆典回流', '赛季通行证', '新服预约激励', '周年庆礼包'][index % 4] + ` ${index + 1}`,
      game: ['星海远征', '极速联盟', '代号：山河'][index % 3]!,
      owner: ['林致远', '周扬', '许雯'][index % 3]!,
      status: (['running', 'scheduled', 'paused', 'ended'] as const)[index % 4]!,
      audience: 12000 + index * 1350,
      conversion: 12 + index / 10,
      startAt: '2026-11-24',
      updatedAt: '2026-11-24',
    })),
  }
}

export function readDatabase(): MockDatabase {
  try {
    const data = JSON.parse(localStorage.getItem(databaseKey) ?? 'null') as MockDatabase | null
    if (
      data?.version === 1 &&
      Number.isFinite(data.nextId) &&
      [data.users, data.roles, data.resources, data.spaces, data.members, data.settings, data.operations].every(
        Array.isArray,
      ) &&
      data.rolePermissions &&
      typeof data.rolePermissions === 'object'
    )
      return data
  } catch {
    /* A missing or outdated browser snapshot starts with seed data. */
  }
  return createSeedDatabase()
}

export function writeDatabase(data: MockDatabase): void {
  localStorage.setItem(databaseKey, JSON.stringify(data))
}

export function resetDatabase(): void {
  localStorage.removeItem(databaseKey)
  localStorage.removeItem(scenarioKey)
}

export function getScenario(): MockScenario {
  const value = localStorage.getItem(scenarioKey)
  return value === 'empty' || value === 'error' || value === 'slow' ? value : 'normal'
}

export function setScenario(value: MockScenario): void {
  localStorage.setItem(scenarioKey, value)
}
