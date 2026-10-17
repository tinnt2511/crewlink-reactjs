import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Checkbox, Col, DatePicker, Descriptions, Flex, Form, Input, Modal, Popconfirm, Row, Select, Space, Table, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import type { DependentRelationship, DependentRequest, DependentResponse } from '../types/api';
import { PERMISSIONS } from '../constants/permissions';

const relationships: { value: DependentRelationship; label: string }[] = [
	{ value: 'CHILD', label: 'Con' }, { value: 'SPOUSE', label: 'Vợ / chồng' },
	{ value: 'PARENT', label: 'Cha / mẹ' }, { value: 'OTHER', label: 'Khác' },
];

interface DependentValues {
	fullName: string;
	relationship: DependentRelationship;
	birthDate: dayjs.Dayjs;
	identityNumber?: string;
	taxCode?: string;
	clearIdentity?: boolean;
	clearTaxCode?: boolean;
	deductionFrom: dayjs.Dayjs;
	deductionTo?: dayjs.Dayjs;
}

function DependentEditor({ employeeId, editing, onClose }: {
	employeeId: string; editing: DependentResponse | null; onClose: () => void;
}) {
	const [form] = Form.useForm<DependentValues>();
	const client = useQueryClient();
	const { message } = App.useApp();
	const save = useMutation({
		gcTime: 0,
		mutationFn: (values: DependentValues) => {
			const body: DependentRequest = {
				fullName: values.fullName.trim(), relationship: values.relationship,
				birthDate: values.birthDate.format('YYYY-MM-DD'),
				identityNumber: values.clearIdentity ? '' : values.identityNumber || null,
				taxCode: values.clearTaxCode ? '' : values.taxCode || null,
				deductionFrom: values.deductionFrom.format('YYYY-MM-DD'),
				deductionTo: values.deductionTo?.format('YYYY-MM-DD') ?? null,
			};
			return editing ? employeeApi.updateDependent(employeeId, editing.id, body) : employeeApi.createDependent(employeeId, body);
		},
		onSuccess: () => {
			client.invalidateQueries({ queryKey: ['dependents', employeeId] });
			client.removeQueries({ queryKey: ['dependent-detail', employeeId] });
			message.success('Đã lưu người phụ thuộc'); onClose();
		},
		onError: error => message.error(getApiErrorMessage(error)),
	});
	const clearIdentity = Form.useWatch('clearIdentity', form);
	const clearTaxCode = Form.useWatch('clearTaxCode', form);
	return <Modal open centered width={720} title={editing ? 'Sửa người phụ thuộc' : 'Thêm người phụ thuộc'}
		onCancel={() => !save.isPending && onClose()} onOk={() => form.submit()}
		confirmLoading={save.isPending} cancelButtonProps={{ disabled: save.isPending }}>
		<Form form={form} layout="vertical" disabled={save.isPending} onFinish={values => save.mutate(values)}
			initialValues={editing ? {
				...editing, identityNumber: undefined, taxCode: undefined,
				birthDate: dayjs(editing.birthDate), deductionFrom: dayjs(editing.deductionFrom),
				deductionTo: editing.deductionTo ? dayjs(editing.deductionTo) : undefined,
			} : { deductionFrom: dayjs().startOf('month') }}>
			<Row gutter={16}>
				<Col xs={24} sm={12}><Form.Item name="fullName" label="Họ tên" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="relationship" label="Quan hệ" rules={[{ required: true }]}><Select options={relationships} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="birthDate" label="Ngày sinh" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" disabledDate={date => date.isAfter(dayjs(), 'day')} style={{ width: '100%' }} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="identityNumber" label="Số giấy tờ định danh" extra={editing ? 'Để trống để giữ số đã lưu.' : undefined}><Input.Password autoComplete="new-password" maxLength={30} disabled={clearIdentity} /></Form.Item></Col>
				{editing && <Col span={24}><Form.Item name="clearIdentity" valuePropName="checked"><Checkbox>Xóa số giấy tờ đã lưu</Checkbox></Form.Item></Col>}
				<Col xs={24} sm={12}><Form.Item name="taxCode" label="Mã số thuế người phụ thuộc" extra={editing ? 'Để trống để giữ mã đã lưu.' : undefined}><Input.Password autoComplete="new-password" maxLength={20} disabled={clearTaxCode} /></Form.Item></Col>
				{editing && <Col span={24}><Form.Item name="clearTaxCode" valuePropName="checked"><Checkbox>Xóa mã số thuế đã lưu</Checkbox></Form.Item></Col>}
				<Col xs={24} sm={12}><Form.Item name="deductionFrom" label="Đăng ký giảm trừ từ ngày" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="deductionTo" label="Đến ngày (không tính ngày này)"
					dependencies={['deductionFrom']} rules={[({ getFieldValue }) => ({ validator(_, value) {
						const from = getFieldValue('deductionFrom') as dayjs.Dayjs | undefined;
						return !value || !from || value.isAfter(from, 'day') ? Promise.resolve() : Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu'));
					} })]}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></Col>
			</Row>
		</Form>
	</Modal>;
}

