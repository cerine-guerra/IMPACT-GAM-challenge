import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })

          supabaseResponse = NextResponse.next({ request })

          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options)
          })

          Object.entries(headers).forEach(([key, value]) => {
            supabaseResponse.headers.set(key, value)
          })
        },
      },
    }
  )

  const { data } = await supabase.auth.getClaims()
  const isAuthenticated = Boolean(data?.claims?.sub)

  const pathname = request.nextUrl.pathname
  const isProtectedRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/staff') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/pending-approval')

  if (!isAuthenticated && isProtectedRoute) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.search = ''
    return NextResponse.redirect(loginUrl)
  }

  if (isAuthenticated && (pathname.startsWith('/admin') || pathname.startsWith('/staff/audit'))) {
    const { data: isAdmin } = await supabase.rpc('is_admin')
    if (!isAdmin) {
      const { data: isStaff } = await supabase.rpc('is_staff')
      const fallbackUrl = request.nextUrl.clone()
      fallbackUrl.pathname = isStaff ? '/staff' : '/dashboard'
      fallbackUrl.search = ''
      return NextResponse.redirect(fallbackUrl)
    }
  } else if (isAuthenticated && pathname.startsWith('/staff')) {
    const { data: isStaff } = await supabase.rpc('is_staff')
    if (!isStaff) {
      const dashUrl = request.nextUrl.clone()
      dashUrl.pathname = '/dashboard'
      dashUrl.search = ''
      return NextResponse.redirect(dashUrl)
    }
  }

  return supabaseResponse
}
