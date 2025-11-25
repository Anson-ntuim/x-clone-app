# Prisma x NextAuth 整合筆記（草稿）

下列模型需加入或確認存在（請在導入 next-auth 前審閱並調整）：

```prisma
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}
```

注意事項：

- `User` 模型需與現有欄位相容（保留 `id`、可選 `email`）
- 若導入 email 登入，請新增 `email` 與 `emailVerified`
- 建議為 `User.username` 保持唯一以支援現有路由

遷移步驟建議：

1. 加入上述模型至 `schema.prisma`
2. `npx prisma migrate dev -n add_nextauth_models`
3. 檢查索引與外鍵
