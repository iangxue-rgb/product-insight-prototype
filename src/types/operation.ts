export type OperationStatus = 'running' | 'scheduled' | 'paused' | 'ended'

export interface OperationItem {
  id: number
  name: string
  game: string
  owner: string
  status: OperationStatus
  audience: number
  conversion: number
  startAt: string
  updatedAt: string
}

export interface OperationQuery {
  keyword: string
  status: OperationStatus | ''
  game: string
}
