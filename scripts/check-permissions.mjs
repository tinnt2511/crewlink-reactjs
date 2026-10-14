// Đối chiếu PERMISSIONS (src/constants/permissions.ts) với hằng số trong *Permissions.java của backend.
// Dùng: npm run check:permissions  (BACKEND_DIR mặc định ../crewlink; không thấy backend thì bỏ qua).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const backendDir = resolve(process.env.BACKEND_DIR ?? '../crewlink');
const javaRoot = join(backendDir, 'src/main/java');
if (!existsSync(javaRoot)) {
	console.log(`Bỏ qua: không thấy backend tại ${backendDir} (đặt BACKEND_DIR để kiểm tra).`);
	process.exit(0);
}

function javaFiles(dir) {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? javaFiles(path) : name.endsWith('Permissions.java') ? [path] : [];
	});
}

const backend = new Set();
for (const file of javaFiles(javaRoot)) {
	for (const m of readFileSync(file, 'utf8').matchAll(/String\s+[A-Z0-9_]+\s*=\s*"([A-Z0-9_]+)"/g)) backend.add(m[1]);
}

const source = readFileSync('src/constants/permissions.ts', 'utf8');
const block = source.match(/export const PERMISSIONS = \{([\s\S]*?)\} as const;/)?.[1] ?? '';
const frontend = new Set([...block.matchAll(/^\s*([A-Z0-9_]+):\s*'([A-Z0-9_]+)'/gm)].map((m) => {
	if (m[1] !== m[2]) { console.error(`Khóa và giá trị khác nhau: ${m[1]} -> ${m[2]}`); process.exitCode = 1; }
	return m[2];
}));

const missing = [...backend].filter((c) => !frontend.has(c)).sort();
const extra = [...frontend].filter((c) => !backend.has(c)).sort();
if (missing.length) console.error(`Thiếu ở frontend (${missing.length}): ${missing.join(', ')}`);
if (extra.length) console.error(`Thừa ở frontend, không có ở backend (${extra.length}): ${extra.join(', ')}`);
if (missing.length || extra.length || process.exitCode) process.exit(1);
console.log(`OK: ${frontend.size} permission khớp backend.`);
