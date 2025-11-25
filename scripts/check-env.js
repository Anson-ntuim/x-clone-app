#!/usr/bin/env node

/**
 * 檢查 NextAuth 所需的環境變數是否已設定
 */

// 載入 .env 檔案
const fs = require("fs");
const path = require("path");

const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  envContent.split("\n").forEach((line) => {
    const trimmedLine = line.trim();
    if (trimmedLine && !trimmedLine.startsWith("#")) {
      const equalIndex = trimmedLine.indexOf("=");
      if (equalIndex !== -1) {
        const key = trimmedLine.substring(0, equalIndex).trim();
        let value = trimmedLine.substring(equalIndex + 1).trim();
        // 移除引號
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        process.env[key] = value;
      }
    }
  });
}

const requiredEnvVars = ["DATABASE_URL", "NEXTAUTH_URL", "NEXTAUTH_SECRET"];

const optionalProviders = [
  { name: "Google", vars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"] },
  { name: "GitHub", vars: ["GITHUB_ID", "GITHUB_SECRET"] },
];

console.log("🔍 檢查 NextAuth 環境變數...\n");

let hasErrors = false;
let hasProvider = false;

// 檢查必要變數
console.log("📋 必要環境變數:");
requiredEnvVars.forEach((varName) => {
  const value = process.env[varName];
  if (!value) {
    console.log(`  ❌ ${varName} - 未設定`);
    hasErrors = true;
  } else {
    const displayValue =
      varName.includes("SECRET") || varName.includes("PASSWORD")
        ? "***" + value.slice(-4)
        : value;
    console.log(`  ✅ ${varName} - ${displayValue}`);
  }
});

// 檢查 OAuth providers
console.log("\n🔐 OAuth Providers (至少需要一個):");
optionalProviders.forEach(({ name, vars }) => {
  const allSet = vars.every((v) => process.env[v]);
  if (allSet) {
    console.log(`  ✅ ${name} - 已設定`);
    hasProvider = true;
  } else {
    const missing = vars.filter((v) => !process.env[v]);
    console.log(`  ⚠️  ${name} - 缺少: ${missing.join(", ")}`);
  }
});

if (!hasProvider) {
  console.log("\n❌ 錯誤: 至少需要設定一個 OAuth provider!");
  hasErrors = true;
}

// 總結
console.log("\n" + "=".repeat(50));
if (hasErrors) {
  console.log("❌ 環境變數檢查失敗");
  console.log("\n請參考 NEXTAUTH_SETUP.md 設定環境變數。");
  process.exit(1);
} else {
  console.log("✅ 環境變數檢查通過!");
  console.log("\n您可以開始使用 NextAuth 功能了。");
  process.exit(0);
}
