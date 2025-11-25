import axios from "axios";
import http from "http";
import https from "https";

const isServer = typeof window === "undefined";

// 在 Node.js 環境使用 keep-alive，減少 TCP/TLS 建連成本
const httpAgent = isServer ? new http.Agent({ keepAlive: true, maxSockets: 50 }) : undefined;
const httpsAgent = isServer ? new https.Agent({ keepAlive: true, maxSockets: 50 }) : undefined;

export const apiClient = axios.create({
    baseURL: isServer
        ? `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api`
        : "/api",
    timeout: 30000,
    httpAgent,
    httpsAgent,
});

apiClient.interceptors.response.use(
	(res) => res,
	(err) => Promise.reject(err)
);
