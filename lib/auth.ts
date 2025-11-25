import type { NextAuthOptions, Session } from "next-auth";
import { getServerSession as nextAuthGetServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import FacebookProvider from "next-auth/providers/facebook";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";

export type AppSession = {
  user?: {
    id: string;
    name?: string | null;
    email?: string | null;
    username?: string | null;
    image?: string | null;
  };
} | null;

/**
 * 檢查用戶是否存在於資料庫中（不自動建立）
 * 如果存在則返回用戶資料，不存在則返回 null
 */
async function findUserByIdOrEmail(id: string, email?: string | null) {
  try {
    // 先嘗試用 id 查找
    let dbUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        image: true,
      },
    });

    // 如果沒找到且 email 存在，嘗試用 email 查找
    if (!dbUser && email) {
      dbUser = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          username: true,
          name: true,
          email: true,
          image: true,
        },
      });
    }

    return dbUser;
  } catch (error: any) {
    console.error("[findUserByIdOrEmail] Error:", {
      error: error.message,
      code: error.code,
    });
    return null;
  }
}

export const authOptions: NextAuthOptions = {
  // 使用 JWT strategy 時不需要 adapter，我們手動管理用戶
  // adapter: PrismaAdapter(prisma) as any,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
    }),
    // Facebook（若未設定環境變數則跳過）
    ...(process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET
      ? [
          FacebookProvider({
            clientId: process.env.FACEBOOK_CLIENT_ID!,
            clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
          }),
        ]
      : []),
    // Credentials：以 userID (username) 直接登入（教學用途）
    CredentialsProvider({
      name: "userID",
      credentials: {
        userID: { label: "UserID", type: "text", placeholder: "your_id" },
      },
      async authorize(credentials) {
        const userID = (credentials?.userID || "").trim();
        if (!userID) return null;
        // 規則：3-20 字元，開頭字母，僅 a-z0-9_
        const valid = /^[a-z][a-z0-9_]{2,19}$/i.test(userID);
        if (!valid) return null;
        const dbUser = await prisma.user.findUnique({
          where: { username: userID },
          select: { id: true, email: true, name: true, image: true, username: true },
        });
        if (!dbUser) return null;
        return {
          id: dbUser.id,
          email: dbUser.email || undefined,
          name: dbUser.name || dbUser.username,
          image: dbUser.image || undefined,
        } as any;
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  pages: {
    signIn: "/signin",
    newUser: "/onboarding", // 新用戶導向補完 username
  },
  callbacks: {
    /**
     * JWT Callback: 處理 token 的創建和更新
     * - 初次登入時：創建用戶並設置 token
     * - 後續請求時：從資料庫更新用戶資訊
     */
    async jwt({ token, user, trigger, session }) {
      console.log("[DEBUG] jwt callback triggered", {
        token,
        user,
        trigger,
        session,
      });
      try {
        // 來自前端的 update(session) 呼叫時，把更新內容合併進 token
        if (trigger === "update" && (session as any)?.user) {
          const sUser = (session as any).user;
          console.log("[DEBUG] Updating token with session user", sUser);
          if (typeof sUser.username === "string")
            token.username = sUser.username;
          if (typeof sUser.name === "string") token.name = sUser.name;
          if (typeof sUser.email === "string") token.email = sUser.email;
          if (typeof sUser.image === "string") token.picture = sUser.image;
        }

        // 初次登入：處理新用戶
        if (user) {
          console.log("[DEBUG] First login detected", user);
          token.userId = user.id;
          token.email = user.email || undefined;
          token.name = user.name || undefined;
          // 有些 Provider 可能提供 picture 而非 image
          token.picture =
            (user as any).image || (user as any).picture || undefined;

          // 查找用戶是否已存在於資料庫
          const dbUser = await findUserByIdOrEmail(user.id, user.email);
          console.log("[DEBUG] Database user lookup result", dbUser);
          if (dbUser) {
            token.username = dbUser.username;
            token.name = dbUser.name || undefined;
            token.email = dbUser.email || undefined;
            token.picture = dbUser.image || undefined;
          } else {
            // 如果用戶不存在於資料庫，確保 username 為 undefined
            // 這樣 middleware 會導向 onboarding
            token.username = undefined;
          }
        }

        // 更新 token 時：從資料庫獲取最新用戶資訊
        // 只在明確觸發 update 時才重新從資料庫獲取
        if (token.userId && trigger === "update") {
          try {
            console.log(
              "[DEBUG] Fetching latest user info from database",
              token.userId
            );
            const dbUser = await prisma.user.findUnique({
              where: { id: token.userId as string },
              select: {
                username: true,
                name: true,
                email: true,
                image: true,
              },
            });

            console.log("[DEBUG] Latest user info fetched", dbUser);

            if (dbUser) {
              token.username = dbUser.username;
              token.name = dbUser.name || undefined;
              token.email = dbUser.email || undefined;
              token.picture = dbUser.image || undefined;
            }
          } catch (error: any) {
            console.error("[DEBUG] Error fetching user from database", {
              error: error.message,
              userId: token.userId,
            });
            // 發生錯誤時，保持現有的 token.username 值
          }
        }

        return token;
      } catch (error: any) {
        console.error("[DEBUG] Unexpected error in jwt callback", {
          error: error.message,
          stack: error.stack,
        });

        if (!token.userId && user) {
          token.userId = user.id;
        }

        return token;
      }
    },

    /**
     * Session Callback: 將 token 資訊傳遞到 session
     */
    async session({ session, token }): Promise<Session> {
      if (session.user && token.userId) {
        (session.user as any).id = token.userId as string;
        (session.user as any).username = token.username as string | undefined;
        if (token.name) session.user.name = token.name as string;
        if (token.email) session.user.email = token.email as string;
        if (token.picture) session.user.image = token.picture as string;
      }
      return session;
    },

    /**
     * SignIn Callback: 驗證登入是否允許
     * 使用 JWT strategy 時，也需要在這裡確保用戶存在
     */
    async signIn({ user, account }) {
      try {
        // OAuth：建議有 email；Credentials：允許沒有 email
        if (account?.provider !== "credentials") {
          if (!user.email) {
            console.error("[signIn] No email provided for OAuth");
            return false;
          }
        }

        // 使用 JWT strategy 時，不自動創建用戶
        // 讓 onboarding 頁面處理用戶建立
        console.log(`[signIn callback] User signing in: ${user.email}`);

        // 允許登入
        return true;
      } catch (error: any) {
        console.error("[signIn callback] Unexpected error:", {
          error: error.message,
        });
        // 即使出錯也允許登入（讓其他 callback 處理）
        return true;
      }
    },
  },
  events: {
    /**
     * 當使用 JWT strategy 時，PrismaAdapter 不會自動創建 User 記錄
     * 我們需要在這裡確保用戶被創建
     */
    async createUser({ user }) {
      // 使用 JWT strategy 時不會觸發此事件
      // 用戶建立由 onboarding 頁面處理
      console.log(
        `[createUser event] User logged in: ${user.email || user.id}`
      );
    },
    async signIn({ user, isNewUser }) {
      try {
        if (user.email) {
          console.log(
            `[signIn event] User signed in: ${user.email} (new: ${isNewUser})`
          );
        }
      } catch (error: any) {
        console.error("[signIn event] Error:", error);
      }
    },
  },
  debug: process.env.NODE_ENV === "development",
};

// Helper function to get server session with proper typing
export async function getServerSession(): Promise<AppSession> {
  const session = await nextAuthGetServerSession(authOptions);
  return session as AppSession;
}
