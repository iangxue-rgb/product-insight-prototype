import { delay, http, HttpResponse } from 'msw'
import type { ListResult, ProjectSpace, ResourceRecord, RoleRecord, SpaceMemberAccess, UserRecord } from '@/types/admin'
import type { SystemSettingItem } from '@/types/settings'
import type { OperationItem } from '@/types/operation'
import { getScenario, readDatabase, writeDatabase, type MockDatabase, type MockMember } from './database'

type Input = Record<string, unknown>
type Handler = (db: MockDatabase, input: Input, request: Request) => object
class MockError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message)
  }
}
const number = (value: unknown, fallback = 0): number => Number(value) || fallback
const numbers = (value: unknown): number[] => (Array.isArray(value) ? value.map(Number).filter(Number.isFinite) : [])
const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')
const apiBase = new URL(import.meta.env.VITE_API_BASE_URL ?? '/api', globalThis.location.origin)
const prefix = apiBase.pathname.replace(/\/$/, '')
const timestamp = (): string => new Date().toISOString()

function list<T extends object>(rows: T[], input: Input, fields: Array<keyof T>): ListResult<T> {
  const keyword = text(input.keyword || input.resourceName).toLowerCase()
  const filtered = rows.filter((row) => {
    const data = row as Record<string, unknown>
    if (input.status !== undefined && input.status !== '' && String(data.status) !== String(input.status)) return false
    if (input.resourceType && data.resourceType !== input.resourceType) return false
    if (input.spaceCode && data.spaceCode !== input.spaceCode) return false
    const searchFields =
      input.searchType && fields.includes(input.searchType as keyof T) ? [input.searchType as keyof T] : fields
    return (
      !keyword ||
      searchFields.some((field) =>
        String(row[field] ?? '')
          .toLowerCase()
          .includes(keyword),
      )
    )
  })
  const page = Math.max(1, number(input.page, 1))
  const limit = Math.max(1, number(input.limit, 10))
  return { tblData: filtered.slice((page - 1) * limit, page * limit), total: filtered.length }
}

function activeRoles(db: MockDatabase, member?: MockMember): RoleRecord[] {
  return db.roles.filter((role) => role.status === 1 && member?.roleIds.includes(role.id!))
}
function resourcesFor(db: MockDatabase, roles: RoleRecord[]): ResourceRecord[] {
  const ids = new Set(roles.flatMap((role) => db.rolePermissions[String(role.id)] ?? []))
  return db.resources.filter((resource) => resource.status === 1 && ids.has(resource.id!))
}
function userInfo(db: MockDatabase, request: Request, input: Input): UserRecord {
  const token = text(input.token) || request.headers.get('sessiontoken') || ''
  const userid = number(token.replace(/^mock-/, ''))
  const user = db.users.find((item) => item.userid === userid && item.status === 1)
  if (!token.startsWith('mock-') || !user) throw new MockError('演示会话已失效，请重新登录', 401)
  return user
}
function isAdmin(db: MockDatabase, userid: number): boolean {
  return activeRoles(
    db,
    db.members.find((member) => member.userid === userid && member.spaceId === 1),
  ).some((role) => role.roleCode === 'platform_admin')
}
function profile(db: MockDatabase, input: Input, request: Request): object {
  const user = userInfo(db, request, input)
  const spaces = db.spaces.filter(
    (space) =>
      space.status === 1 &&
      (isAdmin(db, user.userid) ||
        db.members.some((member) => member.userid === user.userid && member.spaceId === space.id)),
  )
  const currentSpace = spaces.find((space) => space.id === number(input.spaceId)) ?? spaces[0] ?? db.spaces[0]!
  const roles = activeRoles(
    db,
    db.members.find((member) => member.userid === user.userid && member.spaceId === currentSpace.id),
  )
  return {
    name: user.username,
    cnname: user.cnname,
    userid: user.userid,
    roles: roles.map((role) => role.roleCode),
    resources: resourcesFor(db, roles),
    spaces,
    currentSpace,
    isPlatformAdmin: isAdmin(db, user.userid),
  }
}
function requireAdmin(db: MockDatabase, input: Input, request: Request): void {
  if (!isAdmin(db, userInfo(db, request, input).userid)) throw new MockError('仅平台管理员可执行该操作', 403)
}
function requireOperation(db: MockDatabase, input: Input, request: Request, action = 'view'): void {
  const user = userInfo(db, request, input)
  if (isAdmin(db, user.userid)) return
  const roles = activeRoles(
    db,
    db.members.find(
      (member) => member.userid === user.userid && member.spaceId === number(request.headers.get('x-space-id'), 1),
    ),
  )
  const resources = resourcesFor(db, roles)
  if (!resources.some((resource) => resource.path === (action === 'view' ? '/operations' : `operations:${action}`))) {
    throw new MockError('当前演示角色没有操作权限', 403)
  }
}
function access(db: MockDatabase, input: Input): SpaceMemberAccess {
  const userid = number(input.userid)
  const member = db.members.find((item) => item.spaceId === number(input.spaceId, 1) && item.userid === userid)
  const user = db.users.find((item) => item.userid === userid)
  if (!user) throw new MockError('用户不存在', 404)
  const roles = activeRoles(db, member)
  return {
    member: { ...user, memberId: userid },
    roleIds: member?.roleIds ?? [],
    roles,
    dataScopes: member?.dataScopes ?? [],
    effectiveResources: resourcesFor(db, roles),
  }
}
function upsert<T extends object>(rows: T[], data: Input, key: keyof T, db: MockDatabase, uniqueKey: keyof T): T {
  const id = number(data[String(key)])
  const existing = id ? rows.find((row) => row[key] === id) : undefined
  if (id && !existing) throw new MockError('记录不存在', 404)
  if (!text(data[String(uniqueKey)])) throw new MockError('名称或编码不能为空')
  if (rows.some((row) => row[key] !== id && row[uniqueKey] === data[String(uniqueKey)]))
    throw new MockError('名称或编码已存在')
  const next = { ...existing, ...data, [key]: id || db.nextId++, updateTime: Math.floor(Date.now() / 1000) } as T
  if (existing) rows.splice(rows.indexOf(existing), 1, next)
  else rows.unshift(next)
  return next
}

