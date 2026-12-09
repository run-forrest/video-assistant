import { readdir, readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const extension = join(root, 'extension');

export async function collect(directory) {
  const paths = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) paths.push(...(await collect(path)));
    else paths.push(path);
  }
  return paths;
}

export async function check() {
  const manifest = JSON.parse(await readFile(join(extension, 'manifest.json'), 'utf8'));
  const expected = [
    'https://cp.kuaishou.com/*',
    'https://creator.xiaohongshu.com/*',
    'https://creator.douyin.com/*',
    'https://channels.weixin.qq.com/*',
  ];
  if (JSON.stringify(manifest.host_permissions) !== JSON.stringify(expected))
    throw new Error('Manifest 必须只声明四个平台');
  if (manifest.update_url || manifest.externally_connectable || manifest.web_accessible_resources)
    throw new Error('修改版不能包含外部更新、连接或网页公开资源');
  if (manifest.permissions.some((value) => !['sidePanel', 'storage', 'scripting'].includes(value)))
    throw new Error('出现额外权限');
  for (const path of [
    manifest.background.service_worker,
    manifest.side_panel.default_path,
    ...Object.values(manifest.icons),
    ...manifest.content_scripts.flatMap((item) => item.js),
  ])
    await access(join(extension, path));
  const files = await collect(extension);
  for (const path of files) {
    if (path.endsWith('.js')) {
      execFileSync(process.execPath, ['--check', path], { stdio: 'pipe' });
      const source = await readFile(path, 'utf8');
      if (
        /marcolulu|api\/chrome-plugin|window\.postMessage|addEventListener\(["']message["']|\beval\(|new Function|\.innerHTML\s*=/.test(
          source,
        )
      )
        throw new Error('不允许的外联或执行入口：' + path);
      for (const match of source.matchAll(/(?:from\s+|import\s+)["'](\.[^"']+)["']/g))
        await access(resolve(dirname(path), match[1]));
    }
  }
  console.log(`检查通过：${files.length} 个资源，仅四个 HTTPS 平台；脚本语法及入口资源有效。`);
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await check();
