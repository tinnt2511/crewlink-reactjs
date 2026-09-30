import {
	ApartmentOutlined,
	CalendarOutlined,
	HistoryOutlined,
	PlusOutlined,
	SwapOutlined,
	UserOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	Alert,
	Button,
	Card,
	Col,
	DatePicker,
	Descriptions,
	Drawer,
	Flex,
	Form,
	Input,
	Modal,
	Row,
	Select,
	Space,
	Spin,
	Table,
	Tag,
	Tree,
	Typography,
	message,
} from 'antd';

import type { DataNode } from 'antd/es/tree';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';

import { employeeApi } from '../api/employeeApi';
import { organizationApi } from '../api/organizationApi';
import { useAuth } from '../auth/AuthContext';
import { COLORS } from '../theme/colors';
import type {
	CreateOrgUnitRequest,
	OrgUnitTreeNode,
	UpdateOrgUnitVersionRequest,
} from '../types/api';

export function OrgStructurePage() {
	const queryClient = useQueryClient();
	const { hasPermission } = useAuth();
	const canWrite = hasPermission('ORG_UNIT_WRITE');
	const [selectedTenantId, setSelectedTenantId] = useState<string | undefined>(undefined);
	const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs>(dayjs());
	const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

	// Modals & Drawers state
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [isReorgModalOpen, setIsReorgModalOpen] = useState(false);
	const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

	const [createForm] = Form.useForm();
	const [reorgForm] = Form.useForm();

	// Fetch Tenants
	const { data: tenants = [] } = useQuery({
		queryKey: ['tenants'],
		queryFn: organizationApi.listTenants,
	});

	// Select first tenant if not selected
	const activeTenantId = selectedTenantId || tenants[0]?.id;

	// Fetch Org Tree
	const { data: treeNodes = [], isLoading: isLoadingTree } = useQuery({
		queryKey: ['orgTree', activeTenantId, selectedDate.format('YYYY-MM-DD')],
		queryFn: () => organizationApi.getTree(activeTenantId, selectedDate.format('YYYY-MM-DD')),
		enabled: !!activeTenantId,
	});

	// Fetch flat org units for select dropdowns
	const { data: flatUnits = [] } = useQuery({
		queryKey: ['orgUnits', activeTenantId],
		queryFn: () => organizationApi.listOrgUnits(activeTenantId),
		enabled: !!activeTenantId,
	});

	// Fetch employees for head of unit
	const { data: employees = [] } = useQuery({
		queryKey: ['employees', activeTenantId],
		queryFn: () => employeeApi.listEmployees({ tenantId: activeTenantId }),
		enabled: !!activeTenantId,
	});

	// Fetch version history if drawer open
	const { data: versionHistory = [], isLoading: isLoadingHistory } = useQuery({
		queryKey: ['orgVersions', selectedNodeId],
		queryFn: () => organizationApi.listVersions(selectedNodeId!),
		enabled: !!selectedNodeId && isHistoryDrawerOpen,
	});

	// Convert backend OrgUnitTreeNode to AntD DataNode
	const antdTreeData = useMemo(() => {
		function mapToDataNode(node: OrgUnitTreeNode): DataNode {
			return {
				key: node.id,
				title: (
					<Flex align="center" gap={8} style={{ padding: '4px 0' }}>
						<span style={{ fontWeight: 600, color: '#111827', fontSize: 14 }}>{node.name}</span>
						<Tag color="success" style={{ borderRadius: 4, margin: 0, fontSize: 11, color: '#065f46', background: '#ecfdf5', borderColor: '#a7f3d0' }}>
							{node.code}
						</Tag>
					</Flex>
				),
				icon: <ApartmentOutlined style={{ color: COLORS.primary.main }} />,
				children: node.children?.map(mapToDataNode),
			};
		}
		return treeNodes.map(mapToDataNode);
	}, [treeNodes]);

	// Find selected node details
	const selectedUnit = useMemo(() => {
		if (!selectedNodeId) return null;
		return flatUnits.find((u) => u.id === selectedNodeId) || null;
	}, [selectedNodeId, flatUnits]);

	const selectedHeadEmployee = useMemo(() => {
		if (!selectedUnit?.headEmployeeId) return null;
		return employees.find((e) => e.id === selectedUnit.headEmployeeId) || null;
	}, [selectedUnit, employees]);

	// Create Org Unit Mutation
	const createMutation = useMutation({
		mutationFn: (values: CreateOrgUnitRequest) => organizationApi.createOrgUnit(values),
		onSuccess: (data) => {
			message.success(`Đã tạo đơn vị ${data.name} thành công!`);
			setIsCreateModalOpen(false);
			createForm.resetFields();
			queryClient.invalidateQueries({ queryKey: ['orgTree'] });
			queryClient.invalidateQueries({ queryKey: ['orgUnits'] });
		},
		onError: (err: any) => {
			message.error(err?.response?.data?.detail || 'Lỗi khi tạo đơn vị tổ chức');
		},
	});

	// Reorganize / Update Version Mutation (Effective Dating)
	const reorgMutation = useMutation({
		mutationFn: ({ id, body }: { id: string; body: UpdateOrgUnitVersionRequest }) =>
			organizationApi.updateVersion(id, body),
		onSuccess: (data) => {
			message.success(`Đã cập nhật phiên bản hiệu lực cho ${data.name}!`);
			setIsReorgModalOpen(false);
			reorgForm.resetFields();
			queryClient.invalidateQueries({ queryKey: ['orgTree'] });
			queryClient.invalidateQueries({ queryKey: ['orgUnits'] });
			queryClient.invalidateQueries({ queryKey: ['orgVersions'] });
		},
		onError: (err: any) => {
			message.error(err?.response?.data?.detail || 'Lỗi khi cập nhật phiên bản');
		},
	});

	function handleCreateSubmit(values: any) {
		createMutation.mutate({
			tenantId: activeTenantId!,
			code: values.code,
			name: values.name,
			parentId: values.parentId || null,
			headEmployeeId: values.headEmployeeId || null,
			effectiveFrom: values.effectiveFrom.format('YYYY-MM-DD'),
		});
	}

	function handleReorgSubmit(values: any) {
		if (!selectedNodeId) return;
		reorgMutation.mutate({
			id: selectedNodeId,
			body: {
				name: values.name,
				parentId: values.parentId || null,
				headEmployeeId: values.headEmployeeId || null,
				effectiveFrom: values.effectiveFrom.format('YYYY-MM-DD'),
			},
		});
	}

	function openReorgModal() {
		if (!selectedUnit) return;
		reorgForm.setFieldsValue({
			name: selectedUnit.name,
			parentId: selectedUnit.parentId,
			headEmployeeId: selectedUnit.headEmployeeId,
			effectiveFrom: dayjs(),
		});
		setIsReorgModalOpen(true);
	}

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
			{/* Header Bar */}
			<Card style={{ borderRadius: 12 }}>
				<Flex justify="space-between" align="center" wrap gap={16}>
					<div>
						<Typography.Title level={4} style={{ margin: 0, fontWeight: 700 }}>
							<ApartmentOutlined style={{ marginRight: 8, color: COLORS.primary.main }} />
							Cơ cấu Tổ chức & Sơ đồ Cây Phân cấp
						</Typography.Title>
						<Typography.Text type="secondary">
							Mô hình quản lý theo thời gian thực (Effective Dating) và lịch sử biến động cơ cấu.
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
						<DatePicker
							value={selectedDate}
							onChange={(date) => date && setSelectedDate(date)}
							format="DD/MM/YYYY"
							prefix={<CalendarOutlined style={{ color: COLORS.primary.main }} />}
							placeholder="Xem thời điểm..."
						/>
						<Button
							disabled={!canWrite || !activeTenantId}
							type="primary"
							icon={<PlusOutlined />}
							onClick={() => {
								createForm.resetFields();
								createForm.setFieldsValue({ effectiveFrom: dayjs() });
								setIsCreateModalOpen(true);
							}}
							style={{ fontWeight: 600 }}
						>
							Thêm Đơn vị
						</Button>
					</Space>
				</Flex>
			</Card>

			<Row gutter={[20, 20]}>
				{/* Org Tree Column */}
				<Col xs={24} md={12} lg={10}>
					<Card
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Sơ đồ Cây Phân cấp</span>}
						extra={<Tag color="success" style={{ color: '#065f46', background: '#ecfdf5', borderColor: '#a7f3d0' }}>{treeNodes.length} đơn vị gốc</Tag>}
						style={{ borderRadius: 14 }}
					>
						{isLoadingTree ? (
							<div style={{ textAlign: 'center', padding: 48 }}>
								<Spin tip="Đang tải dữ liệu cây tổ chức..." />
							</div>
						) : antdTreeData.length > 0 ? (
							<div style={{ maxHeight: 600, overflowY: 'auto' }}>
								<Tree
									showLine={{ showLeafIcon: false }}
									defaultExpandAll
									selectedKeys={selectedNodeId ? [selectedNodeId] : []}
									onSelect={(keys) => {
										if (keys.length > 0) {
											setSelectedNodeId(keys[0] as string);
										}
									}}
									treeData={antdTreeData}
								/>
							</div>
						) : (
							<Alert
								type="info"
								showIcon
								message="Chưa có đơn vị tổ chức"
								description="Bấm nút 'Thêm Đơn vị' phía trên để bắt đầu thiết lập cơ cấu."
								style={{ borderRadius: 8 }}
							/>
						)}
					</Card>
				</Col>

				{/* Org Details Column */}
				<Col xs={24} md={12} lg={14}>
					<Card
						title={
							<span style={{ fontWeight: 700, fontSize: 16 }}>
								{selectedUnit ? `Chi tiết: ${selectedUnit.name}` : 'Thông tin Đơn vị Tổ chức'}
							</span>
						}
						extra={
							selectedUnit && (
								<Space>
									<Button icon={<HistoryOutlined />} onClick={() => setIsHistoryDrawerOpen(true)}>
										Lịch sử
									</Button>
									<Button disabled={!canWrite} type="primary" ghost icon={<SwapOutlined />} onClick={openReorgModal}>
										Tái cơ cấu
									</Button>
								</Space>
							)
						}
						style={{ borderRadius: 14 }}
					>
						{selectedUnit ? (
							<Descriptions bordered column={1} size="small" style={{ borderRadius: 8 }}>
								<Descriptions.Item label="Mã đơn vị">
									<Tag color="success" style={{ borderRadius: 4, fontWeight: 600, color: '#065f46', background: '#ecfdf5', borderColor: '#a7f3d0' }}>
										{selectedUnit.code}
									</Tag>
								</Descriptions.Item>
								<Descriptions.Item label="Tên đơn vị">{selectedUnit.name}</Descriptions.Item>
								<Descriptions.Item label="Đơn vị cấp trên">
									{selectedUnit.parentId ? (
										flatUnits.find((u) => u.id === selectedUnit.parentId)?.name || selectedUnit.parentId
									) : (
										<Tag color="gold">Đơn vị cấp cao nhất (Root)</Tag>
									)}
								</Descriptions.Item>
								<Descriptions.Item label="Trưởng đơn vị">
									{selectedHeadEmployee ? (
										<Space>
											<UserOutlined style={{ color: COLORS.primary.main }} />
											<span style={{ fontWeight: 600 }}>{selectedHeadEmployee.fullName}</span>
											<Tag color="success" style={{ color: '#065f46', background: '#ecfdf5', borderColor: '#a7f3d0' }}>{selectedHeadEmployee.code}</Tag>
										</Space>
									) : (
										<Typography.Text type="secondary">Chưa bổ nhiệm</Typography.Text>
									)}
								</Descriptions.Item>
								<Descriptions.Item label="Hiệu lực từ ngày">
									{selectedUnit.effectiveFrom
										? dayjs(selectedUnit.effectiveFrom).format('DD/MM/YYYY')
										: '—'}
								</Descriptions.Item>
								<Descriptions.Item label="Hiệu lực đến ngày">
									{selectedUnit.effectiveTo ? (
										dayjs(selectedUnit.effectiveTo).format('DD/MM/YYYY')
									) : (
										<Tag color="green">Hiện hành (Vô thời hạn)</Tag>
									)}
								</Descriptions.Item>
							</Descriptions>
						) : (
							<div style={{ textAlign: 'center', padding: '72px 24px' }}>
								<ApartmentOutlined style={{ fontSize: 54, color: '#cbd5e1', marginBottom: 16 }} />
								<Typography.Title level={5} style={{ color: '#475569', margin: '0 0 6px' }}>
									Chưa chọn đơn vị
								</Typography.Title>
								<Typography.Paragraph type="secondary" style={{ fontSize: 13, maxWidth: 360, margin: '0 auto' }}>
									Nhấp vào bất kỳ nhánh nào trên sơ đồ cây bên trái để xem thông tin chi tiết và lịch sử phiên bản.
								</Typography.Paragraph>
							</div>
						)}
					</Card>
				</Col>
			</Row>

			{/* Modal Tạo Đơn Vị Mới */}
			<Modal
				title={<span style={{ fontWeight: 700, fontSize: 16 }}>Thêm Đơn vị Tổ chức Mới</span>}
				open={isCreateModalOpen}
				onCancel={() => setIsCreateModalOpen(false)}
				onOk={() => createForm.submit()}
				confirmLoading={createMutation.isPending}
				destroyOnClose
				width={540}
			>
				<Form form={createForm} layout="vertical" onFinish={handleCreateSubmit} style={{ marginTop: 16 }}>
					<Form.Item
						label={<span style={{ fontWeight: 600 }}>Mã đơn vị (Code)</span>}
						name="code"
						rules={[{ required: true, message: 'Vui lòng nhập mã đơn vị' }]}
					>
						<Input placeholder="VD: DEP-TECH, HR-DEPT" />
					</Form.Item>
					<Form.Item
						label={<span style={{ fontWeight: 600 }}>Tên đơn vị</span>}
						name="name"
						rules={[{ required: true, message: 'Vui lòng nhập tên đơn vị' }]}
					>
						<Input placeholder="VD: Ban Công nghệ & Kỹ thuật" />
					</Form.Item>
					<Form.Item label={<span style={{ fontWeight: 600 }}>Đơn vị cấp trên (Parent)</span>} name="parentId">
						<Select
							allowClear
							showSearch
							optionFilterProp="label"
							placeholder="Chọn đơn vị cha (để trống nếu là Root)"
							options={flatUnits.map((u) => ({ label: `${u.name} (${u.code})`, value: u.id }))}
						/>
					</Form.Item>
					<Form.Item label={<span style={{ fontWeight: 600 }}>Trưởng đơn vị (Head)</span>} name="headEmployeeId">
						<Select
							allowClear
							showSearch
							optionFilterProp="label"
							placeholder="Chọn người đứng đầu"
							options={employees.map((e) => ({ label: `${e.fullName} (${e.code})`, value: e.id }))}
						/>
					</Form.Item>
					<Form.Item
						label={<span style={{ fontWeight: 600 }}>Ngày bắt đầu hiệu lực</span>}
						name="effectiveFrom"
						rules={[{ required: true, message: 'Vui lòng chọn ngày hiệu lực' }]}
					>
						<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
					</Form.Item>
				</Form>
			</Modal>

			{/* Modal Tái Cơ Cấu */}
			<Modal
				title={<span style={{ fontWeight: 700, fontSize: 16 }}>Tái cơ cấu / Đổi phiên bản: {selectedUnit?.name}</span>}
				open={isReorgModalOpen}
				onCancel={() => setIsReorgModalOpen(false)}
				onOk={() => reorgForm.submit()}
				confirmLoading={reorgMutation.isPending}
				destroyOnClose
				width={540}
			>
				<Alert
					type="info"
					showIcon
					style={{ marginBottom: 16, borderRadius: 8 }}
					message="Cơ chế Effective Dating"
					description="Hệ thống sẽ tự động đóng phiên bản hiện tại và khởi tạo phiên bản mới có hiệu lực từ ngày được chọn."
				/>
				<Form form={reorgForm} layout="vertical" onFinish={handleReorgSubmit}>
					<Form.Item
						label={<span style={{ fontWeight: 600 }}>Tên đơn vị mới</span>}
						name="name"
						rules={[{ required: true, message: 'Vui lòng nhập tên đơn vị' }]}
					>
						<Input />
					</Form.Item>
					<Form.Item label={<span style={{ fontWeight: 600 }}>Đơn vị cấp trên mới</span>} name="parentId">
						<Select
							allowClear
							showSearch
							optionFilterProp="label"
							placeholder="Chọn đơn vị cha mới"
							options={flatUnits
								.filter((u) => u.id !== selectedNodeId)
								.map((u) => ({ label: `${u.name} (${u.code})`, value: u.id }))}
						/>
					</Form.Item>
					<Form.Item label={<span style={{ fontWeight: 600 }}>Trưởng đơn vị mới</span>} name="headEmployeeId">
						<Select
							allowClear
							showSearch
							optionFilterProp="label"
							placeholder="Chọn trưởng đơn vị"
							options={employees.map((e) => ({ label: `${e.fullName} (${e.code})`, value: e.id }))}
						/>
					</Form.Item>
					<Form.Item
						label={<span style={{ fontWeight: 600 }}>Ngày bắt đầu phiên bản mới (Effective From)</span>}
						name="effectiveFrom"
						rules={[{ required: true, message: 'Vui lòng chọn ngày hiệu lực mới' }]}
					>
						<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
					</Form.Item>
				</Form>
			</Modal>

			{/* Drawer Xem Lịch Sử Phiên Bản Effective Dating */}
			<Drawer
				title={<span style={{ fontWeight: 700, fontSize: 16 }}>Lịch sử Phiên bản: {selectedUnit?.name}</span>}
				open={isHistoryDrawerOpen}
				onClose={() => setIsHistoryDrawerOpen(false)}
				width={580}
			>
				<Table
					dataSource={versionHistory}
					rowKey="id"
					loading={isLoadingHistory}
					pagination={false}
					columns={[
						{
							title: 'Tên phiên bản',
							dataIndex: 'name',
							key: 'name',
							render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
						},
						{
							title: 'Hiệu lực từ',
							dataIndex: 'effectiveFrom',
							key: 'effectiveFrom',
							render: (val: string) => dayjs(val).format('DD/MM/YYYY'),
						},
						{
							title: 'Hiệu lực đến',
							dataIndex: 'effectiveTo',
							key: 'effectiveTo',
							render: (val: string | null) =>
								val ? dayjs(val).format('DD/MM/YYYY') : <Tag color="green">Hiện hành</Tag>,
						},
					]}
				/>
			</Drawer>
		</div>
	);
}