const routes: Record<string, Handler> = {
  'GET /login/fakeLogin': (db, input) => {
    if (!text(input.name) || !text(input.password)) throw new MockError('请输入账号和密码')
    const user = db.users.find((item) => item.username === text(input.name) && item.status === 1)
    if (!user) throw new MockError('演示账号不存在或已停用')
    return { token: `mock-${user.userid}` }
  },
  'GET /login/loginInfo': profile,
  'GET /login/defaultLoginWay': () => ({
    loginType: 0,
    loginMode: 'password',
    oidcConfigured: false,
    oidcEnabled: false,
  }),
  'GET /system/getRuntimeSettings': (db) => ({
    settings: db.settings.filter((item) => item.publicVisible && !item.sensitive),
  }),
  'GET /system/getAdminSettings': (db) => ({
    settings: db.settings.map((item) =>
      item.sensitive ? { ...item, settingValue: '', configured: Boolean(item.settingValue) } : item,
    ),
  }),
  'POST /system/saveSettings': (db, input) => {
    const updates = Array.isArray(input.settings)
      ? (input.settings as Array<{ settingKey: string; settingValue: unknown }>)
      : []
    for (const update of updates) {
      if (!update.settingKey || update.settingValue === '__KEEP__') continue
      const sensitive = /secret|appkey/i.test(update.settingKey)
      const item: SystemSettingItem = {
        settingKey: update.settingKey,
        settingValue: String(update.settingValue),
        valueType:
          typeof update.settingValue === 'boolean'
            ? 'boolean'
            : typeof update.settingValue === 'number'
              ? 'number'
              : 'string',
        groupCode: update.settingKey.split('.')[0]!,
        label: update.settingKey,
        description: '',
        sensitive,
        publicVisible: !sensitive,
        updateTime: Math.floor(Date.now() / 1000),
      }
      const index = db.settings.findIndex((value) => value.settingKey === item.settingKey)
      if (index >= 0) db.settings.splice(index, 1, item)
      else db.settings.push(item)
    }
    return {}
  },
  'POST /permission/getProjectSpaces': (db, input) =>
    list(
      db.spaces
        .filter((space) => input.includeSystem || space.spaceType !== 'system')
        .map((space) => ({ ...space, memberCount: db.members.filter((member) => member.spaceId === space.id).length })),
      input,
      ['spaceName', 'spaceCode'],
    ),
  'POST /permission/addProjectSpace': (db, input) =>
    upsert<ProjectSpace>(
      db.spaces,
      { ...input, spaceType: 'business', visible: 1, immutable: 0 },
      'id',
      db,
      'spaceCode',
    ),
  'POST /permission/updateProjectSpace': (db, input) => {
    if (db.spaces.find((space) => space.id === number(input.id))?.immutable) throw new MockError('默认空间不可修改')
    return upsert(db.spaces, input, 'id', db, 'spaceCode')
  },
  'GET /permission/getSpaceAccessOverview': (db, input) => {
    const space = db.spaces.find((item) => item.id === number(input.spaceId, 1))
    if (!space) throw new MockError('空间不存在', 404)
    return {
      space,
      roles: db.roles,
      dataScopeTypes: ['app', 'campaign', 'creative'].map((entityType, index) => ({
        entityType,
        label: `示例范围${index + 1}`,
        description: '原型演示数据范围',
        idLabel: '数据 ID',
      })),
      members: db.members
        .filter((member) => member.spaceId === space.id)
        .map((member) => ({
          ...db.users.find((user) => user.userid === member.userid),
          memberId: member.userid,
          roles: activeRoles(db, member),
          dataScopes: member.dataScopes.map((scope) => ({
            entityType: scope.entityType,
            mode: scope.mode,
            count: scope.ids.length,
          })),
        })),
    }
  },
  'GET /permission/getSpaceMemberAccess': access,
  'POST /permission/saveSpaceMemberAccess': (db, input) => {
    const result = access(db, input)
    const index = db.members.findIndex(
      (item) => item.spaceId === number(input.spaceId, 1) && item.userid === result.member.userid,
    )
    const member: MockMember = {
      spaceId: number(input.spaceId, 1),
      userid: result.member.userid,
      roleIds: numbers(input.roleIds),
      dataScopes: Array.isArray(input.dataScopes) ? (input.dataScopes as MockMember['dataScopes']) : [],
    }
    if (index >= 0) db.members.splice(index, 1, member)
    else db.members.push(member)
    return {}
  },
  'POST /permission/removeSpaceMember': (db, input) => {
    db.members = db.members.filter(
      (item) => item.spaceId !== number(input.spaceId, 1) || item.userid !== number(input.userid),
    )
    return {}
  },
  'GET /permission/getUserProjectSpaces': (db, input) => {
    const rows = db.spaces.filter((space) =>
      db.members.some((member) => member.userid === number(input.userid) && member.spaceId === space.id),
    )
    return { tblData: rows, projectSpaceIds: rows.map((space) => space.id) }
  },
  'GET /permission/getUserRoles': (db, input) => {
    const result = access(db, input)
    return { tblData: result.roles, roleIds: result.roleIds }
  },
  'POST /permission/setUserRoles': (db, input, request) =>
    routes['POST /permission/saveSpaceMemberAccess']!(
      db,
      { ...input, dataScopes: access(db, input).dataScopes },
      request,
    ),
  'POST /permission/getRoles': (db, input) => list(db.roles, input, ['roleName', 'roleCode']),
  'POST /permission/addRole': (db, input) => upsert<RoleRecord>(db.roles, input, 'id', db, 'roleCode'),
  'POST /permission/updateRole': (db, input) => upsert<RoleRecord>(db.roles, input, 'id', db, 'roleCode'),
  'POST /permission/deleteRole': (db, input) => {
    if (db.roles.find((role) => role.id === number(input.id))?.roleCode === 'platform_admin')
      throw new MockError('内置平台管理员角色不可删除')
    db.roles = db.roles.filter((role) => role.id !== number(input.id))
    db.members.forEach((member) => {
      member.roleIds = member.roleIds.filter((id) => id !== number(input.id))
    })
    delete db.rolePermissions[String(input.id)]
    return {}
  },
  'GET /permission/getRolePermissions': (db, input) => {
    const ids = db.rolePermissions[String(input.roleId)] ?? []
    return { tblData: db.resources.filter((resource) => ids.includes(resource.id!)), resourceIds: ids }
  },
  'POST /permission/setRolePermissions': (db, input) => {
    db.rolePermissions[String(input.roleId)] = numbers(input.resourceIds)
    return {}
  },
  'POST /permission/getResources': (db, input) => list(db.resources, input, ['resourceName', 'resourceCode', 'path']),
  'POST /permission/addResource': (db, input) => upsert<ResourceRecord>(db.resources, input, 'id', db, 'resourceCode'),
  'POST /permission/updateResource': (db, input) =>
    upsert<ResourceRecord>(db.resources, input, 'id', db, 'resourceCode'),
  'POST /permission/deleteResource': (db, input) => {
    if (db.resources.some((resource) => resource.parentId === number(input.id))) throw new MockError('请先删除子资源')
    db.resources = db.resources.filter((resource) => resource.id !== number(input.id))
    for (const key of Object.keys(db.rolePermissions))
      db.rolePermissions[key] = db.rolePermissions[key]!.filter((id) => id !== number(input.id))
    return {}
  },
  'GET /manage/getUsers': (db, input) =>
    list(
      db.users.map((user) => ({
        ...user,
        isPlatformAdmin: isAdmin(db, user.userid),
        spaceCount: db.members.filter((member) => member.userid === user.userid).length,
      })),
      input,
      ['username', 'cnname', 'position'],
    ),
  'POST /manage/addUser': (db, input) => {
    const data = { ...input }
    delete data.pwd
    return upsert<UserRecord>(db.users, data, 'userid', db, 'username')
  },
  'POST /manage/updateUser': (db, input) => {
    const data = { ...input }
    delete data.pwd
    return upsert<UserRecord>(db.users, data, 'userid', db, 'username')
  },
  'POST /manage/deleteUser': (db, input) => {
    if (number(input.userid) === 1) throw new MockError('初始演示管理员不可删除')
    db.users = db.users.filter((user) => user.userid !== number(input.userid))
    db.members = db.members.filter((member) => member.userid !== number(input.userid))
    return {}
  },
  'POST /prototype/getOperations': (db, input) => {
    const rows = getScenario() === 'empty' ? [] : db.operations
    return list(
      rows.filter((row) => !input.game || row.game === input.game),
      input,
      ['name', 'game', 'owner'],
    )
  },
  'POST /prototype/saveOperation': (db, input, request) => {
    requireOperation(db, input, request, input.id ? 'edit' : 'create')
    if (!text(input.name) || !text(input.game) || !text(input.owner))
      throw new MockError('请填写活动名称、项目和负责人')
    if (!['running', 'scheduled', 'paused', 'ended'].includes(text(input.status))) throw new MockError('活动状态无效')
    return upsert<OperationItem>(db.operations, { ...input, updatedAt: timestamp() }, 'id', db, 'name')
  },
  'POST /prototype/deleteOperation': (db, input, request) => {
    requireOperation(db, input, request, 'delete')
    db.operations = db.operations.filter((row) => row.id !== number(input.id))
    return {}
  },
}

