import {
	CheckCircleOutlined,
	SwapOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	Alert,
	App,
	Avatar,
	Button,
	Card,
	Col,
	DatePicker,
	Descriptions,
	Flex,
	Form,
	Input,
	Row,
	Select,
	Tag,
	Typography,
} from 'antd';

import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { assignmentsApi } from '../api/assignmentsApi';
import { employeeApi } from '../api/employeeApi';
import { getApiErrorMessage } from '../api/errors';
import { organizationApi } from '../api/organizationApi';
import { workSiteApi } from '../api/workSiteApi';
import { useAuth } from '../auth/AuthContext';
import { COLORS } from '../theme/colors';
import type { AssignmentType, EmployeeAssignmentResponse } from '../types/api';
import { PERMISSIONS } from '../constants/permissions';

const ASSIGNMENT_TYPE_OPTIONS: { label: string; value: AssignmentType; desc: string }[] = [
	{
		label: 'Chính thức (PRIMARY)',
		value: 'PRIMARY',
		desc: 'Bổ nhiệm/chuyển công tác chính thức vào sơ đồ tổ chức',
	},
	{
		label: 'Biệt phái / Tạm thời (TEMPORARY_TRANSFER)',
		value: 'TEMPORARY_TRANSFER',
		desc: 'Điều động tạm thời phục vụ dự án công trình cụ thể',
	},
];

interface ReassignFormValues {
	employeeId: string;
	orgUnitId: string;
	positionId: string;
	workSiteId?: string;
	managerId?: string;
	assignmentType: AssignmentType;
	effectiveFrom: dayjs.Dayjs;
	reason?: string;
}

