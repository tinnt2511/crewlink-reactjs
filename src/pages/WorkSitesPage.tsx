import { useCompanyState } from '../hooks/useCompany';
import {
	EnvironmentOutlined,
	PlusOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	Badge,
	Button,
	Card,
	Col,
	Form,
	Input,
	InputNumber,
	Modal,
	Row,
	Select,
	Space,
	Table,
	Tag,
	Typography,
	message,
} from 'antd';

import { useState } from 'react';

import { organizationApi } from '../api/organizationApi';
import { workSiteApi } from '../api/workSiteApi';
import { useAuth } from '../auth/AuthContext';
import { PERMISSIONS } from '../constants/permissions';
import type {
	CreateWorkSiteRequest,
	UpdateWorkSiteRequest,
	WorkSiteResponse,
} from '../types/api';
import { PageHeader } from '../layout/PageHeader';
import { COLORS } from '../theme/colors';
import { GeofenceMap } from '../components/GeofenceMap';

export function WorkSitesPage() {
	const queryClient = useQueryClient();
	const { hasPermission } = useAuth();
	const canWrite = hasPermission(PERMISSIONS.WORKSITE_WRITE);
	const [selectedTenantId, setSelectedTenantId] = useCompanyState();
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editingSite, setEditingSite] = useState<WorkSiteResponse | null>(null);

	const [form] = Form.useForm();

	// Fetch Tenants
	const { data: tenants = [] } = useQuery({
		queryKey: ['tenants'],
		queryFn: organizationApi.listTenants,
	});

	const activeTenantId = selectedTenantId || tenants[0]?.id;

	// Fetch Work Sites
	const { data: workSites = [], isLoading } = useQuery({
		queryKey: ['workSites', activeTenantId],
		queryFn: () => workSiteApi.listWorkSites(activeTenantId),
		enabled: !!activeTenantId,
	});

	// Create Mutation
	const createMutation = useMutation({
		mutationFn: (values: CreateWorkSiteRequest) => workSiteApi.createWorkSite(values),
		onSuccess: (data) => {
			message.success(`Đã tạo địa điểm ${data.name} thành công!`);
			setIsModalOpen(false);
			form.resetFields();
			queryClient.invalidateQueries({ queryKey: ['workSites'] });
		},
		onError: (err: any) => {
			message.error(err?.response?.data?.detail || 'Lỗi khi tạo địa điểm');
		},
	});

	// Update Mutation
	const updateMutation = useMutation({
		mutationFn: ({ id, body }: { id: string; body: UpdateWorkSiteRequest }) =>
			workSiteApi.updateWorkSite(id, body),
		onSuccess: (data) => {
			message.success(`Đã cập nhật ${data.name} thành công!`);
			setIsModalOpen(false);
			setEditingSite(null);
			form.resetFields();
			queryClient.invalidateQueries({ queryKey: ['workSites'] });
		},
		onError: (err: any) => {
			message.error(err?.response?.data?.detail || 'Lỗi khi cập nhật địa điểm');
		},
	});

	function handleSubmit(values: any) {
		if (editingSite) {
			updateMutation.mutate({
				id: editingSite.id,
				body: {
					name: values.name,
					address: values.address || null,
					lat: values.lat ?? null,
					lng: values.lng ?? null,
					radiusM: values.radiusM ?? null,
					status: values.status || 'ACTIVE',
				},
			});
		} else {
			createMutation.mutate({
				tenantId: activeTenantId!,
				name: values.name,
				address: values.address || null,
				lat: values.lat ?? null,
				lng: values.lng ?? null,
				radiusM: values.radiusM ?? 100,
			});
		}
	}

	function openCreate() {
		setEditingSite(null);
		form.resetFields();
		form.setFieldsValue({ radiusM: 100, status: 'ACTIVE' });
		setIsModalOpen(true);
	}

	function openEdit(site: WorkSiteResponse) {
		setEditingSite(site);
		form.setFieldsValue({
			name: site.name,
			address: site.address,
			lat: site.lat,
			lng: site.lng,
			radiusM: site.radiusM,
			status: site.status,
		});
		setIsModalOpen(true);
	}

	const columns = [
		{
			title: 'Tên Địa điểm / Công trình',
			dataIndex: 'name',
			key: 'name',
			render: (text: string, record: WorkSiteResponse) => (
				<Space direction="vertical" size={2}>
					<span style={{ fontWeight: 600, color: COLORS.text.main, fontSize: 14 }}>{text}</span>
					{record.address && (
						<Typography.Text type="secondary" style={{ fontSize: 13 }}>
							<EnvironmentOutlined style={{ marginRight: 6, color: COLORS.status.error }} />
							{record.address}
						</Typography.Text>
					)}
				</Space>
			),
		},
		{
			title: 'Tọa độ GPS',
			key: 'coordinates',
			width: 220,
			render: (_: any, record: WorkSiteResponse) =>
				record.lat != null && record.lng != null ? (
					<Tag color="cyan" style={{ borderRadius: 4, fontFamily: 'var(--font-mono)' }}>
						{Number(record.lat).toFixed(5)}, {Number(record.lng).toFixed(5)}
					</Tag>
				) : (
					<Typography.Text type="secondary">—</Typography.Text>
				),
		},
		{
			title: 'Bán kính Geofence',
			dataIndex: 'radiusM',
			key: 'radiusM',
			width: 180,
			render: (val: number | null) =>
				val ? (
					<Tag color="blue" style={{ borderRadius: 4, fontWeight: 500 }}>
						{val} mét
					</Tag>
				) : (
					<Typography.Text type="secondary">—</Typography.Text>
				),
		},
		{
			title: 'Trạng thái',
			dataIndex: 'status',
			key: 'status',
			width: 160,
			render: (val: string) => (
				<Badge
					status={val === 'ACTIVE' ? 'success' : 'default'}
					text={
						<span style={{ fontWeight: 600, color: val === 'ACTIVE' ? COLORS.status.success : COLORS.text.secondary }}>
							{val === 'ACTIVE' ? 'Đang hoạt động' : 'Tạm dừng'}
						</span>
					}
				/>
			),
		},
		{
			title: 'Thao tác',
			key: 'actions',
			width: 100,
			align: 'right' as const,
			render: (_: any, record: WorkSiteResponse) => (
				<Button disabled={!canWrite} size="small" onClick={() => openEdit(record)}>
					Chỉnh sửa
				</Button>
			),
		},
	];

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
			<PageHeader title="Địa điểm & Công trình" description="Thiết lập tọa độ và bán kính Geofence phục vụ điểm danh, chấm công và điều động nhân sự."
				actions={<Space>
						{tenants.length > 1 && (
							<Select
								style={{ width: 220 }}
								value={activeTenantId}
								onChange={setSelectedTenantId}
								options={tenants.map((t) => ({ label: t.name, value: t.id }))}
							/>
						)}
						<Button
							disabled={!canWrite || !activeTenantId}
							type="primary"
							icon={<PlusOutlined />}
							onClick={openCreate}
							style={{ fontWeight: 600 }}
						>
							Thêm Địa điểm Mới
						</Button>
					</Space>} />

			<Card style={{ borderRadius: COLORS.radius.lg }}>
				<Table
					rowKey="id"
					dataSource={workSites}
					columns={columns}
					loading={isLoading}
					pagination={{
						pageSize: 10,
						showTotal: (total) => `Tổng cộng ${total} địa điểm/công trình`,
					}}
				/>
			</Card>

			{/* Modal Thêm/Sửa Work Site */}
			<Modal
				title={
					<span style={{ fontWeight: 700, fontSize: 16 }}>
						{editingSite ? `Chỉnh sửa: ${editingSite.name}` : 'Thêm Địa điểm / Công trình Mới'}
					</span>
				}
				open={isModalOpen}
				onCancel={() => setIsModalOpen(false)}
				onOk={() => form.submit()}
				confirmLoading={createMutation.isPending || updateMutation.isPending}
				destroyOnClose
				centered
				width={720}
			>
				<Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 8 }}>
					<Row gutter={[16, 0]}>
						<Col xs={24} sm={12}>
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Tên địa điểm / Công trình</span>}
								name="name"
								rules={[{ required: true, message: 'Vui lòng nhập tên công trình' }]}
								style={{ marginBottom: 8 }}
							>
								<Input placeholder="VD: Công trường Dự án Cầu Thủ Thiêm 2" />
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Địa chỉ cụ thể</span>} name="address" style={{ marginBottom: 8 }}>
								<Input placeholder="VD: Đường Nguyễn Cơ Thạch, TP. Thủ Đức, TP.HCM" />
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Vĩ độ (Latitude)</span>} name="lat" rules={[{ type: 'number', min: -90, max: 90, message: 'Vĩ độ từ -90 đến 90' }]} style={{ marginBottom: 8 }}>
								<InputNumber style={{ width: '100%' }} step="0.000001" placeholder="VD: 10.776889" />
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Kinh độ (Longitude)</span>} name="lng" rules={[{ type: 'number', min: -180, max: 180, message: 'Kinh độ từ -180 đến 180' }]} style={{ marginBottom: 8 }}>
								<InputNumber style={{ width: '100%' }} step="0.000001" placeholder="VD: 106.700806" />
							</Form.Item>
						</Col>
						<Col xs={24} sm={12}>
							<Form.Item label={<span style={{ fontWeight: 600 }}>Bán kính Geofence (mét)</span>} name="radiusM" extra="GPS điện thoại thường lệch vài chục mét; bán kính dưới 30 m dễ khiến chấm công hợp lệ bị từ chối." rules={[{ type: 'integer', min: 1, message: 'Bán kính là số nguyên từ 1 mét' }]} style={{ marginBottom: editingSite ? 8 : 0 }}>
								<InputNumber style={{ width: '100%' }} min={1} precision={0} placeholder="100" />
							</Form.Item>
						</Col>
						<Col xs={24}>
							<Form.Item noStyle shouldUpdate={(x, y) => x.lat !== y.lat || x.lng !== y.lng || x.radiusM !== y.radiusM}>
								{({ getFieldValue }) => <div style={{ marginBottom: 12 }}>
									<GeofenceMap lat={getFieldValue('lat')} lng={getFieldValue('lng')} radiusM={getFieldValue('radiusM')} onPick={(lat, lng) => form.setFieldsValue({ lat, lng })} />
									<Typography.Text type="secondary" style={{ fontSize: 12 }}>Bấm lên bản đồ để chọn tọa độ. Vòng xanh là vùng chấm công hợp lệ.</Typography.Text>
								</div>}
							</Form.Item>
						</Col>
						{editingSite && (
							<Col xs={24} sm={12}>
								<Form.Item label={<span style={{ fontWeight: 600 }}>Trạng thái hoạt động</span>} name="status" style={{ marginBottom: 0 }}>
									<Select
										options={[
											{ label: 'Đang hoạt động', value: 'ACTIVE' },
											{ label: 'Tạm dừng', value: 'INACTIVE' },
										]}
									/>
								</Form.Item>
							</Col>
						)}
					</Row>
				</Form>
			</Modal>
		</div>
	);
}
