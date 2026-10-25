import { Card, Empty, Flex, Input, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';

import { useAuth } from '../auth/AuthContext';
import { PERMISSION_GROUP_LABELS } from '../constants/permissions';
import { COLORS } from '../theme/colors';
import { PageHeader } from '../layout/PageHeader';

/** Tên nhóm theo tiền tố mã quyền (`EMPLOYEE_READ` → `EMPLOYEE`). */
const groupOf = (code: string) => code.split('_')[0];

/** Quyền hạn đã được cấp cho tài khoản đang đăng nhập, gom theo nhóm nghiệp vụ. */
export function AccountPermissionsPage() {
	const { user, permissionLabel } = useAuth();
	const [keyword, setKeyword] = useState('');
	const total = user?.permissions.length ?? 0;

	const groups = useMemo(() => {
		const kw = keyword.trim().toLowerCase();
		const map = new Map<string, { code: string; label: string }[]>();
		(user?.permissions ?? [])
			.map(code => ({ code, label: permissionLabel(code) }))
			.filter(p => !kw || p.label.toLowerCase().includes(kw))
			.forEach(p => map.set(groupOf(p.code), [...(map.get(groupOf(p.code)) ?? []), p]));
		return [...map.entries()]
			.map(([key, items]) => ({ key, label: PERMISSION_GROUP_LABELS[key] ?? key, items: items.sort((x, y) => x.label.localeCompare(y.label, 'vi')) }))
			.sort((x, y) => x.label.localeCompare(y.label, 'vi'));
	}, [user?.permissions, permissionLabel, keyword]);

	return <>
		<PageHeader title="Quyền hạn của tôi" description={`Các quyền đã cấp cho tài khoản đang đăng nhập (${total} quyền).`} />
		<Flex vertical gap={16}>
			<Input.Search allowClear placeholder="Tìm quyền theo tên" value={keyword} onChange={e => setKeyword(e.target.value)} style={{ maxWidth: 360 }} />
			{groups.length === 0 ? <Empty description={total === 0 ? 'Tài khoản chưa được cấp quyền nào.' : 'Không có quyền khớp từ khóa.'} /> : groups.map(g => (
				<Card key={g.key} size="small" title={<>{g.label} <Typography.Text type="secondary" style={{ fontWeight: 400 }}>({g.items.length})</Typography.Text></>} style={{ borderColor: COLORS.border.default }}>
					<Flex wrap gap={8}>
						{g.items.map(p => <Tag key={p.code} style={{ background: COLORS.emerald.light, borderColor: COLORS.emerald.border, color: COLORS.emerald.dark, margin: 0 }}>{p.label}</Tag>)}
					</Flex>
				</Card>
			))}
		</Flex>
	</>;
}
