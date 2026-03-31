import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'

type StorageDriver = {
  getItem(key: string): Promise<string | null> | string | null
  setItem(key: string, value: string): Promise<void> | void
  removeItem(key: string): Promise<void> | void
  clear(): Promise<void> | void
}

const localDriver: StorageDriver = {
  getItem: (key) => (typeof window === 'undefined' ? null : window.localStorage.getItem(key)),
  setItem: (key, value) => {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value)
  },
  removeItem: (key) => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key)
  },
  clear: () => {
    if (typeof window !== 'undefined') window.localStorage.clear()
  }
}

function toPromise<T>(v: Promise<T> | T): Promise<T> {
  return v instanceof Promise ? v : Promise.resolve(v)
}

export function useStorage(options?: { prefix?: MaybeRefOrGetter<string>; driver?: StorageDriver }) {
  const driver = options?.driver ?? localDriver
  const prefix = options?.prefix
  const withPrefix = (key: string) => {
    const p = toValue(prefix)
    return p ? `${p}:${key}` : key
  }

  async function get<T>(key: string, fallback?: T): Promise<T | undefined> {
    const raw = await toPromise(driver.getItem(withPrefix(key)))
    if (raw == null) return fallback
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }

  async function set<T>(key: string, value: T): Promise<void> {
    await toPromise(driver.setItem(withPrefix(key), JSON.stringify(value)))
  }

  async function remove(key: string): Promise<void> {
    await toPromise(driver.removeItem(withPrefix(key)))
  }

  async function clear(): Promise<void> {
    await toPromise(driver.clear())
  }

  async function seed(entries: Record<string, unknown>, opts?: { overwrite?: boolean }): Promise<void> {
    for (const k of Object.keys(entries)) {
      const exists = await toPromise(driver.getItem(withPrefix(k)))
      if (exists != null && !opts?.overwrite) continue
      await toPromise(driver.setItem(withPrefix(k), JSON.stringify(entries[k])))
    }
  }

  return { get, set, remove, clear, seed }
}
