import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Empty, Flex, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { groupApi, type GroupType } from '../api/groupApi';
import { knownText, socialApi } from '../api/socialApi';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';

const TYPE: Record<GroupType, string> = { DEPARTMENT: 'Phòng ban', PROJECT: 'Dự án', INTEREST: 'Sở thích' };

/** GRP-08: nhóm công khai có người quen của mình, thiếu thì bù nhóm đông thành viên. */
export function GroupSuggestions({ tenantId, canJoin, onOpen }: { tenantId: string; canJoin: boolean; onOpen: (groupId: string) => void }) {
	const { message } = App.useApp();
	const client = useQueryClient();
	const [joining, setJoining] = useState<string>();
	const suggestions = useQuery({
		queryKey: ['group-suggestions', tenantId], queryFn: () => socialApi.groupSuggestions(tenantId, 5), retry: false,
	});

	async function join(groupId: string) {
		setJoining(groupId);
		try {
			const result = await groupApi.join(tenantId, groupId);
			message.success(result.joined ? 'Bạn đã vào nhóm' : 'Đã gửi yêu cầu, chờ chủ nhóm duyệt');
			await Promise.all([client.invalidateQueries({ queryKey: ['group-suggestions'] }), client.invalidateQueries({ queryKey: ['groups'] }),
				client.invalidateQueries({ queryKey: ['group-membership'] }), client.invalidateQueries({ queryKey: ['group-tree'] })]);
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setJoining(undefined); }
	}

	return <OperationCard title="Gợi ý nhóm cho bạn">
		<QueryError error={suggestions.error} retry={() => suggestions.refetch()} />
		{suggestions.isLoading && <div className="loading-line">Đang tìm nhóm phù hợp…</div>}
		{!suggestions.isLoading && !suggestions.error && !suggestions.data?.length
			&& <Empty description="Bạn đã ở trong mọi nhóm công khai, hoặc công ty chưa có nhóm nào" />}
		<Space orientation="vertical" size={12} style={{ width: '100%' }}>
			{(suggestions.data ?? []).map(s => {
				const popular = s.reasons.includes('POPULAR');
				return <div key={s.groupId} style={{ border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.md, padding: 12 }}>
					<Flex justify="space-between" align="flex-start" gap={8} wrap>
						<div style={{ minWidth: 0, flex: 1 }}>
							<Typography.Link strong onClick={() => onOpen(s.groupId)}>{s.name}</Typography.Link>
							<div style={{ margin: '4px 0' }}>
								<Tag>{TYPE[s.type]}</Tag>
								<Typography.Text type="secondary" style={{ fontSize: 13 }}>{s.memberCount} thành viên</Typography.Text>
							</div>
							<Typography.Text type="secondary" style={{ fontSize: 13 }}>
								{popular ? 'Nhóm công khai đông thành viên' : knownText(s.knownNames, s.knownCount, s.reasons, 'đang ở nhóm này')}
							</Typography.Text>
						</div>
						<Space size={4}>
							<Button size="small" onClick={() => onOpen(s.groupId)}>Xem</Button>
							{canJoin && <Button size="small" type="primary" loading={joining === s.groupId} disabled={!!joining && joining !== s.groupId}
								onClick={() => join(s.groupId)}>Tham gia</Button>}
						</Space>
					</Flex>
				</div>;
			})}
		</Space>
	</OperationCard>;
}
