import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("dedicated-server Docker delivery contract", () => {
  it("uses a reproducible multi-stage build and runtime healthcheck", () => {
    const dockerfile = read("Dockerfile");
    expect(dockerfile).toContain("bun install --frozen-lockfile");
    expect(dockerfile).toContain("bun run build");
    expect(dockerfile).toContain("FROM nginx:1.27-alpine AS runtime");
    expect(dockerfile).toContain("BACKEND_UPSTREAM");
    expect(dockerfile).toContain("HEALTHCHECK");
    expect(dockerfile).toContain("/opt/erg-dist");
    expect(dockerfile).toContain("15-promote-erg-release.sh");
  });

  it("keeps runtime BE switching outside the FE build and hardens the container", () => {
    const compose = read("docker-compose.yml");
    const nginx = read("deploy/nginx/default.conf.template");
    expect(compose).toContain("BACKEND_UPSTREAM");
    expect(compose).toContain("no-new-privileges:true");
    expect(compose).toContain("read_only: true");
    expect(compose).toContain("erg-fe-release-store:/usr/share/nginx/html");
    expect(compose).toContain("restart: unless-stopped");
    expect(nginx).toContain("proxy_pass ${BACKEND_UPSTREAM};");
    expect(nginx).toContain("location = /healthz");
    expect(nginx).toContain("try_files $uri $uri/ /index.html;");
    // Without ^~ the static-file regex wins for avatar URLs (/api/v1/users/avatars/<id>.jpg) and answers 404.
    expect(nginx).toContain("location ^~ /api/ {");
    // The realtime socket is same-origin too; without this block the SPA fallback swallows the upgrade.
    const socketBlock = nginx.slice(nginx.indexOf("location = /ws {"), nginx.indexOf("location / {"));
    expect(socketBlock).toContain("proxy_set_header Upgrade $http_upgrade;");
  });

  it("sends the retired lcms host to lms with a permanent redirect, keeping the path", () => {
    const nginx = read("deploy/nginx/default.conf.template");
    const lcmsBlock = nginx.slice(nginx.indexOf("server_name lcms.erg.edu.vn;"), nginx.indexOf("server_name _;"));
    expect(lcmsBlock).toContain("return 301 https://lms.erg.edu.vn$request_uri;");
    expect(nginx).toContain("listen 80 default_server;");
  });

  it("promotes assets first, index atomically, and the service worker last", () => {
    const promotion = read("deploy/docker/promote-release.sh");
    const assetCopy = promotion.indexOf('"$SOURCE_ROOT/assets/."');
    const indexPromotion = promotion.indexOf('promote_file "index.html"');
    const serviceWorkerPromotion = promotion.indexOf('promote_file "sw.js"');

    expect(assetCopy).toBeGreaterThan(-1);
    expect(indexPromotion).toBeGreaterThan(assetCopy);
    expect(serviceWorkerPromotion).toBeGreaterThan(indexPromotion);
    expect(promotion).toContain('mv -f "$temporary_path" "$target_path"');
  });

  it("deploys a release on the server without recreating the nginx that carries /api and /ws", () => {
    const deploy = read("deploy/docker/deploy.sh");
    const promotion = read("deploy/docker/promote-release.sh");
    // Files are copied into the running container's volume; the container is recreated only when its shell changed.
    expect(deploy).toContain('--volumes-from "$NAME"');
    expect(deploy).toContain('if [ "$RECREATE" = 1 ]; then up "$2"');
    expect(deploy).toContain('echo "$SHA" > "$FE_DIR/DEPLOYED"');
    // A restart of that long-lived container must not put its own older build back.
    expect(read("deploy/docker/compose.server.yml")).toContain("ERG_PROMOTE_ONLY_EMPTY");
    expect(promotion.indexOf("ERG_PROMOTE_ONLY_EMPTY")).toBeGreaterThan(-1);
    expect(promotion.indexOf("ERG_PROMOTE_ONLY_EMPTY")).toBeLessThan(promotion.indexOf('"$SOURCE_ROOT/assets/."'));
  });

  // Outside Git Bash, `bash` on Windows is WSL.
  it.skipIf(process.platform === "win32" && !process.env.MSYSTEM)("groups the deploy notice by kind of change, with safe HTML", () => {
    const changes = [
      '• PR #9: [UI][LMS] Bảng <b> & "lọc"',
      "• PR #8: fix(pet): eggs queue",
      "• PR #7: [Feature][Game] Leo núi",
      "• Đổi tên nút",
      "… và 3 PR nữa",
    ].join("\n");
    const script = `${/^pretty_changes\(\)[^]*?^\}/m.exec(read("deploy/docker/deploy.sh"))?.[0]}\npretty_changes o/r <<'EOF'\n${changes}\nEOF\n`;
    const link = (n: number) => `(<a href="https://github.com/o/r/pull/${n}">#${n}</a>)`;
    expect(execFileSync("bash", ["-s"], { input: script, encoding: "utf8" }).trim()).toBe(
      [
        `<b>✨ Tính năng mới</b>\n• <b>Game</b>: Leo núi ${link(7)}`,
        `<b>🐛 Sửa lỗi</b>\n• <b>Pet</b>: Eggs queue ${link(8)}`,
        `<b>🎨 Giao diện</b>\n• <b>LMS</b>: Bảng &lt;b&gt; &amp; "lọc" ${link(9)}`,
        "<b>🔧 Thay đổi khác</b>\n• Đổi tên nút\n… và 3 PR nữa",
      ].join("\n\n"),
    );
  });

  it("keeps update pointers fresh while caching only hashed Vite assets as immutable", () => {
    const nginx = read("deploy/nginx/default.conf.template");
    const vercel = read("vercel.json");

    expect(nginx).toContain("location = /index.html");
    expect(nginx).toContain("location = /sw.js");
    expect(nginx).toContain("location = /manifest.webmanifest");
    expect(nginx).toContain("location ^~ /assets/");
    expect(nginx).toContain('Cache-Control "public, max-age=31536000, immutable"');
    expect(nginx).toContain('Cache-Control "no-cache, no-store, must-revalidate"');
    expect(vercel).toContain('"source": "/assets/(.*)"');
    expect(vercel).toContain('"source": "/sw.js"');
  });

  it("documents emergency upstream rotation and rollback", () => {
    const guide = read("docs/deployment/dedicated-server.md");
    expect(guide).toContain("--force-recreate");
    expect(guide).toContain("No FE rebuild is required");
    expect(guide).toContain("Rollback");
  });
});
