import type { Request } from 'express'
import { Op, type WhereOptions } from 'sequelize'

export function isAdmin(request: Request) {
  return request.auth?.role === 'admin'
}

export function getPaginationMeta(
  page: number,
  limit: number,
  total: number,
) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit)

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  }
}

export function buildPaginationMeta(page: number, perPage: number, total: number) {
  return {
    page,
    per_page: perPage,
    total,
    total_pages: Math.ceil(total / perPage),
  }
}

export function likePattern(search: string): string {
  return `%${search}%`
}

export function buildDateRangeCondition(from?: Date, to?: Date): WhereOptions | undefined {
  if (!from && !to) return undefined
  return {
    ...(from ? { [Op.gte]: from } : {}),
    ...(to ? { [Op.lte]: to } : {}),
  }
}
