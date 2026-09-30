import {
	EditOutlined,
	IdcardOutlined,
	MailOutlined,
	PhoneOutlined,
	PlusOutlined,
	SearchOutlined,
	SwapOutlined,
} from '@ant-design/icons';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	Avatar,
	Badge,
	Button,
	Card,
	Col,
	DatePicker,
	Flex,
	Form,
	Input,
	Modal,
	Row,
	Select,
	Space,
	Table,
	Tag,
	Tooltip,
	Typography,
	message,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { employeeApi } from '../api/employeeApi';
import { organizationApi } from '../api/organizationApi';
import { COLORS } from '../theme/colors';
import type {
	CreateEmployeeRequest,
	EmployeeResponse,
	UpdateEmployeeRequest,
} from '../types/api';

export function EmployeesPage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [selectedTenantId, setSelectedTenantId] = useState<string | undefined>(undefined);
	const [keyword, setKeyword] = useState('');
	const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);

	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null);

	const [createForm] = Form.useForm();
	const [editForm] = Form.useForm();

	// Fetch Tenants
	const { data: tenants = [] } = useQuery({
		queryKey: ['tenants'],
		queryFn: organizationApi.listTenants,
	});

	const activeTenantId = selectedTenantId || tenants[0]?.id;

	// Fetch Employees with filters
	const { data: employees = [], isLoading } = useQuery({
		queryKey: ['employees', activeTenantId, keyword, statusFilter],
		queryFn: () =>
			employeeApi.listEmployees({
				tenantId: activeTenantId,
				keyword: keyword || undefined,
				status: statusFilter,
			}),
		enabled: !!activeTenantId,
	});

	// Create Mutation
	const createMutation = useMutation({
		mutationFn: (values: CreateEmployeeRequest) => employeeApi.createEmployee(values),
		onSuccess: (data) => {
			message.success(`Đã thêm nhân viên ${data.fullName} (${data.code}) thành công!`);
			setIsCreateModalOpen(false);
			createForm.resetFields();
			queryClient.invalidateQueries({ queryKey: ['employees'] });
		},
		onError: (err: any) => {
			message.error(err?.response?.data?.detail || 'Lỗi khi tạo nhân viên');
		},
	});

	// Update Mutation
	const updateMutation = useMutation({
		mutationFn: ({ id, body }: { id: string; body: UpdateEmployeeRequest }) =>
			employeeApi.updateEmployee(id, body),
		onSuccess: (data) => {
			message.success(`Đã cập nhật hồ sơ ${data.fullName} thành công!`);
			setEditingEmployee(null);
			editForm.resetFields();
			queryClient.invalidateQueries({ queryKey: ['employees'] });
		},
		onError: (err: any) => {
			message.error(err?.response?.data?.detail || 'Lỗi khi cập nhật nhân viên');
		},
	});

	function handleCreateSubmit(values: any) {
		createMutation.mutate({
			tenantId: activeTenantId!,
			code: values.code,
			fullName: values.fullName,
			birthDate: values.birthDate ? values.birthDate.format('YYYY-MM-DD') : null,
			phone: values.phone || null,
			email: values.email || null,
			avatarUrl: values.avatarUrl || null,
			hiredAt: values.hiredAt.format('YYYY-MM-DD'),
		});
	}

	function handleEditSubmit(values: any) {
		if (!editingEmployee) return;
		updateMutation.mutate({
			id: editingEmployee.id,
			body: {
				fullName: values.fullName,
				birthDate: values.birthDate ? values.birthDate.format('YYYY-MM-DD') : null,
				phone: values.phone || null,
				email: values.email || null,
				avatarUrl: values.avatarUrl || null,
				status: values.status,
			},
		});
	}

	function openEdit(emp: EmployeeResponse) {
		setEditingEmployee(emp);
		editForm.setFieldsValue({
			fullName: emp.fullName,
			birthDate: emp.birthDate ? dayjs(emp.birthDate) : null,
			phone: emp.phone,
			email: emp.email,
			avatarUrl: emp.avatarUrl,
			status: emp.status,
		});
	}

	const columns = [
		{
			title: 'Mã NV',
			dataIndex: 'code',
			key: 'code',
			width: 120,
			render: (text: string) => (
				<Tag color="blue" style={{ borderRadius: 4, fontWeight: 600 }}>
					{text}
				</Tag>
			),
		},
		{
			title: 'Họ và Tên Nhân viên',
			key: 'fullName',
			render: (_: any, record: EmployeeResponse) => (
				<Flex align="center" gap={12}>
					<Avatar
						src={record.avatarUrl}
						size={38}
						style={{
							backgroundColor: COLORS.primary.main,
							color: COLORS.text.inverse,
							fontWeight: 600,
							boxShadow: '0 2px 6px rgba(5, 150, 105, 0.25)',
						}}
					>
						{record.fullName.charAt(0)}
					</Avatar>
					<div>
						<div style={{ fontWeight: 600, color: COLORS.text.main, fontSize: 14 }}>
							{record.fullName}
						</div>
						{record.birthDate && (
							<div style={{ fontSize: 12, color: COLORS.text.muted }}>
								Sinh: {dayjs(record.birthDate).format('DD/MM/YYYY')}
							</div>
						)}
					</div>
				</Flex>
			),
		},
		{
			title: 'Thông tin Liên hệ',
			key: 'contact',
			render: (_: any, record: EmployeeResponse) => (
				<Space direction="vertical" size={2}>
					{record.phone ? (
						<Typography.Text style={{ fontSize: 13, color: '#374151' }}>
							<PhoneOutlined style={{ marginRight: 6, color: COLORS.primary.main }} />
							{record.phone}
						</Typography.Text>
					) : (
						<span style={{ color: '#d1d5db', fontSize: 12 }}>—</span>
					)}
					{record.email && (
						<Typography.Text type="secondary" style={{ fontSize: 12 }}>
							<MailOutlined style={{ marginRight: 6, color: '#6b7280' }} />
							{record.email}
						</Typography.Text>
					)}
				</Space>
			),
		},
		{
			title: 'Ngày Tuyển dụng',
			dataIndex: 'hiredAt',
			key: 'hiredAt',
			width: 150,
			render: (val: string) => (
				<span style={{ fontSize: 13, color: '#4b5563', fontWeight: 500 }}>
					{val ? dayjs(val).format('DD/MM/YYYY') : '—'}
				</span>
			),
		},
		{
			title: 'Trạng thái',
			dataIndex: 'status',
			key: 'status',
			width: 140,
			render: (val: string) => (
				<Badge
					status={val === 'ACTIVE' ? 'success' : 'default'}
					text={
						<span style={{ fontWeight: 600, color: val === 'ACTIVE' ? '#059669' : '#6b7280' }}>
							{val === 'ACTIVE' ? 'Đang làm việc' : 'Đã thôi việc'}
						</span>
					}
				/>
			),
		},
		{
			title: 'Thao tác',
			key: 'actions',
			width: 160,
			align: 'right' as const,
			render: (_: any, record: EmployeeResponse) => (
				<Space size={8}>
					<Tooltip title="Chỉnh sửa hồ sơ">
						<Button
							size="small"
							icon={<EditOutlined />}
							onClick={() => openEdit(record)}
						/>
					</Tooltip>
					<Tooltip title="Tạo lệnh điều động">
						<Button
							size="small"
							type="primary"
							ghost
							icon={<SwapOutlined />}
							onClick={() => navigate(`/employees/reassign?employeeId=${record.id}`)}
						>
							Điều động
						</Button>
					</Tooltip>
				</Space>
			),
		},
	];

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
			{/* Page Header Card */}
			<Card style={{ borderRadius: 12 }}>
				<Flex justify="space-between" align="center" wrap gap={16}>
					<div>
						<Typography.Title level={4} style={{ margin: 0, fontWeight: 700 }}>
							<IdcardOutlined style={{ marginRight: 8, color: COLORS.primary.main }} />
							Quản lý Hồ sơ & Danh sách Nhân sự
						</Typography.Title>
						<Typography.Text type="secondary">
							Hồ sơ nhân viên, mã định danh, ngày vào làm và lịch sử điều động công tác.
						</Typography.Text>
					</div>
					<Space wrap>
						{tenants.length > 1 && (
							<Select
								style={{ width: 220 }}
								value={activeTenantId}
								onChange={setSelectedTenantId}
								options={tenants.map((t) => ({ label: t.name, value: t.id }))}
							/>
						)}
						<Button
							type="primary"
							icon={<PlusOutlined />}
							onClick={() => {
								createForm.resetFields();
								createForm.setFieldsValue({ hiredAt: dayjs() });
								setIsCreateModalOpen(true);
							}}
							style={{ fontWeight: 600 }}
						>
							Thêm Nhân viên Mới
						</Button>
					</Space>
				</Flex>
			</Card>

			{/* Filter & Table Card */}
			<Card style={{ borderRadius: 14 }}>
				<Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
					<Col xs={24} sm={12} md={8}>
						<Input
							placeholder="Tìm kiếm theo tên, mã NV, số điện thoại..."
							prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
							value={keyword}
							onChange={(e) => setKeyword(e.target.value)}
							allowClear
						/>
					</Col>
					<Col xs={24} sm={12} md={6}>
						<Select
							style={{ width: '100%' }}
							placeholder="Lọc theo trạng thái"
							allowClear
							value={statusFilter}
							onChange={setStatusFilter}
							options={[
								{ label: '🟢 Đang làm việc (ACTIVE)', value: 'ACTIVE' },
								{ label: '⚪ Đã thôi việc (INACTIVE)', value: 'INACTIVE' },
							]}
						/>
					</Col>
				</Row>

				<Table
					rowKey="id"
					dataSource={employees}
					columns={columns}
					loading={isLoading}
					pagination={{
						pageSize: 10,
						showTotal: (total) => `Tổng cộng ${total} nhân sự`,
					}}
				/>
			</Card>

			{/* Modal Thêm Nhân viên Mới */}
			<Modal
				title={<span style={{ fontWeight: 700, fontSize: 16 }}>Thêm Nhân viên Mới</span>}
				open={isCreateModalOpen}
				onCancel={() => setIsCreateModalOpen(false)}
				onOk={() => createForm.submit()}
				confirmLoading={createMutation.isPending}
				destroyOnClose
				width={560}
			>
				<Form form={createForm} layout="vertical" onFinish={handleCreateSubmit} style={{ marginTop: 16 }}>
					<Row gutter={16}>
						<Col span={12}>
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Mã nhân viên (Code)</span>}
								name="code"
								rules={[{ required: true, message: 'Vui lòng nhập mã NV' }]}
							>
								<Input placeholder="VD: NV00102" />
							</Form.Item>
						</Col>
						<Col span={12}>
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Họ và Tên</span>}
								name="fullName"
								rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
							>
								<Input placeholder="VD: Nguyễn Văn An" />
							</Form.Item>
						</Col>
					</Row>
					<Row gutter={16}>
						<Col span={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Số điện thoại</span>} name="phone">
								<Input placeholder="VD: 0912345678" />
							</Form.Item>
						</Col>
						<Col span={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Email liên hệ</span>} name="email">
								<Input type="email" placeholder="VD: an.nguyen@crewlink.vn" />
							</Form.Item>
						</Col>
					</Row>
					<Row gutter={16}>
						<Col span={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Ngày sinh</span>} name="birthDate">
								<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Chọn ngày sinh" />
							</Form.Item>
						</Col>
						<Col span={12}>
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Ngày vào làm (Hired date)</span>}
								name="hiredAt"
								rules={[{ required: true, message: 'Vui lòng chọn ngày vào làm' }]}
							>
								<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
							</Form.Item>
						</Col>
					</Row>
				</Form>
			</Modal>

			{/* Modal Chỉnh Sửa Nhân viên */}
			<Modal
				title={<span style={{ fontWeight: 700, fontSize: 16 }}>Chỉnh sửa: {editingEmployee?.fullName}</span>}
				open={!!editingEmployee}
				onCancel={() => setEditingEmployee(null)}
				onOk={() => editForm.submit()}
				confirmLoading={updateMutation.isPending}
				destroyOnClose
				width={560}
			>
				<Form form={editForm} layout="vertical" onFinish={handleEditSubmit} style={{ marginTop: 16 }}>
					<Form.Item
						label={<span style={{ fontWeight: 600 }}>Họ và Tên</span>}
						name="fullName"
						rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
					>
						<Input />
					</Form.Item>
					<Row gutter={16}>
						<Col span={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Số điện thoại</span>} name="phone">
								<Input />
							</Form.Item>
						</Col>
						<Col span={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Email liên hệ</span>} name="email">
								<Input type="email" />
							</Form.Item>
						</Col>
					</Row>
					<Row gutter={16}>
						<Col span={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Ngày sinh</span>} name="birthDate">
								<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
							</Form.Item>
						</Col>
						<Col span={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Trạng thái</span>} name="status">
								<Select
									options={[
										{ label: '🟢 Đang làm việc (ACTIVE)', value: 'ACTIVE' },
										{ label: '⚪ Đã thôi việc (INACTIVE)', value: 'INACTIVE' },
									]}
								/>
							</Form.Item>
						</Col>
					</Row>
				</Form>
			</Modal>
		</div>
	);
}
