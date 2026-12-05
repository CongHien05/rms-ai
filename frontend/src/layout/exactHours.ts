const canonical = /^(-?)([1-9](?:[0-9]*[1-9])?)e(0|-?[1-9][0-9]{0,2})$/

export function exactHoursInput(value: string): string {
  if (value === '0') return '0'
  const match = canonical.exec(value)
  if (!match || match[0] !== value || value.length > 672) return ''
  const [, sign, digits, rawExponent] = match
  const exponent = Number(rawExponent)
  if (exponent < -324 || exponent > 999) return ''
  const point = digits.length + exponent
  if (point <= 0) return `${sign}0.${'0'.repeat(-point)}${digits}`
  if (point >= digits.length) return sign + digits + '0'.repeat(exponent)
  return `${sign}${digits.slice(0, point)}.${digits.slice(point)}`
}

export function displayExactHours(value: string): string {
  return exactHoursInput(value).replace('.', ',') || '—'
}

export function parseHoursInput(value: string): string | undefined {
  if (value.length > 672) return
  const match = /^([0-9]*)(?:\.([0-9]*))?(?:e([+-]?[0-9]{1,3}))?$/i.exec(value)
  if (!match || match[0] !== value) return
  const [, integer, fraction = '', power = '0'] = match
  let digits = (integer + fraction).replace(/^0+/, '')
  if (!digits) return
  const trailing = digits.match(/0+$/)?.[0].length ?? 0
  const exponent = Number(power) - fraction.length + trailing
  if (exponent < -324 || exponent > 308) return
  if (trailing) digits = digits.slice(0, -trailing)
  const exact = `${digits}e${exponent}`
  return exact.length <= 672 && Number.isFinite(Number(exact)) ? exact : undefined
}

export function displayHoursGap(required: number, supported: number, supportedExact?: string) {
  const gap = hoursDifference(supported, required, supportedExact)
  return gap ? displayHourUnits(gap.units < 0n ? 0n : gap.units, gap.exponent) : '—'
}

export function displayHourUnits(units: bigint, exponent: number) {
  if (units === 0n) return '0'
  const digits = (units < 0n ? -units : units).toString()
  const coefficient = digits.replace(/0+$/, '')
  return displayExactHours(`${units < 0n ? '-' : ''}${coefficient}e${exponent + digits.length - coefficient.length}`)
}

function hoursDifference(before: number, after: number, beforeExact?: string, afterExact?: string) {
  const from = beforeExact ?? (before === 0 ? '0' : parseHoursInput(String(before)))
  const to = afterExact ?? (after === 0 ? '0' : parseHoursInput(String(after)))
  if (!from || !to || !exactHoursInput(from) || !exactHoursInput(to)) return null
  const [fromDigits, fromPower = '0'] = from.split('e')
  const [toDigits, toPower = '0'] = to.split('e')
  const exponent = Math.min(Number(fromPower), Number(toPower))
  return { exponent, units: BigInt(toDigits) * 10n ** BigInt(Number(toPower) - exponent) -
    BigInt(fromDigits) * 10n ** BigInt(Number(fromPower) - exponent) }
}

export function displayHoursDelta(before: number, after: number, beforeExact?: string, afterExact?: string) {
  const delta = hoursDifference(before, after, beforeExact, afterExact)
  if (!delta) return '—'
  const displayed = displayHourUnits(delta.units, delta.exponent)
  return displayed === '—' ? displayed : `${delta.units > 0n ? '+' : ''}${displayed} giờ`
}

export function summarizeHourUnits(fulfilled: string, unmet: string, exponent: number) {
  if (!/^\d{1,672}$/.test(fulfilled) || !/^\d{1,672}$/.test(unmet) ||
    !Number.isInteger(exponent) || exponent < -324 || exponent > 999) return null
  const supported = BigInt(fulfilled)
  const missing = BigInt(unmet)
  const requested = supported + missing
  return {
    requested: displayHourUnits(requested, exponent),
    fulfilled: displayHourUnits(supported, exponent),
    unmet: displayHourUnits(missing, exponent),
    ratio: requested > 0n ? Number((supported * 1000n + requested / 2n) / requested) / 1000 : null,
  }
}
