export function normalizeDimensions(first, second) {
  const values = [first]
  if (second !== null && second !== undefined && second !== '') values.push(second)
  for (const value of values) {
    if (!/^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(String(value)) || Number(value) <= 0 || Number(value) > 99999) {
      throw new Error('尺寸须大于0且不超过99999，最多3位小数')
    }
  }
  const sizes = values.map(Number).sort((a, b) => a - b)
  return [sizes[0], sizes[1] === undefined ? null : sizes[1]]
}

export function dimensionLabel(spec) {
  if (!spec || spec.size_mm === null || spec.size_mm === undefined || spec.size_mm === '') return ''
  const sizes = [Number(spec.size_mm)]
  if (spec.size_mm_2 !== null && spec.size_mm_2 !== undefined && spec.size_mm_2 !== '') sizes.push(Number(spec.size_mm_2))
  return sizes.sort((a, b) => a - b).join(' × ')
}
