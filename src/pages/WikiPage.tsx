import { useQuery } from '@tanstack/react-query';
import { Card, Empty, Flex, Input, Menu, Spin } from 'antd';
import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate, useSearchParams } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import { PageHeader } from '../layout/PageHeader';

/** File wiki nằm ở `wiki/*.md` (ngoài `src`), nạp thô theo yêu cầu; `_template.md` là mẫu nên bỏ qua. */
const FILES = import.meta.glob('../../wiki/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const INDEX_SLUG = 'README';
const slugOf = (path: string) => path.split('/').pop()!.replace(/\.md$/, '');
const SOURCES: Record<string, () => Promise<string>> = Object.fromEntries(
	Object.entries(FILES).map(([path, load]): [string, () => Promise<string>] => [slugOf(path), load]).filter(([slug]) => !slug.startsWith('_')));
/** Wiki viết chung cho người dùng và lập trình viên; chỉ hiển thị phần nghiệp vụ, bỏ quy ước cập nhật, mã nguồn, API và nhật ký thay đổi. */
function userFacing(text: string) {
	const withoutSections = text.split(/^(?=## )/m)
		.filter(section => !/^## (Quy ước cập nhật|\d+\.\s*Nhật ký thay đổi|Nhật ký thay đổi)/.test(section)).join('');
	return withoutSections.split('\n').filter(line => !/^\|\s*\*\*(Mã nguồn|Backend)\*\*/.test(line)).join('\n');
}
const titleOf = (text: string, slug: string) => text.match(/^#\s+(.+)$/m)?.[1].trim() ?? slug;

interface WikiDoc { slug: string; title: string; text: string }

const css = `
.wiki-md { color: ${COLORS.text.secondary}; line-height: 1.7; font-size: 14px; max-width: 920px; }
.wiki-md h1 { color: ${COLORS.text.main}; font-weight: 800; font-size: 26px; margin: 0 0 16px; }
.wiki-md h2 { color: ${COLORS.text.main}; font-weight: 700; font-size: 18px; margin: 28px 0 10px; padding-bottom: 6px; border-bottom: 1px solid ${COLORS.border.default}; }
.wiki-md h3 { color: ${COLORS.text.main}; font-weight: 700; font-size: 15px; margin: 20px 0 8px; }
.wiki-md table { border-collapse: collapse; width: 100%; margin: 12px 0; display: block; overflow-x: auto; }
.wiki-md th, .wiki-md td { border: 1px solid ${COLORS.border.default}; padding: 8px 12px; text-align: left; vertical-align: top; }
.wiki-md th { background: ${COLORS.bg.muted}; color: ${COLORS.text.main}; font-weight: 600; }
.wiki-md code { background: ${COLORS.emerald.light}; color: ${COLORS.emerald.dark}; border-radius: 4px; padding: 1px 6px; font-size: 13px; }
.wiki-md pre { background: ${COLORS.bg.muted}; border-radius: 8px; padding: 12px; overflow-x: auto; }
.wiki-md pre code { background: none; color: inherit; padding: 0; }
.wiki-md a { color: ${COLORS.primary.main}; }
.wiki-md blockquote { margin: 12px 0; padding: 4px 14px; border-left: 3px solid ${COLORS.emerald.border}; color: ${COLORS.text.secondary}; }
`;

/** Đoạn ngắn quanh chỗ khớp từ khóa trong nội dung (không tính tiêu đề), để thấy vì sao bài này xuất hiện trong kết quả. */
function snippetOf(doc: WikiDoc, keyword: string) {
	const kw = keyword.trim().toLowerCase();
	if (!kw || doc.title.toLowerCase().includes(kw)) return '';
	const i = doc.text.toLowerCase().indexOf(kw);
	if (i < 0) return '';
	const piece = doc.text.slice(Math.max(0, i - 30), i + kw.length + 50).replace(/\s+/g, ' ');
	return `…${piece}…`;
}

export function WikiPage() {
	const navigate = useNavigate();
	const [params] = useSearchParams();
	const [keyword, setKeyword] = useState('');
	const docs = useQuery({
		queryKey: ['wiki-docs'],
		staleTime: Infinity,
		queryFn: async (): Promise<WikiDoc[]> => {
			const loaded = await Promise.all(Object.entries(SOURCES).map(async ([slug, load]) => { const text = userFacing(await load()); return { slug, title: titleOf(text, slug), text }; }));
			return loaded.sort((a, b) => (a.slug === INDEX_SLUG ? -1 : b.slug === INDEX_SLUG ? 1 : a.title.localeCompare(b.title, 'vi')));
		},
	});
	const slug = params.get('page') ?? INDEX_SLUG;
	const current = docs.data?.find(d => d.slug === slug);
	const filtered = useMemo(() => {
		const kw = keyword.trim().toLowerCase();
		return (docs.data ?? []).filter(d => !kw || d.title.toLowerCase().includes(kw) || d.text.toLowerCase().includes(kw));
	}, [docs.data, keyword]);
	const open = (next: string) => navigate(next === INDEX_SLUG ? '/wiki' : `/wiki?page=${encodeURIComponent(next)}`);
	return <><PageHeader title="Hướng dẫn" description="Mô tả nghiệp vụ, quy tắc và hướng dẫn sử dụng từng trang." /><Card style={{ background: COLORS.bg.card, borderColor: COLORS.border.default, borderRadius: COLORS.radius.md, boxShadow: 'var(--shadow-xs)' }} styles={{ body: { padding: 0 } }}>
		<style>{css}</style>
		<Flex wrap>
			<div style={{ width: 280, flex: '0 0 280px', borderRight: `1px solid ${COLORS.border.default}`, background: COLORS.bg.sidebar, padding: 12 }}>
				<Input.Search allowClear placeholder="Tìm trong hướng dẫn…" onChange={e => setKeyword(e.target.value)} style={{ marginBottom: 8 }} />
				<Menu mode="inline" selectedKeys={[slug]} onClick={e => open(e.key)} style={{ background: 'transparent', borderInlineEnd: 'none' }}
					items={filtered.map(d => ({ key: d.slug, label: <span>{d.slug === INDEX_SLUG ? 'Mục lục' : d.title}{snippetOf(d, keyword) && <small style={{ display: 'block', color: '#6b7280', whiteSpace: 'normal', lineHeight: 1.3 }}>{snippetOf(d, keyword)}</small>}</span> }))} />
			</div>
			<div style={{ flex: 1, minWidth: 320, padding: 24 }}>
				<QueryError error={docs.error} retry={() => docs.refetch()} />
				{docs.isLoading ? <Spin /> : current
					? <div className="wiki-md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
						a: ({ href, children }) => {
							const local = href?.match(/^\.\/([^/#]+)\.md(#.*)?$/);
							if (local && SOURCES[local[1]]) return <a href={`/wiki?page=${local[1]}`} onClick={e => { e.preventDefault(); open(local[1]); }}>{children}</a>;
							return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
						},
					}}>{current.text}</ReactMarkdown></div>
					: <Empty description="Không tìm thấy trang hướng dẫn" />}
			</div>
		</Flex>
	</Card></>;
}