export const handlers = [
  http.all(`${apiBase.href.replace(/\/$/, '')}/*`, async ({ request }) => {
    const url = new URL(request.url)
    const path = url.pathname.slice(prefix.length)
    const handler = routes[`${request.method} ${path}`]
    // Unimplemented APIs fail locally; a prototype never falls through to a real API.
    if (!handler)
      return HttpResponse.json({ error: 'Mock 接口未实现', errmsg: `${request.method} ${path}` }, { status: 501 })
    await delay(path.startsWith('/prototype/') && getScenario() === 'slow' ? 2000 : 120)
    try {
      const input: Input =
        request.method === 'GET' ? Object.fromEntries(url.searchParams) : ((await request.json()) as Input)
      const db = readDatabase()
      if (
        path.startsWith('/permission/') ||
        path.startsWith('/manage/') ||
        path === '/system/getAdminSettings' ||
        path === '/system/saveSettings'
      )
        requireAdmin(db, {}, request)
      if (path.startsWith('/prototype/')) requireOperation(db, {}, request)
      if (path === '/prototype/getOperations' && getScenario() === 'error')
        throw new MockError('演示请求失败，请切回正常场景后重试', 503)
      const result = handler(db, input, request)
      if (request.method === 'POST' && !/\/get/.test(path)) writeDatabase(db)
      return HttpResponse.json(result)
    } catch (error) {
      const message = error instanceof Error ? error.message : '演示请求失败'
      const status = error instanceof MockError ? error.status : 500
      return HttpResponse.json({ error: status === 401 ? 1003 : status, errmsg: message }, { status })
    }
  }),
]
