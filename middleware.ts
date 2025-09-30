// import { NextResponse } from "next/server"
// import type { NextRequest } from "next/server"

// export function middleware(request: NextRequest) {
//   // Get the pathname of the request
//   const { pathname } = request.nextUrl

//   // Skip middleware for static files and API routes
//   if (pathname.startsWith("/_next") || pathname.startsWith("/api") || pathname.includes(".")) {
//     return NextResponse.next()
//   }

//   // For client-side routing, we'll let the components handle auth checks
//   // This middleware is mainly for server-side protection if needed
//   return NextResponse.next()
// }

// export const config = {
//   matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
// }
// import { NextResponse } from "next/server"
// import type { NextRequest } from "next/server"

// // List your protected pages here (prefix match)
// const PROTECTED_PREFIXES = ["/dashboard", "/pools", "/profile", "/referrals"]

// // Public routes that should always be reachable
// const PUBLIC_ROUTES = ["/", "/login", "/news"] // add/remove as needed

// function isProtectedPath(pathname: string) {
//   return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))
// }

// function isPublicPath(pathname: string) {
//   return PUBLIC_ROUTES.some((p) => pathname === p || pathname.startsWith(p + "/"))
// }

// export function middleware(request: NextRequest) {
//   const { pathname } = request.nextUrl

//   // Skip static files & API
//   if (
//     pathname.startsWith("/_next") ||
//     pathname.startsWith("/api") ||
//     pathname.startsWith("/public") ||
//     pathname.includes(".")
//   ) {
//     return NextResponse.next()
//   }

//   // Read the auth cookie set by /api/auth/verify or /api/auth/login
//   const token = request.cookies.get("rainbnb_token")?.value
//   const isAuthed = Boolean(token)

//   // 1) If going to a protected page without a token -> /login
//   if (isProtectedPath(pathname) && !isAuthed) {
//     const url = request.nextUrl.clone()
//     url.pathname = "/login"
//     url.searchParams.set("next", pathname) // optional: to redirect back after login
//     return NextResponse.redirect(url)
//   }

//   // 2) If already authed and visiting /login -> /dashboard
//   if (isPublicPath(pathname) && pathname.startsWith("/login") && isAuthed) {
//     const url = request.nextUrl.clone()
//     url.pathname = "/dashboard"
//     return NextResponse.redirect(url)
//   }

//   return NextResponse.next()
// }

// export const config = {
//   // Only run middleware on the routes we care about (faster & avoids touching /api)
//   matcher: [
//     "/",
//     "/login",
//     "/dashboard/:path*",
//     "/pools/:path*",
//     "/profile/:path*",
//     "/referrals/:path*",
//     "/news/:path*",
//   ],
// }
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  // Get the pathname of the request
  const { pathname } = request.nextUrl

  // Skip middleware for static files and API routes
  if (pathname.startsWith("/_next") || pathname.startsWith("/api") || pathname.includes(".")) {
    return NextResponse.next()
  }

  // For client-side routing, we'll let the components handle auth checks
  // This middleware is mainly for server-side protection if needed
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