export function EmployeeReassignPage() {
	const { hasPermission } = useAuth();
	const client = useQueryClient();
	const { message } = App.useApp();
	const [searchParams] = useSearchParams();
	const [form] = Form.useForm<ReassignFormValues>();
	const [result, setResult] = useState<EmployeeAssignmentResponse | null>(null);
	const canWrite = hasPermission(PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE);

	// Pre-fill employeeId from URL search param if present
	const initialEmployeeId = searchParams.get('employeeId');

	// Queries for dropdown selectors
	const { data: employees = [], isLoading: loadingEmployees } = useQuery({
		queryKey: ['employees'],
		queryFn: () => employeeApi.listEmployees(),
	});

	const { data: orgUnits = [], isLoading: loadingUnits } = useQuery({
		queryKey: ['orgUnits'],
		queryFn: () => organizationApi.listOrgUnits(),
	});

	const { data: workSites = [], isLoading: loadingSites } = useQuery({
		queryKey: ['workSites'],
		queryFn: () => workSiteApi.listWorkSites(),
	});

	const { data: positions = [], isLoading: loadingPositions } = useQuery({
		queryKey: ['positions'],
		queryFn: () => employeeApi.listPositions(),
	});

	useEffect(() => {
		if (initialEmployeeId) {
			form.setFieldValue('employeeId', initialEmployeeId);
		}
	}, [initialEmployeeId, form]);

	const selectedUnitId = Form.useWatch('orgUnitId', form);
	const selectedEmpId = Form.useWatch('employeeId', form);
	const selectedEmployee = employees.find((e) => e.id === selectedEmpId);

	const mutation = useMutation({
		mutationFn: ({ employeeId, ...payload }: ReassignFormValues) =>
			assignmentsApi.reassign(employeeId, {
				orgUnitId: payload.orgUnitId,
				positionId: payload.positionId,
				workSiteId: payload.workSiteId || null,
				managerId: payload.managerId || null,
				assignmentType: payload.assignmentType,
				effectiveFrom: payload.effectiveFrom.format('YYYY-MM-DD'),
				reason: payload.reason || null,
			}),
		onSuccess: (data) => {
			client.invalidateQueries({ queryKey: ['employees'] });
			client.invalidateQueries({ queryKey: ['staffing'] });
			setResult(data);
			message.success('Điều động nhân sự thành công!');
		},
		onError: (error) => {
			message.error(getApiErrorMessage(error, 'Điều động thất bại'));
		},
	});

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
			{/* Page Header */}
			<Card style={{ borderRadius: 12 }}>
				<Flex justify="space-between" align="center" wrap gap={16}>
					<div>
						<Typography.Title level={4} style={{ margin: 0, fontWeight: 700 }}>
							<SwapOutlined style={{ marginRight: 8, color: COLORS.primary.main }} />
							Quy trình Điều động Nhân sự & Phân công Công tác
						</Typography.Title>
						<Typography.Text type="secondary">
							Luân chuyển vị trí, đơn vị trực thuộc, địa bàn công trình và quản lý trực tiếp.
						</Typography.Text>
					</div>
					<Tag color="success" style={{ borderRadius: 6, padding: '4px 10px', fontWeight: 600, color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>
						Modulith Event-Driven
					</Tag>
				</Flex>
			</Card>

			<Row gutter={[20, 20]}>
				{/* Left Form */}
				<Col xs={24} lg={14}>
					<Card
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Phiếu Thông Tin Điều Động</span>}
						style={{ borderRadius: 14 }}
					>
						{!canWrite && (
							<Alert
								type="warning"
								showIcon
								style={{ marginBottom: 20, borderRadius: 8 }}
								message="Cảnh báo quyền hạn"
								description="Tài khoản của bạn chưa có quyền EMPLOYEE_ASSIGNMENT_WRITE — máy chủ có thể từ chối phê duyệt."
							/>
						)}

						<Form<ReassignFormValues>
							onValuesChange={(changed) => { if ('orgUnitId' in changed || 'employeeId' in changed) form.setFieldValue('positionId', undefined); if ('employeeId' in changed) form.setFieldsValue({ orgUnitId: undefined, workSiteId: undefined, managerId: undefined }); }}
							form={form}
							layout="vertical"
							initialValues={{
								assignmentType: 'PRIMARY',
								effectiveFrom: dayjs(),
							}}
							onFinish={(values) => mutation.mutate(values)}
							disabled={mutation.isPending}
						>
							{/* Select Employee */}
							<Form.Item
								label={<span style={{ fontWeight: 600 }}>Nhân viên cần điều động</span>}
								name="employeeId"
								rules={[{ required: true, message: 'Vui lòng chọn nhân viên' }]}
							>
								<Select
									showSearch
									placeholder="Tìm theo tên, mã NV, số điện thoại..."
									loading={loadingEmployees}
									optionFilterProp="label"
									options={employees.map((e) => ({
										label: `${e.fullName} (${e.code}) — ${e.phone || 'Chưa có SĐT'}`,
										value: e.id,
									}))}
								/>
							</Form.Item>

							{/* Display selected employee brief */}
							{selectedEmployee && (
								<div
									style={{
										padding: '12px 16px',
										borderRadius: 8,
										background: COLORS.bg.app,
										border: `1px solid ${COLORS.border.default}`,
										marginBottom: 20,
										display: 'flex',
										alignItems: 'center',
										gap: 12,
									}}
								>
									<Avatar size={40} style={{ backgroundColor: COLORS.primary.main }}>
										{selectedEmployee.fullName.charAt(0)}
									</Avatar>
									<div style={{ flex: 1 }}>
										<div style={{ fontWeight: 700, color: COLORS.text.main }}>
											{selectedEmployee.fullName} <Tag color="success" style={{ color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>{selectedEmployee.code}</Tag>
										</div>
										<div style={{ fontSize: 12, color: COLORS.text.secondary }}>
											Email: {selectedEmployee.email || '—'} | SĐT: {selectedEmployee.phone || '—'}
										</div>
									</div>
								</div>
							)}

							<Row gutter={16}>
								{/* Org Unit */}
								<Col xs={24} sm={12}>
									<Form.Item
										label={<span style={{ fontWeight: 600 }}>Đơn vị / Phòng ban tiếp nhận</span>}
										name="orgUnitId"
										rules={[{ required: true, message: 'Vui lòng chọn đơn vị tổ chức' }]}
									>
										<Select
											showSearch
											placeholder="Chọn phòng ban / đơn vị"
											loading={loadingUnits}
											optionFilterProp="label"
											options={orgUnits.filter(u => u.tenantId === selectedEmployee?.tenantId).map((u) => ({
												label: `${u.name} (${u.code})`,
												value: u.id,
											}))}
										/>
									</Form.Item>
								</Col>

								{/* Work Site */}
								<Col xs={24} sm={12}>
									<Form.Item
										label={<span style={{ fontWeight: 600 }}>Địa điểm / Công trình</span>}
										name="workSiteId"
									>
										<Select
											allowClear
											showSearch
											placeholder="Chọn công trình (nếu có)"
											loading={loadingSites}
											optionFilterProp="label"
											options={workSites.filter(w => w.tenantId === selectedEmployee?.tenantId && w.status === 'ACTIVE').map((w) => ({
												label: `${w.name} ${w.address ? `(${w.address})` : ''}`,
												value: w.id,
											}))}
										/>
									</Form.Item>
								</Col>
							</Row>

							<Row gutter={16}>
								{/* Position */}
								<Col xs={24} sm={12}>
									<Form.Item
										label={<span style={{ fontWeight: 600 }}>Vị trí / Chức danh</span>}
										name="positionId" rules={[{ required: true, message: 'Chọn vị trí thuộc đơn vị đến' }]}
									>
										<Select
											allowClear
											showSearch
											placeholder="Chọn vị trí đảm nhiệm"
											loading={loadingPositions}
											optionFilterProp="label"
											options={positions.filter(p => p.orgUnitId === selectedUnitId).map((p) => ({
												label: p.title,
												value: p.id,
											}))}
										/>
									</Form.Item>
								</Col>

								{/* Manager */}
								<Col xs={24} sm={12}>
									<Form.Item
										label={<span style={{ fontWeight: 600 }}>Người quản lý trực tiếp</span>}
										name="managerId"
									>
										<Select
											allowClear
											showSearch
											placeholder="Chọn người quản lý"
											loading={loadingEmployees}
											optionFilterProp="label"
											options={employees
												.filter((e) => e.id !== selectedEmpId)
												.map((e) => ({
													label: `${e.fullName} (${e.code})`,
													value: e.id,
												}))}
										/>
									</Form.Item>
								</Col>
							</Row>

							<Row gutter={16}>
								{/* Type */}
								<Col xs={24} sm={12}>
									<Form.Item
										label={<span style={{ fontWeight: 600 }}>Hình thức điều động</span>}
										name="assignmentType"
										rules={[{ required: true, message: 'Vui lòng chọn hình thức' }]}
									>
										<Select
											options={ASSIGNMENT_TYPE_OPTIONS.map((opt) => ({
												label: opt.label,
												value: opt.value,
											}))}
										/>
									</Form.Item>
								</Col>

								{/* Effective Date */}
								<Col xs={24} sm={12}>
									<Form.Item
										label={<span style={{ fontWeight: 600 }}>Ngày bắt đầu hiệu lực</span>}
										name="effectiveFrom"
										rules={[{ required: true, message: 'Vui lòng chọn ngày hiệu lực' }]}
									>
										<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
									</Form.Item>
								</Col>
							</Row>

							{/* Reason */}
							<Form.Item label={<span style={{ fontWeight: 600 }}>Lý do / Quyết định điều động</span>} name="reason">
								<Input.TextArea
									rows={3}
									placeholder="VD: Điều động theo Quyết định số 45/QĐ-TCCB ngày 15/09/2026..."
									maxLength={500}
									showCount
								/>
							</Form.Item>

							<Form.Item style={{ marginTop: 12, marginBottom: 0 }}>
								<Button
									type="primary"
									htmlType="submit"
									size="large"
									loading={mutation.isPending}
									icon={<SwapOutlined />}
									style={{ width: '100%', height: 44, fontWeight: 700 }}
								>
									Xác nhận & Ban hành Quyết định Điều động
								</Button>
							</Form.Item>
						</Form>
					</Card>
				</Col>

				{/* Right Result / Preview */}
				<Col xs={24} lg={10}>
					<Card
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Biên Nhận & Trạng Thái Điều Động</span>}
						style={{ borderRadius: 14 }}
					>
						{result ? (
							<div>
								<Alert
									type="success"
									showIcon
									icon={<CheckCircleOutlined style={{ fontSize: 20 }} />}
									style={{ marginBottom: 20, borderRadius: 8 }}
									message="Ghi nhận điều động thành công"
									description="Event EmployeeAssignmentChanged đã được phát tán đến đồ thị Neo4j và IAM."
								/>
								<Descriptions column={1} bordered size="small" style={{ borderRadius: 8 }}>
									<Descriptions.Item label="Mã lệnh">{result.id.slice(0, 13)}...</Descriptions.Item>
									<Descriptions.Item label="Nhân viên">
										{employees.find((e) => e.id === result.employeeId)?.fullName || result.employeeId}
									</Descriptions.Item>
									<Descriptions.Item label="Đơn vị tiếp nhận">
										{orgUnits.find((u) => u.id === result.orgUnitId)?.name || result.orgUnitId}
									</Descriptions.Item>
									<Descriptions.Item label="Vị trí">
										{result.positionId
											? positions.find((p) => p.id === result.positionId)?.title || result.positionId
											: '—'}
									</Descriptions.Item>
									<Descriptions.Item label="Công trình">
										{result.workSiteId
											? workSites.find((w) => w.id === result.workSiteId)?.name || result.workSiteId
											: '—'}
									</Descriptions.Item>
									<Descriptions.Item label="Quản lý trực tiếp">
										{result.managerId
											? employees.find((e) => e.id === result.managerId)?.fullName || result.managerId
											: '—'}
									</Descriptions.Item>
									<Descriptions.Item label="Loại hình">
										<Tag color={result.assignmentType === 'PRIMARY' ? 'blue' : 'purple'}>
											{result.assignmentType}
										</Tag>
									</Descriptions.Item>
									<Descriptions.Item label="Ngày hiệu lực">
										{dayjs(result.effectiveFrom).format('DD/MM/YYYY')}
									</Descriptions.Item>
									<Descriptions.Item label="Lý do">
										{result.reason || '—'}
									</Descriptions.Item>
								</Descriptions>
							</div>
						) : (
							<div style={{ textAlign: 'center', padding: '60px 20px' }}>
								<div
									style={{
										width: 64,
										height: 64,
										borderRadius: '50%',
										background: COLORS.primary.light,
										color: COLORS.primary.main,
										display: 'inline-flex',
										alignItems: 'center',
										justifyContent: 'center',
										fontSize: 28,
										marginBottom: 16,
									}}
								>
									<SwapOutlined />
								</div>
								<Typography.Title level={5} style={{ margin: '0 0 6px' }}>
									Chưa có lệnh điều động nào
								</Typography.Title>
								<Typography.Paragraph type="secondary" style={{ fontSize: 13, maxWidth: 300, margin: '0 auto' }}>
									Chọn nhân viên và điền các thông tin đơn vị mới bên trái rồi nhấn xác nhận.
								</Typography.Paragraph>
							</div>
						)}
					</Card>
				</Col>
			</Row>
		</div>
	);
}
