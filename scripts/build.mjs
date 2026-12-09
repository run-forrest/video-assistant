import { cp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { check, collect, root, extension } from './check.mjs';

await check();
const manifest = JSON.parse(await readFile(join(extension, 'manifest.json'), 'utf8'));
const dist = join(root, 'dist');
const release = join(root, 'release');
await rm(dist, { recursive: true, force: true });
await cp(extension, dist, { recursive: true });
await mkdir(release, { recursive: true });
const files = (await collect(dist)).sort();
const hashes = {};
for (const path of files)
  hashes[relative(dist, path)] = createHash('sha256')
    .update(await readFile(path))
    .digest('hex');
await writeFile(join(release, 'source-hashes.json'), JSON.stringify(hashes, null, 2) + '\n');
const output = join(release, `video-assistant-${manifest.version}.zip`);
execFileSync('python3', [
  '-c',
  'import pathlib,zipfile,sys; root=pathlib.Path(sys.argv[1]); out=zipfile.ZipFile(sys.argv[2],"w",zipfile.ZIP_DEFLATED); [out.write(p,p.relative_to(root)) for p in sorted(root.rglob("*")) if p.is_file()]; out.close()',
  dist,
  output,
]);
const digest = createHash('sha256')
  .update(await readFile(output))
  .digest('hex');
await writeFile(output + '.sha256', digest + '  ' + output.split('/').pop() + '\n');
console.log(`已生成：${output}\nSHA-256：${digest}`);
