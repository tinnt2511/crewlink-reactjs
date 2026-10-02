import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Checkbox, Flex, Spin, Typography } from 'antd';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { getApiErrorMessage } from '../api/errors';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import type { SocialVisibility } from '../types/api';

export function SocialVisibilityPanel({ employeeId }: { employeeId: string }) {
	const client = useQueryClient();
	const { message } = App.useApp();
	const query = useQuery({ queryKey: ['social-visibility', employeeId],
		queryFn: () => employeeApi.getSocialVisibility(employeeId), retry: false });
	const [draft, setDraft] = useState<SocialVisibility>();
	const form = draft ?? query.data;
	const save = useMutation({ mutationFn: (body: SocialVisibility) => employeeApi.updateSocialVisibility(employeeId, body),
		onSuccess: value => {
			client.setQueryData(['social-visibility', employeeId], value);
			setDraft(undefined);
			client.invalidateQueries({ queryKey: ['social-profile', employeeId] });
			message.success('Đã cập nhật trường hiển thị cho Social');
		},
		onError: error => message.error(getApiErrorMessage(error)),
	});
	return <section style={{ marginTop: 24 }}>
		<Typography.Title level={5} style={{ color: COLORS.text.main }}>Hiển thị trên Social</Typography.Title>
		<Typography.Paragraph type="secondary">Họ tên và ảnh đại diện được hiển thị. Các trường dưới đây mặc định chỉ có trong hồ sơ nhân sự.</Typography.Paragraph>
		<QueryError error={query.error} retry={() => query.refetch()} />
		{query.isPending && <Spin />}
		{form && <Flex vertical gap={8}>
			<Checkbox checked={form.phone} onChange={event => setDraft({ ...form, phone: event.target.checked })}>Số điện thoại</Checkbox>
			<Checkbox checked={form.email} onChange={event => setDraft({ ...form, email: event.target.checked })}>Email</Checkbox>
			<Checkbox checked={form.birthDate} onChange={event => setDraft({ ...form, birthDate: event.target.checked })}>Ngày sinh</Checkbox>
			<Button type="primary" style={{ alignSelf: 'flex-start' }} loading={save.isPending}
				disabled={JSON.stringify(form) === JSON.stringify(query.data)} onClick={() => save.mutate(form)}>Lưu hiển thị</Button>
		</Flex>}
	</section>;
}