function DependentDetail({ employeeId, id, onClose }: { employeeId: string; id: string; onClose: () => void }) {
	const query = useQuery({ queryKey: ['dependent-detail', employeeId, id], queryFn: () => employeeApi.getDependent(employeeId, id), gcTime: 0, retry: false });
	return <Modal open title="Thông tin người phụ thuộc" footer={null} onCancel={onClose}>
		<QueryError error={query.error} retry={() => query.refetch()} />
		{query.data && <Descriptions column={1} items={[
			{ key: 'name', label: 'Họ tên', children: query.data.fullName },
			{ key: 'relation', label: 'Quan hệ', children: relationships.find(r => r.value === query.data?.relationship)?.label },
			{ key: 'birth', label: 'Ngày sinh', children: dayjs(query.data.birthDate).format('DD/MM/YYYY') },
			{ key: 'id', label: 'Số giấy tờ', children: query.data.identityNumber ? <Input.Password aria-label="Số giấy tờ" value={query.data.identityNumber} readOnly autoComplete="off" /> : '—' },
			{ key: 'tax', label: 'Mã số thuế', children: query.data.taxCode ? <Input.Password aria-label="Mã số thuế" value={query.data.taxCode} readOnly autoComplete="off" /> : '—' },
			{ key: 'from', label: 'Từ ngày', children: dayjs(query.data.deductionFrom).format('DD/MM/YYYY') },
			{ key: 'to', label: 'Đến ngày', children: query.data.deductionTo ? dayjs(query.data.deductionTo).format('DD/MM/YYYY') : 'Chưa kết thúc' },
		]} />}
	</Modal>;
}

export function DependentsPanel({ employeeId }: { employeeId: string }) {
	const { hasPermission } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const [editing, setEditing] = useState<DependentResponse | null>();
	const [detailId, setDetailId] = useState<string>();
	const [atDate, setAtDate] = useState<dayjs.Dayjs | null>(null);
	const query = useQuery({ queryKey: ['dependents', employeeId, atDate?.format('YYYY-MM-DD')],
		queryFn: () => employeeApi.listDependents(employeeId, atDate?.format('YYYY-MM-DD')), gcTime: 0, retry: false });
	const remove = useMutation({ mutationFn: (id: string) => employeeApi.archiveDependent(employeeId, id),
		onSuccess: () => { client.invalidateQueries({ queryKey: ['dependents', employeeId] }); message.success('Đã hủy đăng ký người phụ thuộc'); },
		onError: error => message.error(getApiErrorMessage(error)),
	});
	return <section style={{ marginTop: 24 }}>
		<Flex align="center" justify="space-between" wrap gap={12} style={{ marginBottom: 12 }}>
			<Typography.Title level={5} style={{ margin: 0, color: COLORS.text.main }}>Người phụ thuộc</Typography.Title>
			{hasPermission(PERMISSIONS.EMPLOYEE_WRITE) && <Button type="primary" onClick={() => setEditing(null)}>Thêm</Button>}
		</Flex>
		<DatePicker aria-label="Lọc theo ngày đăng ký giảm trừ" value={atDate} onChange={setAtDate}
			placeholder="Tất cả thời gian" format="DD/MM/YYYY" style={{ marginBottom: 12, width: '100%' }} />
		<QueryError error={query.error} retry={() => query.refetch()} />
		<Table<DependentResponse> rowKey="id" size="small" dataSource={query.data ?? []} loading={query.isPending}
			scroll={{ x: 'max-content' }} pagination={false} columns={[
				{ title: 'Họ tên', dataIndex: 'fullName' },
				{ title: 'Quan hệ', render: (_, row) => relationships.find(r => r.value === row.relationship)?.label },
				{ title: 'Từ ngày', render: (_, row) => dayjs(row.deductionFrom).format('DD/MM/YYYY') },
				{ title: 'Đến ngày', render: (_, row) => row.deductionTo ? dayjs(row.deductionTo).format('DD/MM/YYYY') : 'Chưa kết thúc' },
				{ title: 'Thao tác', render: (_, row) => <Space wrap>
					<Button size="small" onClick={() => setDetailId(row.id)}>Chi tiết</Button>
					{hasPermission(PERMISSIONS.EMPLOYEE_WRITE) && <><Button size="small" onClick={() => setEditing(row)}>Sửa</Button>
						<Popconfirm title="Hủy đăng ký người phụ thuộc?" description="Hồ sơ vẫn được giữ để đối soát."
							onConfirm={() => remove.mutate(row.id)}><Button size="small" danger disabled={remove.isPending}>Hủy</Button></Popconfirm></>}
				</Space> },
			]} />
		{editing !== undefined && <DependentEditor employeeId={employeeId} editing={editing} onClose={() => setEditing(undefined)} />}
		{detailId && <DependentDetail employeeId={employeeId} id={detailId} onClose={() => setDetailId(undefined)} />}
	</section>;
}
