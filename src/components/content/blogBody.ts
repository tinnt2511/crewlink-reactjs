import type { DocNode } from '../../api/postApi';

/**
 * Trình soạn blog dùng cú pháp đánh dấu gọn (như Markdown) rồi đổi sang tài liệu ProseMirror mà backend nhận
 * (`type = doc`), và đổi ngược khi sửa bài. Chỉ sinh node/mark trong danh sách trắng của `BlogBodyRenderer`:
 * paragraph, heading, blockquote, bulletList, orderedList, listItem, codeBlock, hardBreak, horizontalRule, image,
 * text; mark bold, italic, underline, strike, code, link.
 *
 * Khối: `# `…`###### ` tiêu đề · `> ` trích dẫn · `- ` danh sách · `1. ` danh sách số · ``` khối mã · `---` kẻ ngang ·
 * `![mô tả](media:<id>)` ảnh đã tải lên blog. Dòng liền nhau trong một đoạn được nối bằng xuống dòng.
 * Chữ: `**đậm**` · `*nghiêng*` · `++gạch chân++` · `~~gạch ngang~~` · `` `mã` `` · `[chữ](https://…)`.
 */
export const BLOG_SYNTAX_HELP = [
	['# Tiêu đề', 'Tiêu đề (1–6 dấu #)'], ['**đậm**  *nghiêng*  ++gạch chân++  ~~gạch ngang~~', 'Định dạng chữ'],
	['[chữ](https://...)', 'Liên kết (http, https, mailto)'], ['- mục', 'Danh sách'], ['1. mục', 'Danh sách số'],
	['> trích dẫn', 'Trích dẫn'], ['```', 'Khối mã (mở và đóng)'], ['---', 'Đường kẻ ngang'], ['`mã`', 'Mã trong dòng'],
] as const;

type Mark = NonNullable<DocNode['marks']>[number];

const INLINE = /\*\*(.+?)\*\*|\+\+(.+?)\+\+|~~(.+?)~~|\*([^*\s][^*]*?)\*|`([^`]+)`|\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/;

function inline(text: string, marks: Mark[] = []): DocNode[] {
	const out: DocNode[] = [];
	const plain = (value: string) => { if (value) out.push(marks.length ? { type: 'text', text: value, marks } : { type: 'text', text: value }); };
	let rest = text;
	while (rest) {
		const m = INLINE.exec(rest);
		if (!m) { plain(rest); break; }
		plain(rest.slice(0, m.index));
		if (m[1] !== undefined) out.push(...inline(m[1], [...marks, { type: 'bold' }]));
		else if (m[2] !== undefined) out.push(...inline(m[2], [...marks, { type: 'underline' }]));
		else if (m[3] !== undefined) out.push(...inline(m[3], [...marks, { type: 'strike' }]));
		else if (m[4] !== undefined) out.push(...inline(m[4], [...marks, { type: 'italic' }]));
		else if (m[5] !== undefined) out.push({ type: 'text', text: m[5], marks: [...marks, { type: 'code' }] });
		else out.push(...inline(m[6], [...marks, { type: 'link', attrs: { href: m[7] } }]));
		rest = rest.slice(m.index + m[0].length);
	}
	return out;
}

/** Các dòng của một đoạn → nội dung inline, nối bằng hardBreak. */
function lines(rows: string[]): DocNode[] {
	return rows.flatMap((row, i) => i === 0 ? inline(row) : [{ type: 'hardBreak' }, ...inline(row)]);
}

const paragraph = (rows: string[]): DocNode => {
	const content = lines(rows);
	return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
};

const IMAGE = /^!\[([^\]]*)\]\(media:([0-9a-fA-F-]{36})\)$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const BULLET = /^[-*]\s+(.*)$/;
const ORDERED = /^(\d+)\.\s+(.*)$/;

export function textToDoc(source: string): DocNode {
	const rows = source.replace(/\r\n?/g, '\n').split('\n');
	const blocks: DocNode[] = [];
	let i = 0;
	const collect = (test: RegExp) => { const items: RegExpExecArray[] = []; let m; while (i < rows.length && (m = test.exec(rows[i]))) { items.push(m); i++; } return items; };
	while (i < rows.length) {
		const row = rows[i];
		const trimmed = row.trim();
		if (!trimmed) { i++; continue; }
		if (trimmed.startsWith('```')) {
			const language = trimmed.slice(3).trim().toLowerCase();
			const code: string[] = [];
			i++;
			while (i < rows.length && rows[i].trim() !== '```') code.push(rows[i++]);
			i++;
			const text = code.join('\n');
			blocks.push({ type: 'codeBlock', ...(language ? { attrs: { language } } : {}), ...(text ? { content: [{ type: 'text', text }] } : {}) });
			continue;
		}
		if (/^(-{3,}|\*{3,})$/.test(trimmed)) { blocks.push({ type: 'horizontalRule' }); i++; continue; }
		const image = IMAGE.exec(trimmed);
		if (image) { blocks.push({ type: 'image', attrs: { mediaId: image[2], alt: image[1] } }); i++; continue; }
		const heading = HEADING.exec(trimmed);
		if (heading) {
			const content = inline(heading[2]);
			blocks.push({ type: 'heading', attrs: { level: heading[1].length }, ...(content.length ? { content } : {}) });
			i++; continue;
		}
		if (trimmed.startsWith('>')) {
			const quoted = collect(/^\s*>\s?(.*)$/).map(m => m[1]);
			blocks.push({ type: 'blockquote', content: [paragraph(quoted)] });
			continue;
		}
		if (BULLET.test(trimmed)) {
			const items = collect(/^\s*[-*]\s+(.*)$/);
			blocks.push({ type: 'bulletList', content: items.map(m => ({ type: 'listItem', content: [paragraph([m[1]])] })) });
			continue;
		}
		const ordered = ORDERED.exec(trimmed);
		if (ordered) {
			const items = collect(/^\s*\d+\.\s+(.*)$/);
			const start = Number(ordered[1]);
			blocks.push({ type: 'orderedList', ...(start > 1 ? { attrs: { start } } : {}), content: items.map(m => ({ type: 'listItem', content: [paragraph([m[1]])] })) });
			continue;
		}
		const para: string[] = [];
		while (i < rows.length && rows[i].trim() && !isBlockStart(rows[i].trim())) para.push(rows[i++].trim());
		if (!para.length) para.push(rows[i++].trim());
		blocks.push(paragraph(para));
	}
	return { type: 'doc', content: blocks.length ? blocks : [{ type: 'paragraph' }] };
}

