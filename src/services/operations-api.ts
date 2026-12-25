import { http } from './http'
import type { ListResult } from '@/types/admin'
import type { OperationItem, OperationQuery } from '@/types/operation'

// Prototype contract. Implement or adapt these endpoints when connecting a server.
export const operationsApi = {
  list: async (query: OperationQuery & { page: number; limit: number }): Promise<ListResult<OperationItem>> =>
    (await http.post<ListResult<OperationItem>>('/prototype/getOperations', query)).data,
  save: async (operation: Partial<OperationItem>): Promise<void> => {
    await http.post('/prototype/saveOperation', operation)
  },
  remove: async (id: number): Promise<void> => {
    await http.post('/prototype/deleteOperation', { id })
  },
}
