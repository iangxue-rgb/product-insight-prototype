import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { setupServer } from 'msw/node'
import { handlers } from './handlers'
import { databaseKey, readDatabase, resetDatabase, setScenario } from './database'
import { tokenService } from '@/services/token'
import { adminApi } from '@/services/admin-api'
import { settingsApi } from '@/services/settings-api'
import { operationsApi } from '@/services/operations-api'
import { fetchProfile, fetchProfileForSpace, login } from '@/services/auth-api'
import { http } from '@/services/http'

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterAll(() => server.close())
beforeEach(() => {
  localStorage.clear()
  tokenService.set('mock-1')
})
afterEach(() => {
  server.resetHandlers()
  localStorage.clear()
})

describe('browser prototype API contracts', () => {
  it('logs in through the HTTP service and keeps role permissions across refresh', async () => {
    const result = await login({ username: 'viewer', password: 'demo' })
    expect(result.profile.roles).toEqual(['viewer'])
    expect(result.profile.isPlatformAdmin).toBe(false)
    expect(result.profile.permissions).toContain('/operations')
    expect(result.profile.permissions).not.toContain('operations:edit')
    expect((await fetchProfile(result.token)).username).toBe('viewer')
    expect((await fetchProfileForSpace(result.token, 2)).currentSpace.id).toBe(2)
  })

  it('persists operation CRUD and supports search and pagination', async () => {
    const query = { page: 1, limit: 5, keyword: '', status: '' as const, game: '' }
    expect((await operationsApi.list(query)).tblData).toHaveLength(5)
    await operationsApi.save({
      name: '新建原型活动',
      game: '演示项目',
      owner: '测试',
      status: 'scheduled',
      startAt: '2026-11-24',
      audience: 100,
    })
    expect(localStorage.getItem(databaseKey)).toBeTruthy()
    const saved = await operationsApi.list({ ...query, keyword: '新建原型活动' })
    expect(saved.total).toBe(1)
    const id = saved.tblData![0]!.id
    await operationsApi.save({ ...saved.tblData![0]!, status: 'running' })
    expect(readDatabase().operations.find((item) => item.id === id)?.status).toBe('running')
    await operationsApi.remove(id)
    expect((await operationsApi.list({ ...query, keyword: '新建原型活动' })).total).toBe(0)
  })

  it('rejects writes for a read-only role at the API boundary', async () => {
    tokenService.set('mock-3')
    await expect(
      operationsApi.save({ name: '越权', game: '项目', owner: '用户', status: 'running' }),
    ).rejects.toMatchObject({ response: { status: 403 } })
    await expect(adminApi.listUsers({ page: 1, limit: 10 })).rejects.toMatchObject({ response: { status: 403 } })
    expect(readDatabase().operations).toHaveLength(24)
  })

  it('persists user, role, resource and space access edits', async () => {
    await adminApi.createUser({ username: 'new-user', cnname: '新增用户', status: 1 })
    const userid = (await adminApi.listUsers({ page: 1, limit: 10, keyword: 'new-user' })).tblData![0]!.userid
    await adminApi.createRole({ roleName: '测试角色', roleCode: 'test_role', description: '', status: 1 })
    const roleId = (await adminApi.listRoles({ page: 1, limit: 10, keyword: 'test_role' })).tblData![0]!.id!
    await adminApi.createResource({
      resourceName: '测试资源',
      resourceCode: 'page:test',
      resourceType: 'page',
      path: '/test',
      parentId: 0,
      method: '',
      icon: '',
      sortOrder: 1,
      status: 1,
    })
    const resourceId = (await adminApi.listResources({ page: 1, limit: 10, keyword: 'page:test' })).tblData![0]!.id!
    await adminApi.setRolePermissions(roleId, [resourceId])
    await adminApi.saveSpaceMemberAccess(2, userid, [roleId], [{ entityType: 'app', mode: 'allow', ids: ['demo-app'] }])
    const access = await adminApi.getSpaceMemberAccess(2, userid)
    expect(access.effectiveResources[0]?.resourceCode).toBe('page:test')
    expect(access.dataScopes[0]?.ids).toEqual(['demo-app'])
    expect((await adminApi.getSpaceAccessOverview(2)).members.some((user) => user.userid === userid)).toBe(true)
    expect((await adminApi.getUserProjectSpaces(userid)).projectSpaceIds).toEqual([2])
    await adminApi.removeSpaceMember(2, userid)
    expect((await adminApi.getSpaceMemberAccess(2, userid)).roleIds).toEqual([])
    await adminApi.deleteRole(roleId)
    await adminApi.deleteResource(resourceId)
    await adminApi.deleteUser(userid)
    expect(readDatabase().users.some((user) => user.userid === userid)).toBe(false)
  })

  it('persists settings while keeping sensitive values out of runtime responses', async () => {
    await settingsApi.saveSettings([
      { settingKey: 'ui.watermark.text', settingValue: '原型评审' },
      { settingKey: 'auth.oidc.clientSecret', settingValue: 'demo-secret' },
    ])
    expect((await settingsApi.getRuntimeSettings()).settings.map((item) => item.settingKey)).toEqual([
      'ui.watermark.text',
    ])
    const secret = (await settingsApi.getAdminSettings()).settings.find((item) => item.sensitive)
    expect(secret?.settingValue).toBe('')
    expect(secret?.configured).toBe(true)
    expect(readDatabase().settings.find((item) => item.settingKey === 'ui.watermark.text')?.settingValue).toBe(
      '原型评审',
    )
  })

  it('supports empty/error scenarios, local unknown-route errors, and reset', async () => {
    const query = { page: 1, limit: 10, keyword: '', status: '' as const, game: '' }
    setScenario('empty')
    expect((await operationsApi.list(query)).total).toBe(0)
    expect(readDatabase().operations).toHaveLength(24)
    setScenario('error')
    await expect(operationsApi.list(query)).rejects.toMatchObject({ response: { status: 503 } })
    await expect(http.get('/unimplemented')).rejects.toMatchObject({ response: { status: 501 } })
    resetDatabase()
    expect((await operationsApi.list(query)).total).toBe(24)
  })
})
