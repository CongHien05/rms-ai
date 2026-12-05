function searchableText(value: string) {
  return value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
}

export function matchesVietnameseText(value: string, query: string) {
  return searchableText(value).includes(searchableText(query.trim()))
}
