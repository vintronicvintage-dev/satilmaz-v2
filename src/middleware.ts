import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const path = request.nextUrl.pathname;

  // Supabase must exchange recovery codes before authentication is required.
  if (path === "/auth/callback") return response;

  // Password recovery pages must be reachable without an active session.
  const passwordRecoveryPath =
    path === "/parolami-unuttum" || path === "/sifre-yenile";

  // Public pages perform their own user lookup when needed; skip this extra
  // network round-trip for listing/category navigation.
  const publicPath =
    path === "/" || path.startsWith("/ilan/") || path.startsWith("/profil/");
  if (publicPath || passwordRecoveryPath) return response;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !path.startsWith("/giris") && !publicPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/giris";
    return NextResponse.redirect(url);
  }

  if (user && path.startsWith("/giris")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
