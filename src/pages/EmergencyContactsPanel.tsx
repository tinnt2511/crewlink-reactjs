import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Checkbox, Col, Flex, Form, Input, Modal, Popconfirm, Row, Space, Table, Tag, Tooltip, Typography } from 'antd';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import type { EmergencyContactRequest, EmergencyContactResponse } from '../types/api';
import { PERMISSIONS } from '../constants/permissions';

function ContactEditor({ employeeId, editing, onClose }: {
	employeeId: string; editing: EmergencyContactResponse | null; onClose: () => void;
}) {
	const [form] = Form.useForm<EmergencyContactRequest>();
	const client = useQueryClient();
	const { message } = App.useApp();
	const save = useMutation({
		mutationFn: (values: EmergencyContactRequest) => {
			const body: EmergencyContactRequest = {
				fullName: values.fullName.trim(), relationship: values.relationship.trim(), phone: values.phone.trim(),
				alternatePhone: values.alternatePhone?.trim() || null, notes: values.notes?.trim() || null,
				primary: values.primary ?? false,
			};
			return editing ? employeeApi.updateEmergencyContact(employeeId, editing.id, body)
				: employeeApi.createEmergencyContact(employeeId, body);
		},
		onSuccess: () => {
			client.invalidateQueries({ queryKey: ['emergency-contacts', employeeId] });
			message.success('Đã lưu liên hệ khẩn cấp'); onClose();
		},
		onError: error => message.error(getApiErrorMessage(error)),
	});
	return <Modal open centered width={720} title={editing ? 'Sửa liên hệ khẩn cấp' : 'Thêm liên hệ khẩn cấp'}
		onCancel={() => !save.isPending && onClose()} onOk={() => form.submit()}
		confirmLoading={save.isPending} cancelButtonProps={{ disabled: save.isPending }}>
		<Form form={form} layout="vertical" disabled={save.isPending} initialValues={editing ?? {}}
			onFinish={values => save.mutate(values)}>
			<Row gutter={16}>
				<Col xs={24} sm={12}><Form.Item name="fullName" label="Họ tên người liên hệ" rules={[{ required: true, whitespace: true }]}>
					<Input maxLength={255} />
				</Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="relationship" label="Quan hệ" rules={[{ required: true, whitespace: true }]}>
					<Input maxLength={100} placeholder="Ví dụ: vợ/chồng, cha/mẹ, anh/chị" />
				</Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="phone" label="Số điện thoại" rules={[{ required: true }, { pattern: /^[+0-9 ()-]{6,30}$/, message: 'Nhập số điện thoại hợp lệ' }]}>
					<Input maxLength={30} inputMode="tel" />
				</Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="alternatePhone" label="Số điện thoại khác" rules={[{ pattern: /^[+0-9 ()-]{6,30}$/, message: 'Nhập số điện thoại hợp lệ' }]}>
					<Input maxLength={30} inputMode="tel" />
				</Form.Item></Col>
				<Col span={24}><Form.Item name="notes" label="Ghi chú"><Input.TextArea maxLength={500} rows={2} /></Form.Item></Col>
				{!editing && <Col span={24}><Form.Item name="primary" valuePropName="checked">
					<Checkbox>Đặt làm liên hệ chính</Checkbox>
				</Form.Item></Col>}
			</Row>
		</Form>
	</Modal>;
}

export function EmergencyContactsPanel({ employeeId }: { employeeId: string }) {
	const { hasPermission } = useAuth();
	const canWrite = hasPermission(PERMISSIONS.EMPLOYEE_EMERGENCY_CONTACT_WRITE);
	const client = useQueryClient();
	const { message } = App.useApp();
	const [editing, setEditing] = useState<EmergencyContactResponse | null>();
	const query = useQuery({ queryKey: ['emergency-contacts', employeeId],
		queryFn: () => employeeApi.listEmergencyContacts(employeeId), gcTime: 0, retry: false });
	const refresh = () => client.invalidateQueries({ queryKey: ['emergency-contacts', employeeId] });
	const makePrimary = useMutation({ mutationFn: (id: string) => employeeApi.makePrimaryEmergencyContact(employeeId, id),
		onSuccess: () => { refresh(); message.success('Đã đổi liên hệ khẩn cấp chính'); },
		onError: error => message.error(getApiErrorMessage(error)),
	});
	const archive = useMutation({ mutationFn: (id: string) => employeeApi.archiveEmergencyContact(employeeId, id),
		onSuccess: () => { refresh(); message.success('Đã hủy liên hệ khẩn cấp'); },
		onError: error => message.error(getApiErrorMessage(error)),
	});
	const contacts = query.data ?? [];
	return <section style={{ marginTop: 24 }}>
		<Flex align="center" justify="space-between" wrap gap={12} style={{ marginBottom: 12 }}>
			<Typography.Title level={5} style={{ margin: 0, color: COLORS.text.main }}>Liên hệ khẩn cấp</Typography.Title>
			{canWrite && <Button type="primary" onClick={() => setEditing(null)}>Thêm</Button>}
		</Flex>
		<QueryError error={query.error} retry={() => query.refetch()} />
		<Table<EmergencyContactResponse> rowKey="id" size="small" dataSource={contacts} loading={query.isPending}
			scroll={{ x: 'max-content' }} pagination={false} columns={[
				{ title: 'Người liên hệ', dataIndex: 'fullName' },
				{ title: 'Quan hệ', dataIndex: 'relationship' },
				{ title: 'Điện thoại', dataIndex: 'phone' },
				{ title: 'Ưu tiên', render: (_, row) => row.primary ? <Tag color="success">Chính</Tag> : '—' },
				{ title: 'Thao tác', render: (_, row) => canWrite && <Space wrap>
					<Button size="small" onClick={() => setEditing(row)}>Sửa</Button>
					{!row.primary && <Popconfirm title="Đặt làm liên hệ chính?" onConfirm={() => makePrimary.mutate(row.id)}>
						<Button size="small" disabled={makePrimary.isPending}>Đặt làm chính</Button>
					</Popconfirm>}
					<Tooltip title={row.primary && contacts.length > 1 ? 'Chọn liên hệ khác làm chính trước khi hủy' : undefined}>
						<span><Popconfirm title="Hủy liên hệ khẩn cấp?" onConfirm={() => archive.mutate(row.id)}>
							<Button size="small" danger disabled={archive.isPending || (row.primary && contacts.length > 1)}>Hủy</Button>
						</Popconfirm></span>
					</Tooltip>
				</Space> },
			]} />
		{editing !== undefined && <ContactEditor employeeId={employeeId} editing={editing} onClose={() => setEditing(undefined)} />}
	</section>;
}
