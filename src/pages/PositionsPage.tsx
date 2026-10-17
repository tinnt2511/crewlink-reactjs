import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, DatePicker, Descriptions, Drawer, Flex, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tabs, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { organizationApi } from '../api/organizationApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import type { CreatePositionRequest, JobLevelRequest, JobLevelResponse, PositionResponse } from '../types/api';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { PERMISSIONS } from '../constants/permissions';

type PositionValues = CreatePositionRequest & { headcount: number };

function Staffing({ position }: { position: PositionResponse }) {
	const [date, setDate] = useState(dayjs());
	const query = useQuery({ queryKey: ['staffing', position.id, date.format('YYYY-MM-DD')], queryFn: () => employeeApi.getStaffing(position.id, date.format('YYYY-MM-DD')) });
	return <Space orientation="vertical" size="large" style={{ width: '100%' }}>
		<Typography.Text type="secondary">So sánh số người tại ngày đã chọn với định biên hiện đang cấu hình.</Typography.Text>
		<DatePicker aria-label="Ngày thống kê định biên" allowClear={false} value={date} onChange={(value) => value && setDate(value)} format="DD/MM/YYYY" />
		<QueryError error={query.error} retry={() => query.refetch()} />
		<Card loading={query.isPending}>
			{query.data && <Descriptions column={1} items={[
				{ key: 'capacity', label: 'Định biên hiện tại', children: query.data.headcount },
				{ key: 'occupied', label: 'Đang giữ vị trí', children: query.data.occupied },
				{ key: 'vacant', label: 'Vị trí còn trống', children: query.data.vacant },
				{ key: 'over', label: 'Vượt định biên', children: <Typography.Text type={query.data.overstaffed ? 'warning' : undefined}>{query.data.overstaffed}</Typography.Text> },
			]} />}
		</Card>
	</Space>;
}

