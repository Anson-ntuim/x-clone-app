import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    console.log("[MIDDLEWARE] Request:", path, "| Token:", token ? `User ${(token as any)?.userId}, Username: ${(token as any)?.username}` : "No token");

    // API 路由應該允許通過（不需要檢查 onboarding）
    if (path.startsWith("/api/")) {
      console.log("[MIDDLEWARE] Allowing API request:", path);
      return NextResponse.next();
    }

    // 檢查是否需要完成 onboarding（沒有 username）
    const username = (token as any)?.username as string | undefined;

    // 公開路徑（不需要登入或不需要完成 onboarding）
    const publicPaths = ["/signin", "/onboarding"];
    const isPublicPath =
      publicPaths.includes(path) || path.startsWith("/api/auth");

    // 如果已登入但沒有 username，強制導向 onboarding
    // 但允許訪問 signin 和 onboarding 頁面本身
    if (token && !username && !isPublicPath) {
      console.log("[MIDDLEWARE] User logged in but no username, redirecting to onboarding:", path);
      const onboardingUrl = new URL("/onboarding", req.url);
      // 如果原本有 callbackUrl，保留它以便完成 onboarding 後跳轉
      if (req.nextUrl.searchParams.has("callbackUrl")) {
        onboardingUrl.searchParams.set("callbackUrl", req.nextUrl.searchParams.get("callbackUrl")!);
      }
      return NextResponse.redirect(onboardingUrl);
    }

    // 如果未登入，允許訪問公開頁面
    if (!token && isPublicPath) {
      return NextResponse.next();
    }

    // 如果未登入且不是公開頁面，導向登入頁面
    if (!token && !isPublicPath) {
      const signInUrl = new URL("/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", path);
      return NextResponse.redirect(signInUrl);
    }

    console.log("[MIDDLEWARE] Allowing request:", path);
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => {
        // 允許所有請求通過（包括未登入的），我們在上面的邏輯中處理 onboarding
        return true;
      },
    },
    pages: {
      signIn: "/signin",
    },
  }
);

export const config = {
  // 攔截所有路徑（排除靜態資源和 API auth 路徑）
  matcher: [
    /*
     * 匹配所有路徑，除了：
     * - api/auth (NextAuth 內部路由)
     * - _next/static (靜態檔案)
     * - _next/image (圖片優化)
     * - favicon.ico, 等靜態檔案
     */
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
