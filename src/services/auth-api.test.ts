import { describe, expect, it } from 'vitest'
import { normalizeLegacyProfile } from './auth-api'

describe('legacy Server auth adapter', () => {
  it('normalizes loginInfo fields and resource permissions', () => {
    const profile = normalizeLegacyProfile({
      name: 'zhangsan',
      cnname: '张三',
      userid: 42,
      roles: ['operator'],
      resources: [
        {
          resourceCode: 'page:permission_resources',
          resourceType: 'page',
          path: '/permission/resources',
          resourceName: '资源管理',
        },
      ],
    })

    expect(profile.displayName).toBe('张三')
    expect(profile.permissions).toEqual(['page:permission_resources', '/permission/resources'])
    expect(profile.resources).toHaveLength(1)
  })
})