function isBlockStart(row: string) {
	return row.startsWith('```') || row.startsWith('>') || HEADING.test(row) || BULLET.test(row) || ORDERED.test(row) || IMAGE.test(row) || /^(-{3,}|\*{3,})$/.test(row);
}

const MARK_SYNTAX: Record<string, [string, string]> = { bold: ['**', '**'], italic: ['*', '*'], underline: ['++', '++'], strike: ['~~', '~~'], code: ['`', '`'] };

const linkOf = (node: DocNode) => node.type === 'text' ? node.marks?.find(m => m.type === 'link')?.attrs?.href as string | undefined : undefined;

function markedText(node: DocNode): string {
	let text = node.text ?? '';
	for (const mark of node.marks ?? []) {
		if (MARK_SYNTAX[mark.type]) text = `${MARK_SYNTAX[mark.type][0]}${text}${MARK_SYNTAX[mark.type][1]}`;
	}
	return text;
}

/** Các text liền nhau cùng một liên kết gộp lại thành một `[…](href)` để định dạng bên trong không làm vỡ liên kết. */
function inlineText(nodes: DocNode[] = []): string {
	let out = '';
	for (let i = 0; i < nodes.length; i++) {
		const node = nodes[i];
		if (node.type === 'hardBreak') { out += '\n'; continue; }
		if (node.type !== 'text') continue;
		const href = linkOf(node);
		if (!href) { out += markedText(node); continue; }
		let label = markedText(node);
		while (i + 1 < nodes.length && linkOf(nodes[i + 1]) === href) label += markedText(nodes[++i]);
		out += `[${label}](${href})`;
	}
	return out;
}

const blockText = (node: DocNode): string => node.content?.map(child => child.type === 'paragraph' ? inlineText(child.content) : blockText(child)).join('\n') ?? '';

export function docToText(doc: DocNode | null | undefined): string {
	return (doc?.content ?? []).map(node => {
		switch (node.type) {
			case 'heading': return `${'#'.repeat(Number(node.attrs?.level ?? 2))} ${inlineText(node.content)}`;
			case 'blockquote': return blockText(node).split('\n').map(row => `> ${row}`).join('\n');
			case 'bulletList': return (node.content ?? []).map(item => `- ${blockText(item).replace(/\n/g, ' ')}`).join('\n');
			case 'orderedList': {
				const start = Number(node.attrs?.start ?? 1);
				return (node.content ?? []).map((item, i) => `${start + i}. ${blockText(item).replace(/\n/g, ' ')}`).join('\n');
			}
			case 'codeBlock': return `\`\`\`${String(node.attrs?.language ?? '')}\n${inlineText(node.content)}\n\`\`\``;
			case 'horizontalRule': return '---';
			case 'image': return `![${String(node.attrs?.alt ?? '')}](media:${String(node.attrs?.mediaId ?? '')})`;
			default: return inlineText(node.content);
		}
	}).join('\n\n');
}
