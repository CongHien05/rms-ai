import type { Allocation } from './allocationRequest.ts'
import { exactHoursInput, parseHoursInput } from '../layout/exactHours.ts'

export type Demand = { skillId: string; hours: string }
export type ApplyLink = Pick<Allocation, 'projectId' | 'employeeId' | 'skillId' | 'weekStart'>

export function subtractCommitted(demands: Demand[], weekStart: string, link: ApplyLink, allocation: Allocation) {
  if (weekStart !== allocation.weekStart || link.projectId !== allocation.projectId ||
      link.employeeId !== allocation.employeeId || link.weekStart !== allocation.weekStart ||
      link.skillId !== allocation.skillId) return demands
  return demands.flatMap(row => {
    if (row.skillId !== link.skillId) return [row]
    const exact = parseHoursInput(row.hours.trim().replace(',', '.'))
    if (!exact) return [row]
    const [a, ea] = exact.split('e')
    const [b, eb] = allocation.hoursExact.split('e')
    const scale = Math.min(Number(ea), Number(eb))
    const left = BigInt(a) * 10n ** BigInt(Number(ea) - scale) -
      BigInt(b) * 10n ** BigInt(Number(eb) - scale)
    if (left <= 0n) return []
    const digits = left.toString()
    const coefficient = digits.replace(/0+$/, '')
    const hours = exactHoursInput(`${coefficient}e${scale + digits.length - coefficient.length}`)
    return [{ ...row, hours }]
  })
}
