/**
 * 手动同步 AI 雷达最新数据：pnpm db:sync
 *
 * 与后台「获取最新数据」按钮、前台「刷新数据」按钮走同一套逻辑（src/lib/radar-sync.ts），
 * 适合部署后跑一次，或接到 crontab 里定时刷新。
 */
import { config } from "dotenv";
config({ path: ".env.production" });
config({ path: ".env.local" });
config();

async function main() {
  const { syncRadar } = await import("../src/lib/radar-sync");
  const result = await syncRadar();
  console.log(result.ok ? "✓ " : "✗ ", result.message);
  console.log(
    `  动态：新增 ${result.postsAdded} / 更新 ${result.postsUpdated}，重置记录新增 ${result.resetsAdded}，新账号 ${result.authorsAdded}`,
  );
  process.exit(result.ok ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
