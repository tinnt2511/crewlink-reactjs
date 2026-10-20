// Kiểm tra wiki khớp với route: mỗi route trong App.tsx có đúng một file wiki, mỗi file đủ mục bắt buộc.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath giải mã %xx: thư mục có ký tự không phải ASCII (ví dụ "SĐH") vẫn đọc được.
const root = fileURLToPath(new URL('..', import.meta.url));
const app = readFileSync(join(root, 'src/App.tsx'), 'utf8');
const routes = new Set([...app.matchAll(/<Route\s+path="([^"]+)"/g)].map(m => m[1]).filter(p => p !== '*'));
const dir = join(root, 'wiki');
const files = readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'README.md' && !f.startsWith('_'));
const REQUIRED = ['## 1. Mục đích', '## 2. Nghiệp vụ và quy tắc', '## 3. Hướng dẫn sử dụng', '## 4. Trạng thái và thông báo thường gặp',
	'## 5. API liên quan', '## 6. Giới hạn đã biết', '## 7. Nhật ký thay đổi'];
const errors = [];
const documented = new Map();
for (const file of files) {
	const text = readFileSync(join(dir, file), 'utf8');
	const row = text.match(/\|\s*\*\*Đường dẫn\*\*\s*\|([^\n]*)\|/);
	if (!row) { errors.push(`${file}: thiếu dòng "Đường dẫn"`); continue; }
	for (const p of [...row[1].matchAll(/`([^`]+)`/g)].map(m => m[1])) {
		if (documented.has(p)) errors.push(`${file}: route ${p} đã được mô tả ở ${documented.get(p)}`);
		documented.set(p, file);
	}
	for (const heading of REQUIRED) if (!text.includes(heading)) errors.push(`${file}: thiếu mục "${heading}"`);
	if (!/\|\s*\d{4}-\d{2}-\d{2}\s*\|/.test(text)) errors.push(`${file}: nhật ký thay đổi chưa có dòng nào`);
}
for (const r of routes) if (!documented.has(r)) errors.push(`route ${r} chưa có file wiki`);
for (const [p, f] of documented) if (!routes.has(p)) errors.push(`${f}: route ${p} không còn trong App.tsx`);
const index = readFileSync(join(dir, 'README.md'), 'utf8');
for (const file of files) if (!index.includes(`(./${file})`)) errors.push(`${file}: chưa có trong mục lục wiki/README.md`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Wiki hợp lệ: ${files.length} file, ${routes.size} route.`);