export function PositionsPage() {
	const { hasPermission } = useAuth();
	const canWrite = hasPermission(PERMISSIONS.EMPLOYEE_WRITE);
	const { message } = App.useApp();
	const client = useQueryClient();
	const [unit, setUnit] = useState<string>();
	const [positionOpen, setPositionOpen] = useState(false);
	const [levelOpen, setLevelOpen] = useState(false);
	const [editing, setEditing] = useState<PositionResponse | null>(null);
	const [editingLevel, setEditingLevel] = useState<JobLevelResponse | null>(null);
	const [staffing, setStaffing] = useState<PositionResponse | null>(null);
	const drawerSize = useResponsiveDrawerSize('standard');
	const [form] = Form.useForm<PositionValues>();
	const [levelForm] = Form.useForm<JobLevelRequest>();
	const positions = useQuery({ queryKey: ['positions', unit], queryFn: () => employeeApi.listPositions(unit) });
	const levels = useQuery({ queryKey: ['jobLevels'], queryFn: employeeApi.listJobLevels });
	const units = useQuery({ queryKey: ['orgUnits'], queryFn: () => organizationApi.listOrgUnits(), enabled: hasPermission(PERMISSIONS.ORG_UNIT_READ) });
	function invalidate() { client.invalidateQueries({ queryKey: ['positions'] }); client.invalidateQueries({ queryKey: ['jobLevels'] }); client.invalidateQueries({ queryKey: ['staffing'] }); }
	const save = useMutation({
		mutationFn: (values: PositionValues) => editing ? employeeApi.updatePosition(editing.id, { title: values.title, jobLevelId: values.jobLevelId, headcount: values.headcount }) : employeeApi.createPosition(values),
		onSuccess: () => { setPositionOpen(false); invalidate(); message.success('Đã lưu vị trí'); }, onError: (error) => message.error(getApiErrorMessage(error)),
	});
	const saveLevel = useMutation({
		mutationFn: (values: JobLevelRequest) => editingLevel ? employeeApi.updateJobLevel(editingLevel.id, values) : employeeApi.createJobLevel(values),
		onSuccess: () => { setLevelOpen(false); invalidate(); message.success('Đã lưu cấp bậc'); }, onError: (error) => message.error(getApiErrorMessage(error)),
	});
	const remove = useMutation({
		mutationFn: ({ id, kind }: { id: string; kind: 'position' | 'level' }) => kind === 'position' ? employeeApi.deletePosition(id) : employeeApi.deleteJobLevel(id),
		onSuccess: () => { invalidate(); message.success('Đã xóa'); }, onError: (error) => message.error(getApiErrorMessage(error)),
	});
	function editPosition(row: PositionResponse | null) { setEditing(row); form.resetFields(); form.setFieldsValue(row ?? { headcount: 1, orgUnitId: unit }); setPositionOpen(true); }
	function editLevel(row: JobLevelResponse | null) { setEditingLevel(row); levelForm.resetFields(); levelForm.setFieldsValue(row ?? { rank: 0 }); setLevelOpen(true); }
	return <Card style={{ borderRadius: 12, background: COLORS.bg.card, borderColor: COLORS.border.default }}>
		<Typography.Title level={4} style={{ color: COLORS.text.main }}>Vị trí, Cấp bậc & Định biên</Typography.Title>
		<Typography.Paragraph type="secondary">Quản lý vị trí theo đơn vị và theo dõi nhu cầu nhân sự.</Typography.Paragraph>
		<QueryError error={units.error} retry={() => units.refetch()} />
		<QueryError error={levels.error} retry={() => levels.refetch()} />
		<Tabs items={[
			{ key: 'positions', label: 'Vị trí & Định biên', children: <>
				<Flex justify="space-between" wrap gap={12} style={{ marginBottom: 20 }}>
					<Select aria-label="Lọc đơn vị" allowClear placeholder="Tất cả đơn vị" value={unit} onChange={setUnit} style={{ width: 280 }} loading={units.isFetching} options={units.data?.map(u => ({ value: u.id, label: `${u.name} (${u.code})` }))} />
					{canWrite && <Button type="primary" onClick={() => editPosition(null)} disabled={!units.data?.length || !levels.data?.length}>Thêm vị trí</Button>}
				</Flex>
				<QueryError error={positions.error} retry={() => positions.refetch()} />
				<Table<PositionResponse> rowKey="id" dataSource={positions.data ?? []} loading={positions.isPending} scroll={{ x: 750 }} columns={[
					{ title: 'Vị trí', dataIndex: 'title' },
					{ title: 'Đơn vị', render: (_, row) => units.data?.find(u => u.id === row.orgUnitId)?.name ?? '—' },
					{ title: 'Cấp bậc', render: (_, row) => levels.data?.find(l => l.id === row.jobLevelId)?.name ?? '—' },
					{ title: 'Định biên', dataIndex: 'headcount' },
					{ title: 'Thao tác', render: (_, row) => <Space wrap><Button onClick={() => setStaffing(row)}>Định biên</Button>{canWrite && <>
						<Button onClick={() => editPosition(row)}>Sửa</Button><Popconfirm title="Xóa vị trí này?" description="Vị trí có lịch sử phân công sẽ không thể xóa." onConfirm={() => remove.mutate({ id: row.id, kind: 'position' })}><Button danger loading={remove.isPending}>Xóa</Button></Popconfirm>
					</>}</Space> },
				]} />
			</> },
			{ key: 'levels', label: 'Danh mục cấp bậc', children: <>
				{canWrite && <Button type="primary" onClick={() => editLevel(null)} style={{ marginBottom: 20 }}>Thêm cấp bậc</Button>}
				<Table<JobLevelResponse> rowKey="id" dataSource={levels.data ?? []} loading={levels.isPending} scroll={{ x: 500 }} columns={[
					{ title: 'Mã', dataIndex: 'code' }, { title: 'Tên cấp bậc', dataIndex: 'name' }, { title: 'Thứ bậc', dataIndex: 'rank', sorter: (a, b) => a.rank - b.rank },
					{ title: 'Thao tác', render: (_, row) => canWrite && <Space><Button onClick={() => editLevel(row)}>Sửa</Button><Popconfirm title="Xóa cấp bậc này?" description="Cấp bậc đang được sử dụng sẽ không thể xóa." onConfirm={() => remove.mutate({ id: row.id, kind: 'level' })}><Button danger loading={remove.isPending}>Xóa</Button></Popconfirm></Space> },
				]} />
			</> },
		]} />
		<Modal title={editing ? 'Chỉnh sửa vị trí' : 'Thêm vị trí'} open={positionOpen} onCancel={() => !save.isPending && setPositionOpen(false)} onOk={() => form.submit()} confirmLoading={save.isPending} destroyOnHidden>
			<Form form={form} layout="vertical" onFinish={values => save.mutate(values)} disabled={save.isPending}>
				<Form.Item name="orgUnitId" label="Đơn vị" rules={[{ required: true }]}><Select disabled={!!editing} options={units.data?.map(u => ({ label: u.name, value: u.id }))} /></Form.Item>
				<Form.Item name="title" label="Tên vị trí" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item>
				<Form.Item name="jobLevelId" label="Cấp bậc" rules={[{ required: true }]}><Select options={levels.data?.map(l => ({ label: l.name, value: l.id }))} /></Form.Item>
				<Form.Item name="headcount" label="Số lượng định biên" rules={[{ required: true }, { type: 'integer', min: 1 }]}><InputNumber min={1} precision={0} /></Form.Item>
			</Form>
		</Modal>
		<Modal title={editingLevel ? 'Chỉnh sửa cấp bậc' : 'Thêm cấp bậc'} open={levelOpen} onCancel={() => !saveLevel.isPending && setLevelOpen(false)} onOk={() => levelForm.submit()} confirmLoading={saveLevel.isPending} destroyOnHidden>
			<Form form={levelForm} layout="vertical" onFinish={values => saveLevel.mutate(values)} disabled={saveLevel.isPending}>
				<Form.Item name="code" label="Mã cấp bậc" rules={[{ required: true, whitespace: true }]}><Input disabled={!!editingLevel} maxLength={50} /></Form.Item>
				<Form.Item name="name" label="Tên cấp bậc" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item>
				<Form.Item name="rank" label="Thứ bậc" rules={[{ required: true }, { type: 'integer', min: 0 }]}><InputNumber min={0} precision={0} /></Form.Item>
			</Form>
		</Modal>
		<Drawer title={staffing?.title} open={!!staffing} onClose={() => setStaffing(null)} destroyOnHidden size={drawerSize}>{staffing && <Staffing key={staffing.id} position={staffing} />}</Drawer>
	</Card>;
}
