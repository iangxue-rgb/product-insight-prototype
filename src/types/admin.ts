export interface ListQuery {
  page: number
  limit: number
  keyword?: string
  status?: number
  searchType?: string
  resourceName?: string
  resourceType?: string
  spaceCode?: string
  includeSystem?: number | boolean
  includePlatformAdmin?: number | boolean
}

export interface ListResult<T> {
  tblData?: T[]
  total?: number
  roleIds?: Array<number | string>
  resourceIds?: Array<number | string>
  projectSpaceIds?: Array<number | string>
  members?: UserRecord[]
}

export interface ProjectSpace {
  id?: number
  spaceCode: string
  spaceName: string
  description: string
  spaceType?: string
  visible?: number
  immutable?: number
  status: number
  memberCount?: number
  updateTime?: string | number
}

export interface RoleRecord {
  id?: number
  roleName: string
  roleCode: string
  description: string
  status: number
  updateTime?: string | number
}

export interface ResourceRecord {
  id?: number
  resourceName: string
  resourceCode: string
  resourceType: 'group' | 'page' | 'button' | 'api'
  parentId: number
  path: string
  method: string
  icon: string
  sortOrder: number
  status: number
  children?: ResourceRecord[]
}

export interface UserRecord {
  userid: number
  username: string
  cnname?: string
  position?: string
  status: number
  spaceCount?: number
  isPlatformAdmin?: boolean
}

export interface DataScope {
  mode: 'all' | 'none' | 'allow'
  ids: string[]
}

export interface DataScopeType {
  entityType: string
  label: string
  description: string
  idLabel: string
}

export interface MemberDataScopeSummary {
  entityType: string
  mode: DataScope['mode']
  count: number
}

export interface SpaceMemberSummary extends UserRecord {
  memberId: number
  roles: Array<Pick<RoleRecord, 'id' | 'roleCode' | 'roleName'>>
  dataScopes: MemberDataScopeSummary[]
}

export interface SpaceAccessOverview {
  space: ProjectSpace
  members: SpaceMemberSummary[]
  roles: RoleRecord[]
  dataScopeTypes: DataScopeType[]
}

export interface SpaceMemberAccess {
  member: UserRecord & { memberId: number }
  roleIds: number[]
  roles: RoleRecord[]
  dataScopes: Array<DataScope & { entityType: string }>
  effectiveResources: Array<Pick<ResourceRecord, 'resourceCode' | 'resourceName' | 'resourceType'>>
}
