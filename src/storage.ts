export const save = (key: string, value: any) => localStorage.setItem(key, JSON.stringify(value))

export const load = <T>(key: string): T | null => JSON.parse(localStorage.getItem(key) || 'null')
