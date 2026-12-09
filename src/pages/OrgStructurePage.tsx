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
	Grid,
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
import { useCompanyState } from '../hooks/useCompany';
import { PositionCandidatesPanel } from '../components/PositionCandidatesPanel';
import { RestructureSimulationPanel } from '../components/RestructureSimulationPanel';
import { SuccessionPanel } from '../components/SuccessionPanel';
import { getApiErrorMessage } from '../api/errors';

import { flattenOrgTree, headLabel } from './orgStructureModel';
import { employeeApi } from '../api/employeeApi';
import { organizationApi } from '../api/organizationApi';
import { useAuth } from '../auth/AuthContext';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { COLORS } from '../theme/colors';
import { PERMISSIONS } from '../constants/permissions';
import type {
	CreateOrgUnitRequest,
	OrgUnitTreeNode,
	UpdateOrgUnitVersionRequest,
} from '../types/api';
import { PageHeader } from '../layout/PageHeader';
import { tourAnchor } from '../layout/tour/tourState';

export function OrgStructurePage() {
	const queryClient = useQueryClient();
	const screens = Grid.useBreakpoint();
	const historyDrawerSize = useResponsiveDrawerSize('wide');
	const { hasPermission } = useAuth();
	const canWrite = hasPermission(PERMISSIONS.ORG_UNIT_WRITE);
	const [selectedTenantId, setSelectedTenantId] = useCompanyState();
	const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs>(dayjs());
	const viewingPast = !selectedDate.isSame(dayjs(), 'day');
	const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

	// Modals & Drawers state
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [isReorgModalOpen, setIsReorgModalOpen] = useState(false);
	const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

	const [createForm] = Form.useForm();
	const [reorgForm] = Form.useForm();

	// Fetch Tenants
	const { data: tenants = [], error: tenantsError, refetch: retryTenants } = useQuery({
		queryKey: ['tenants'],
		queryFn: organizationApi.listTenants,
	});

	// Select first tenant if not selected
	const activeTenantId = selectedTenantId || tenants[0]?.id;

	// Fetch Org Tree
	const { data: treeNodes = [], isLoading: isLoadingTree, error: treeError, refetch: retryTree } = useQuery({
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
	const { data: employees = [], error: employeesError, refetch: retryEmployees } = useQuery({
		queryKey: ['employees', activeTenantId],
		queryFn: () => employeeApi.listEmployees({ tenantId: activeTenantId }),
		enabled: !!activeTenantId && hasPermission(PERMISSIONS.EMPLOYEE_READ),
	});

	// Fetch version history if drawer open
	const { data: versionHistory = [], isLoading: isLoadingHistory, error: historyError, refetch: retryHistory } = useQuery({
		queryKey: ['orgVersions', selectedNodeId],
		queryFn: () => organizationApi.listVersions(selectedNodeId!),
		enabled: !!selectedNodeId && isHistoryDrawerOpen,
	});

	const snapshotUnits = useMemo(() => flattenOrgTree(treeNodes), [treeNodes]);

	// Convert backend OrgUnitTreeNode to AntD DataNode
	const antdTreeData = useMemo(() => {
		function mapToDataNode(node: OrgUnitTreeNode): DataNode {
			return {
				key: node.id,
				title: (
					<Flex align="center" wrap gap={8} style={{ padding: '4px 0' }}>
						<span style={{ fontWeight: 600, color: COLORS.text.main, fontSize: 14 }}>{node.name}</span>
						<Tag color="success" style={{ borderRadius: 4, margin: 0, fontSize: 11, color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>
							{node.code}
						</Tag>
						<Typography.Text type="secondary"><UserOutlined /> {headLabel(node.headEmployeeId, employees)}</Typography.Text>
					</Flex>
				),
				icon: <ApartmentOutlined style={{ color: COLORS.primary.main }} />,
				children: node.children?.map(mapToDataNode),
			};
		}
		return treeNodes.map(mapToDataNode);
	}, [treeNodes, employees]);

	// Find selected node details
	const selectedUnit = useMemo(() => {
		if (!selectedNodeId) return null;
		return snapshotUnits.find((u) => u.id === selectedNodeId) || null;
	}, [selectedNodeId, snapshotUnits]);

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
			message.error(getApiErrorMessage(err, 'Không tạo được đơn vị. Kiểm tra lại thông tin rồi thử lại.'));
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
			message.error(getApiErrorMessage(err, 'Không cập nhật được phiên bản. Kiểm tra ngày hiệu lực rồi thử lại.'));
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
			<PageHeader title="Cơ cấu Tổ chức" description="Xem cơ cấu, trưởng đơn vị và lịch sử thay đổi theo ngày hiệu lực."
				actions={<Space>
						{tenants.length > 1 && (
							<Select
								style={{ width: 220 }}
								value={activeTenantId}
								onChange={(id) => { setSelectedTenantId(id); setSelectedNodeId(null); setIsHistoryDrawerOpen(false); }}
								options={tenants.map((t) => ({ label: t.name, value: t.id }))}
							/>
						)}
						<DatePicker
							value={selectedDate}
							allowClear={false}
							onChange={(date) => { if (date) { setSelectedDate(date); setSelectedNodeId(null); setIsHistoryDrawerOpen(false); } }}
							format="DD/MM/YYYY"
							prefix={<CalendarOutlined style={{ color: COLORS.primary.main }} />}
							placeholder="Xem thời điểm…"
						/>
						<Button
							disabled={!canWrite || viewingPast || !activeTenantId}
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
					</Space>} />

			{viewingPast && <Alert type="info" showIcon style={{ marginBottom: 12 }} title={`Đang xem cơ cấu ngày ${selectedDate.format('DD/MM/YYYY')}`} description="Các nút thêm và tái cơ cấu bị khóa để tránh sửa nhầm khi xem thời điểm khác. Chọn lại hôm nay để chỉnh sửa." action={<Button size="small" onClick={() => { setSelectedDate(dayjs()); setSelectedNodeId(null); }}>Về hôm nay</Button>} />}
			{tenantsError && <Alert type="error" title="Không tải được công ty" action={<Button onClick={() => retryTenants()}>Thử lại</Button>} />}
			{treeError && <Alert type="error" title="Không tải được sơ đồ tổ chức" action={<Button onClick={() => retryTree()}>Thử lại</Button>} />}
			{employeesError && <Alert type="warning" title="Không tải được tên trưởng đơn vị; đang hiển thị mã định danh" action={<Button onClick={() => retryEmployees()}>Thử lại</Button>} />}
			{activeTenantId && hasPermission(PERMISSIONS.GRAPH_SCOPE_QUERY) && !viewingPast && <SuccessionPanel tenantId={activeTenantId} />}
			{activeTenantId && hasPermission(PERMISSIONS.GRAPH_SCOPE_QUERY) && !viewingPast && <RestructureSimulationPanel tenantId={activeTenantId} units={flatUnits.map(u => ({ value: u.id, label: u.name }))} />}
			{activeTenantId && hasPermission(PERMISSIONS.GRAPH_SCOPE_QUERY) && hasPermission(PERMISSIONS.ROSTER_READ) && !viewingPast && <PositionCandidatesPanel tenantId={activeTenantId} />}
			<Row gutter={[20, 20]}>
				{/* Org Tree Column */}
				<Col xs={24} md={12} lg={10}>
					<Card
						{...tourAnchor('org-tree')}
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Sơ đồ Cây Phân cấp</span>}
						extra={<Tag color="success" style={{ color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>{treeNodes.length} đơn vị gốc</Tag>}
						style={{ borderRadius: COLORS.radius.lg }}
					>
						{isLoadingTree ? (
							<div style={{ textAlign: 'center', padding: 48 }}>
								<Spin tip="Đang tải dữ liệu cây tổ chức..." />
							</div>
						) : treeError ? <Typography.Text type="secondary">Sơ đồ chưa tải được.</Typography.Text> : antdTreeData.length > 0 ? (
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
								message="Không có đơn vị hiệu lực tại ngày đang xem"
								description="Chọn ngày khác để xem cơ cấu, hoặc thêm đơn vị nếu chưa thiết lập."
								style={{ borderRadius: COLORS.radius.sm }}
							/>
						)}
					</Card>
				</Col>

				{/* Org Details Column */}
				<Col xs={24} md={12} lg={14}>
					<Card
						{...tourAnchor('org-detail')}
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
									<Button disabled={!canWrite || viewingPast} type="primary" ghost icon={<SwapOutlined />} onClick={openReorgModal}>
										Tái cơ cấu
									</Button>
								</Space>
							)
						}
						style={{ borderRadius: COLORS.radius.lg }}
					>
						{selectedUnit ? (
							<Descriptions layout={screens.md ? 'horizontal' : 'vertical'} bordered column={1} size="small" style={{ borderRadius: COLORS.radius.sm }}>
								<Descriptions.Item label="Mã đơn vị">
									<Tag color="success" style={{ borderRadius: 4, fontWeight: 600, color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>
										{selectedUnit.code}
									</Tag>
								</Descriptions.Item>
								<Descriptions.Item label="Tên đơn vị">{selectedUnit.name}</Descriptions.Item>
								<Descriptions.Item label="Đơn vị cấp trên">
									{selectedUnit.parentId ? (
										snapshotUnits.find((u) => u.id === selectedUnit.parentId)?.name || selectedUnit.parentId
									) : (
										<Tag color="gold">Đơn vị cấp cao nhất (Root)</Tag>
									)}
								</Descriptions.Item>
								<Descriptions.Item label="Trưởng đơn vị">
									{selectedHeadEmployee ? (
										<Space wrap>
											<UserOutlined style={{ color: COLORS.primary.main }} />
											<span style={{ fontWeight: 600 }}>{selectedHeadEmployee.fullName}</span>
											<Tag color="success" style={{ color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>{selectedHeadEmployee.code}</Tag>
										</Space>
									) : (
										<Typography.Text type="secondary">{headLabel(selectedUnit.headEmployeeId, employees)}</Typography.Text>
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
										<Tag color="green">Chưa có ngày kết thúc</Tag>
									)}
								</Descriptions.Item>
							</Descriptions>
						) : (
							<div style={{ textAlign: 'center', padding: '72px 24px' }}>
								<ApartmentOutlined style={{ fontSize: 54, color: COLORS.text.muted, marginBottom: 16 }} />
								<Typography.Title level={5} style={{ color: COLORS.text.secondary, margin: '0 0 6px' }}>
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
				centered
				width={720}
			>
				<Form form={createForm} layout="vertical" onFinish={handleCreateSubmit} style={{ marginTop: 8 }}>
					<Row gutter={[16, 0]}>
						<Col xs={24} sm={12}>
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Mã đơn vị (Code)</span>}
								name="code"
								rules={[{ required: true, message: 'Vui lòng nhập mã đơn vị' }]}
								style={{ marginBottom: 8 }}
							>
								<Input placeholder="VD: DEP-TECH, HR-DEPT" />
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Tên đơn vị</span>}
								name="name"
								rules={[{ required: true, message: 'Vui lòng nhập tên đơn vị' }]}
								style={{ marginBottom: 8 }}
							>
								<Input placeholder="VD: Ban Công nghệ & Kỹ thuật" />
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Đơn vị cấp trên (Parent)</span>} name="parentId" style={{ marginBottom: 8 }}>
								<Select
									allowClear
									showSearch
									optionFilterProp="label"
									placeholder="Chọn đơn vị cha (để trống nếu là Root)"
									options={flatUnits.map((u) => ({ label: `${u.name} (${u.code})`, value: u.id }))}
								/>
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Trưởng đơn vị (Head)</span>} name="headEmployeeId" style={{ marginBottom: 8 }}>
								<Select
									allowClear
									showSearch
									optionFilterProp="label"
									placeholder="Chọn người đứng đầu"
									options={employees.map((e) => ({ label: `${e.fullName} (${e.code})`, value: e.id }))}
								/>
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Ngày bắt đầu hiệu lực</span>}
								name="effectiveFrom"
								rules={[{ required: true, message: 'Vui lòng chọn ngày hiệu lực' }]}
								style={{ marginBottom: 0 }}
							>
								<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
							</Form.Item>
						</Col>
					</Row>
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
					style={{ marginBottom: 16, borderRadius: COLORS.radius.sm }}
					message="Hiệu lực theo ngày"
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
						label={<span style={{ fontWeight: 600 }}>Ngày bắt đầu phiên bản mới</span>}
						name="effectiveFrom"
						rules={[{ required: true, message: 'Vui lòng chọn ngày hiệu lực mới' }]}
					>
						<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
					</Form.Item>
					<Form.Item noStyle shouldUpdate>
						{() => {
							const v = reorgForm.getFieldsValue() as { name?: string; parentId?: string | null; headEmployeeId?: string | null; effectiveFrom?: dayjs.Dayjs };
							if (!selectedUnit) return null;
							const unitName = (id?: string | null) => (id ? flatUnits.find((u) => u.id === id)?.name ?? 'Đơn vị khác' : 'Không có');
							const headName = (id?: string | null) => (id ? employees.find((e) => e.id === id)?.fullName ?? 'Nhân viên khác' : 'Chưa bổ nhiệm');
							const changes = [
								(v.parentId ?? null) !== (selectedUnit.parentId ?? null) && `Cấp trên: ${unitName(selectedUnit.parentId)} → ${unitName(v.parentId)}`,
								(v.headEmployeeId ?? null) !== (selectedUnit.headEmployeeId ?? null) && `Trưởng đơn vị: ${headName(selectedUnit.headEmployeeId)} → ${headName(v.headEmployeeId)}`,
								v.name && v.name !== selectedUnit.name && `Tên: ${selectedUnit.name} → ${v.name}`,
							].filter(Boolean) as string[];
							return <Alert type={changes.length ? 'warning' : 'info'} showIcon title="Xem trước thay đổi"
								description={changes.length ? `${changes.join('; ')}${v.effectiveFrom ? `, có hiệu lực từ ${v.effectiveFrom.format('DD/MM/YYYY')}` : ''}.` : 'Chưa có thay đổi nào so với phiên bản hiện tại.'} />;
						}}
					</Form.Item>
				</Form>
			</Modal>

			{/* Drawer Xem Lịch Sử Phiên Bản Effective Dating */}
			<Drawer
				title={<span style={{ fontWeight: 700, fontSize: 16 }}>Lịch sử Phiên bản: {selectedUnit?.name}</span>}
				open={isHistoryDrawerOpen}
				onClose={() => setIsHistoryDrawerOpen(false)}
				size={historyDrawerSize}
			>
				{historyError && <Alert type="error" title="Không tải được lịch sử" action={<Button onClick={() => retryHistory()}>Thử lại</Button>} />}
				<Typography.Paragraph type="secondary">Ngày kết thúc không thuộc khoảng hiệu lực. Chọn “Xem sơ đồ” để xem cơ cấu tại ngày bắt đầu phiên bản.</Typography.Paragraph>
				<Table
					scroll={{ x: 'max-content' }}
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
							title: 'Cấp trên (mã đơn vị)', dataIndex: 'parentId',
							render: (id: string | null) => id ? flatUnits.find((u) => u.id === id)?.code || id : 'Cấp cao nhất',
						},
						{
							title: 'Trưởng đơn vị', dataIndex: 'headEmployeeId',
							render: (id: string | null) => headLabel(id, employees),
						},
						{
							title: 'Sơ đồ', key: 'view',
							render: (_, version) => <Button type="link" onClick={() => { setSelectedDate(dayjs(version.effectiveFrom)); setIsHistoryDrawerOpen(false); }}>Xem sơ đồ</Button>,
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
								val ? dayjs(val).format('DD/MM/YYYY') : <Tag color="green">Chưa kết thúc</Tag>,
						},
					]}
				/>
			</Drawer>
		</div>
	);
}
