import { cookies } from 'next/headers'
import { normalizeLocale, type Locale } from './translations'

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies()
  return normalizeLocale(cookieStore.get('impact-gam-lang')?.value)
}
