import {
    CheckCircleOutlined,
    EditOutlined,
    StopOutlined,
    SwapOutlined,
} from '@ant-design/icons';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {
    Alert,
    App,
    Avatar,
    Button,
    Card,
    Col,
    DatePicker,
    Descriptions,
    Form,
    Input,
    Modal,
    Row,
    Select,
    Table,
    Tag,
    Typography,
} from 'antd';

import dayjs from 'dayjs';
import {useEffect, useState} from 'react';
import {useSearchParams} from 'react-router-dom';

import {assignmentsApi} from '../api/assignmentsApi';
import {employeeApi} from '../api/employeeApi';
import {getApiErrorMessage} from '../api/errors';
import {organizationApi} from '../api/organizationApi';
import {workSiteApi} from '../api/workSiteApi';
import {useAuth} from '../auth/AuthContext';
import {QueryError} from '../components/QueryError';
import {COLORS} from '../theme/colors';
import type {AssignmentType, EmployeeAssignmentResponse} from '../types/api';
import {PERMISSIONS} from '../constants/permissions';
import {PageHeader} from '../layout/PageHeader';

const ASSIGNMENT_TYPE_OPTIONS: { label: string; value: AssignmentType; desc: string }[] = [
    {
        label: 'Chính thức',
        value: 'PRIMARY',
        desc: 'Bổ nhiệm/chuyển công tác chính thức vào sơ đồ tổ chức',
    },
    {
        label: 'Biệt phái / Tạm thời',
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

interface AssignmentEditValues {
    orgUnitId: string;
    positionId: string;
    workSiteId?: string;
    managerId?: string;
    assignmentType: AssignmentType;
    reason?: string;
}

export function EmployeeReassignPage() {
    const {hasPermission} = useAuth();
    const client = useQueryClient();
    const {message} = App.useApp();
    const [searchParams] = useSearchParams();
    const [form] = Form.useForm<ReassignFormValues>();
    const [editForm] = Form.useForm<AssignmentEditValues>();
    const [cancelForm] = Form.useForm<{ reason: string }>();
    const selectedUnitId = Form.useWatch('orgUnitId', form);
    const editUnitId = Form.useWatch('orgUnitId', editForm);
    const selectedEmpId = Form.useWatch('employeeId', form);
    const [result, setResult] = useState<EmployeeAssignmentResponse | null>(null);
    const [editingAssignment, setEditingAssignment] = useState<EmployeeAssignmentResponse | null>(null);
    const [cancelingAssignment, setCancelingAssignment] = useState<EmployeeAssignmentResponse | null>(null);
    const [historyRange, setHistoryRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
    const canWrite = hasPermission(PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE);

    // Pre-fill employeeId from URL search param if present
    const initialEmployeeId = searchParams.get('employeeId');

    // Queries for dropdown selectors
    const {data: employees = [], isLoading: loadingEmployees} = useQuery({
        queryKey: ['employees'],
        queryFn: () => employeeApi.listEmployees(),
    });

    const {data: orgUnits = [], isLoading: loadingUnits} = useQuery({
        queryKey: ['orgUnits'],
        queryFn: () => organizationApi.listOrgUnits(),
    });

    const {data: workSites = [], isLoading: loadingSites} = useQuery({
        queryKey: ['workSites'],
        queryFn: () => workSiteApi.listWorkSites(),
    });

    const positions = useQuery({
        queryKey: ['positions', selectedUnitId],
        queryFn: () => employeeApi.listPositions(selectedUnitId),
        enabled: !!selectedUnitId,
    });

    const editPositions = useQuery({
        queryKey: ['positions', 'assignment-edit', editUnitId],
        queryFn: () => employeeApi.listPositions(editUnitId),
        enabled: !!editingAssignment && !!editUnitId,
    });

    const history = useQuery({
        queryKey: ['assignment-history', selectedEmpId, historyRange?.[0]?.format('YYYY-MM-DD'), historyRange?.[1]?.format('YYYY-MM-DD')],
        queryFn: () => assignmentsApi.history(selectedEmpId!, {
            from: historyRange?.[0]?.format('YYYY-MM-DD'),
            to: historyRange?.[1]?.format('YYYY-MM-DD'),
        }),
        enabled: !!selectedEmpId && hasPermission(PERMISSIONS.EMPLOYEE_ASSIGNMENT_READ),
    });

    useEffect(() => {
        if (initialEmployeeId) {
            form.setFieldValue('employeeId', initialEmployeeId);
        }
    }, [initialEmployeeId, form]);

    const selectedEmployee = employees.find((e) => e.id === selectedEmpId);
    const resultForSelection = result?.employeeId === selectedEmpId ? result : null;

    const mutation = useMutation({
        mutationFn: ({employeeId, ...payload}: ReassignFormValues) =>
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
            client.invalidateQueries({queryKey: ['employees']});
            client.invalidateQueries({queryKey: ['staffing']});
            client.invalidateQueries({queryKey: ['assignment-history', data.employeeId]});
            setResult(data);
            message.success('Điều động nhân sự thành công!');
        },
        onError: (error) => {
            message.error(getApiErrorMessage(error, 'Điều động thất bại'));
        },
    });

    const refreshAssignmentViews = (employeeId: string) => {
        client.invalidateQueries({queryKey: ['assignment-history', employeeId]});
        client.invalidateQueries({queryKey: ['employees']});
        client.invalidateQueries({queryKey: ['staffing']});
    };

    const correctMutation = useMutation({
        mutationFn: (values: AssignmentEditValues) => assignmentsApi.correct(selectedEmpId!, editingAssignment!.id, {
            orgUnitId: values.orgUnitId,
            positionId: values.positionId,
            workSiteId: values.workSiteId || null,
            managerId: values.managerId || null,
            assignmentType: values.assignmentType,
            reason: values.reason || null,
        }),
        onSuccess: (updated) => {
            refreshAssignmentViews(updated.employeeId);
            setEditingAssignment(null);
            message.success('Đã lưu nội dung điều động; lịch sử kiểm toán được giữ nguyên.');
        },
        onError: (error) => message.error(getApiErrorMessage(error, 'Không thể sửa điều động')),
    });

    const cancelMutation = useMutation({
        mutationFn: ({assignment, reason}: {assignment: EmployeeAssignmentResponse; reason: string}) =>
            assignmentsApi.cancel(selectedEmpId!, assignment.id, reason),
        onSuccess: (canceled) => {
            refreshAssignmentViews(canceled.employeeId);
            setCancelingAssignment(null);
            cancelForm.resetFields();
            message.success('Đã hủy lệnh điều động; lịch sử vẫn được lưu.');
        },
        onError: (error) => message.error(getApiErrorMessage(error, 'Không thể hủy điều động')),
    });

    const openEdit = (assignment: EmployeeAssignmentResponse) => {
        setEditingAssignment(assignment);
        editForm.setFieldsValue({
            orgUnitId: assignment.orgUnitId,
            positionId: assignment.positionId ?? undefined,
            workSiteId: assignment.workSiteId ?? undefined,
            managerId: assignment.managerId ?? undefined,
            assignmentType: assignment.assignmentType,
            reason: assignment.reason ?? undefined,
        });
    };

    return (
        <div style={{display: 'flex', flexDirection: 'column', gap: 20}}>
            <PageHeader title="Điều động Công tác"
                        description="Luân chuyển vị trí, đơn vị trực thuộc, địa bàn công trình và quản lý trực tiếp."/>

            <Row gutter={[20, 20]}>
                {/* Left Form */}
                <Col xs={24} lg={14}>
                    <Card
                        title={<span style={{fontWeight: 700, fontSize: 16}}>Phiếu Thông Tin Điều Động</span>}
                        style={{borderRadius: COLORS.radius.lg}}
                    >
                        {!canWrite && (
                            <Alert
                                type="warning"
                                showIcon
                                style={{marginBottom: 20, borderRadius: COLORS.radius.sm}}
                                message="Cảnh báo quyền hạn"
                                description="Bạn chưa được phép điều động nhân sự. Liên hệ HR công ty nếu cần quyền này."
                            />
                        )}

                        <Form<ReassignFormValues>
                            onValuesChange={(changed) => {
                                if ('orgUnitId' in changed || 'employeeId' in changed) form.setFieldValue('positionId', undefined);
                                if ('employeeId' in changed) form.setFieldsValue({
                                    orgUnitId: undefined,
                                    workSiteId: undefined,
                                    managerId: undefined
                                });
                                if ('employeeId' in changed) setResult(null);
                            }}
                            form={form}
                            layout="vertical"
                            initialValues={{
                                assignmentType: 'PRIMARY',
                                effectiveFrom: dayjs(),
                            }}
                            onFinish={(values) => mutation.mutate(values)}
                            disabled={mutation.isPending || !canWrite}
                        >
                            {/* Select Employee */}
                            <Form.Item
                                label={<span style={{fontWeight: 600}}>Nhân viên cần điều động</span>}
                                name="employeeId"
                                rules={[{required: true, message: 'Vui lòng chọn nhân viên'}]}
                            >
                                <Select
                                    showSearch
                                    placeholder="Tìm theo tên, mã NV, số điện thoại…"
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
                                        borderRadius: COLORS.radius.sm,
                                        background: COLORS.bg.app,
                                        border: `1px solid ${COLORS.border.default}`,
                                        marginBottom: 20,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 12,
                                    }}
                                >
                                    <Avatar size={40} style={{backgroundColor: COLORS.primary.main}}>
                                        {selectedEmployee.fullName.charAt(0)}
                                    </Avatar>
                                    <div style={{flex: 1}}>
                                        <div style={{fontWeight: 700, color: COLORS.text.main}}>
                                            {selectedEmployee.fullName} <Tag color="success" style={{
                                            color: COLORS.emerald.dark,
                                            background: COLORS.emerald.light,
                                            borderColor: COLORS.emerald.border
                                        }}>{selectedEmployee.code}</Tag>
                                        </div>
                                        <div style={{fontSize: 12, color: COLORS.text.secondary}}>
                                            Email: {selectedEmployee.email || '—'} |
                                            SĐT: {selectedEmployee.phone || '—'}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <Row gutter={16}>
                                {/* Org Unit */}
                                <Col xs={24} sm={12}>
                                    <Form.Item
                                        label={<span style={{fontWeight: 600}}>Đơn vị / Phòng ban tiếp nhận</span>}
                                        name="orgUnitId"
                                        rules={[{required: true, message: 'Vui lòng chọn đơn vị tổ chức'}]}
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
                                        label={<span style={{fontWeight: 600}}>Địa điểm / Công trình</span>}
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
                                    <QueryError error={positions.error} retry={() => positions.refetch()}/>
                                    <Form.Item
                                        label={<span style={{fontWeight: 600}}>Vị trí / Chức danh</span>}
                                        name="positionId"
                                        rules={[{required: true, message: 'Chọn vị trí thuộc đơn vị đến'}]}
                                    >
                                        <Select
                                            allowClear
                                            showSearch
                                            placeholder={selectedUnitId ? 'Chọn vị trí đảm nhiệm' : 'Chọn đơn vị trước'}
                                            loading={positions.isFetching}
                                            disabled={!selectedUnitId}
                                            optionFilterProp="label"
                                            options={(positions.data ?? []).map((p) => ({
                                                label: p.title,
                                                value: p.id,
                                            }))}
                                        />
                                    </Form.Item>
                                </Col>

                                {/* Manager */}
                                <Col xs={24} sm={12}>
                                    <Form.Item
                                        label={<span style={{fontWeight: 600}}>Người quản lý trực tiếp</span>}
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
                                        label={<span style={{fontWeight: 600}}>Hình thức điều động</span>}
                                        name="assignmentType"
                                        rules={[{required: true, message: 'Vui lòng chọn hình thức'}]}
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
                                        label={<span style={{fontWeight: 600}}>Ngày bắt đầu hiệu lực</span>}
                                        name="effectiveFrom"
                                        rules={[{required: true, message: 'Vui lòng chọn ngày hiệu lực'}]}
                                        extra="Có thể chọn ngày hôm nay hoặc ngày trong quá khứ để ghi nhận hồ sơ hoàn tất sau ngày điều động."
                                    >
                                        <DatePicker style={{width: '100%'}} format="DD/MM/YYYY"/>
                                    </Form.Item>
                                </Col>
                            </Row>

                            {/* Reason */}
                            <Form.Item label={<span style={{fontWeight: 600}}>Lý do / Quyết định điều động</span>}
                                       name="reason">
                                <Input.TextArea
                                    rows={3}
                                    placeholder="VD: Điều động theo Quyết định số 45/QĐ-TCCB ngày 15/09/2026…"
                                    maxLength={500}
                                    showCount
                                />
                            </Form.Item>

                            <Form.Item style={{marginTop: 12, marginBottom: 0}}>
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    size="large"
                                    loading={mutation.isPending}
                                    icon={<SwapOutlined/>}
                                    style={{width: '100%', height: 44, fontWeight: 700}}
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
                        title={<span style={{fontWeight: 700, fontSize: 16}}>Biên Nhận & Trạng Thái Điều Động</span>}
                        style={{borderRadius: COLORS.radius.lg}}
                    >
                        {resultForSelection ? (
                            <div>
                                <Alert
                                    type="success"
                                    showIcon
                                    icon={<CheckCircleOutlined style={{fontSize: 20}}/>}
                                    style={{marginBottom: 20, borderRadius: COLORS.radius.sm}}
                                    message="Ghi nhận điều động thành công"
                                    description={`${employees.find((e) => e.id === resultForSelection.employeeId)?.fullName ?? 'Nhân viên'} chuyển sang ${orgUnits.find((u) => u.id === resultForSelection.orgUnitId)?.name ?? 'đơn vị mới'}${resultForSelection.effectiveFrom ? ` từ ${dayjs(resultForSelection.effectiveFrom).format('DD/MM/YYYY')}` : ''}.`}
                                />
                                <Descriptions column={1} bordered size="small" style={{borderRadius: COLORS.radius.sm}}>
                                    <Descriptions.Item label="Nhân viên">
                                        {employees.find((e) => e.id === resultForSelection.employeeId)?.fullName || '—'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label="Đơn vị tiếp nhận">
                                        {orgUnits.find((u) => u.id === resultForSelection.orgUnitId)?.name || '—'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label="Vị trí">
                                        {resultForSelection.positionId
                                            ? (positions.data ?? []).find((p) => p.id === resultForSelection.positionId)?.title || '—'
                                            : '—'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label="Công trình">
                                        {resultForSelection.workSiteId
                                            ? workSites.find((w) => w.id === resultForSelection.workSiteId)?.name || '—'
                                            : '—'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label="Quản lý trực tiếp">
                                        {resultForSelection.managerId
                                            ? employees.find((e) => e.id === resultForSelection.managerId)?.fullName || '—'
                                            : '—'}
                                    </Descriptions.Item>
                                    <Descriptions.Item label="Loại hình">
                                        <Tag color={resultForSelection.assignmentType === 'PRIMARY' ? 'blue' : 'purple'}>
                                            {resultForSelection.assignmentType === 'PRIMARY' ? 'Chính thức' : 'Biệt phái / Tạm thời'}
                                        </Tag>
                                    </Descriptions.Item>
                                    <Descriptions.Item label="Ngày hiệu lực">
                                        {dayjs(resultForSelection.effectiveFrom).format('DD/MM/YYYY')}
                                    </Descriptions.Item>
                                    <Descriptions.Item label="Lý do">
                                        {resultForSelection.reason || '—'}
                                    </Descriptions.Item>
                                </Descriptions>
                            </div>
                        ) : !selectedEmpId ? (
                            <div style={{textAlign: 'center', padding: '60px 20px'}}>
                                <div
                                    style={{
                                        width: 64,
                                        height: 64,
                                        borderRadius: '50%',
                                        background: COLORS.primary.light,
                                        color: COLORS.primary.text,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: 28,
                                        marginBottom: 16,
                                    }}
                                >
                                    <SwapOutlined/>
                                </div>
                                <Typography.Title level={5} style={{margin: '0 0 6px'}}>
                                    Chọn nhân viên để xem lịch sử
                                </Typography.Title>
                                <Typography.Paragraph type="secondary"
                                                      style={{fontSize: 13, maxWidth: 300, margin: '0 auto'}}>
                                    Lịch sử điều động sẽ hiển thị tại đây.
                                </Typography.Paragraph>
                            </div>
                        ) : null}
                        {selectedEmpId && !hasPermission(PERMISSIONS.EMPLOYEE_ASSIGNMENT_READ) ? (
                            <Alert type="info" showIcon title="Bạn chưa có quyền xem lịch sử điều động." />
                        ) : selectedEmpId ? (
                            <>
                                    <Typography.Title level={5} style={{margin: resultForSelection ? '24px 0 12px' : '0 0 12px'}}>
                                    Lịch sử điều động
                                </Typography.Title>
                                <DatePicker.RangePicker
                                    aria-label="Lọc lịch sử theo khoảng ngày"
                                    value={historyRange}
                                    onChange={setHistoryRange}
                                    format="DD/MM/YYYY"
                                    placeholder={['Từ ngày', 'Đến ngày']}
                                    style={{marginBottom: 12}}
                                />
                                <QueryError error={history.error} retry={() => history.refetch()} />
                                <Table<EmployeeAssignmentResponse>
                                    rowKey="id"
                                    size="small"
                                    loading={history.isLoading}
                                    dataSource={history.data ?? []}
                                    pagination={{pageSize: 5, hideOnSinglePage: true}}
                                    scroll={{x: 'max-content'}}
                                    locale={{emptyText: 'Nhân viên chưa có lịch sử điều động'}}
                                    columns={[
                                        {
                                            title: 'Thời gian',
                                            render: (_, assignment) => (
                                                <div>
                                                    <div>{dayjs(assignment.effectiveFrom).format('DD/MM/YYYY')} – {assignment.effectiveTo ? dayjs(assignment.effectiveTo).subtract(1, 'day').format('DD/MM/YYYY') : 'Hiện tại'}</div>
                                                    {assignment.status === 'CANCELED' && (
                                                        <div style={{marginTop: 4}}>
                                                            <Tag color="error">Đã hủy</Tag>
                                                            {assignment.canceledAt && <Typography.Text type="secondary">{dayjs(assignment.canceledAt).format('DD/MM/YYYY HH:mm')}</Typography.Text>}
                                                        </div>
                                                    )}
                                                </div>
                                            ),
                                        },
                                        {
                                            title: 'Đơn vị',
                                            dataIndex: 'orgUnitId',
                                            render: (id: string) => orgUnits.find(unit => unit.id === id)?.name ?? '—',
                                        },
                                        {
                                            title: 'Công trình',
                                            dataIndex: 'workSiteId',
                                            render: (id: string | null) => id ? workSites.find(site => site.id === id)?.name ?? '—' : '—',
                                        },
                                        {
                                            title: 'Loại hình',
                                            dataIndex: 'assignmentType',
                                            render: (type: string) => type === 'PRIMARY' ? 'Chính thức' : type === 'TEMPORARY_TRANSFER' ? 'Biệt phái / Tạm thời' : '—',
                                        },
                                        {
                                            title: 'Lý do',
                                            render: (_, assignment) => assignment.status === 'CANCELED'
                                                ? assignment.cancellationReason || '—'
                                                : assignment.reason || '—',
                                        },
                                        ...(canWrite ? [{
                                            title: 'Thao tác',
                                            render: (_: unknown, assignment: EmployeeAssignmentResponse) => assignment.status === 'CANCELED' ? '—' : (
                                                <div style={{display: 'flex', gap: 4}}>
                                                    <Button type="link" size="small" icon={<EditOutlined/>} onClick={() => openEdit(assignment)}>Sửa</Button>
                                                    <Button type="link" size="small" danger icon={<StopOutlined/>} onClick={() => {
                                                        cancelForm.resetFields();
                                                        setCancelingAssignment(assignment);
                                                    }}>Hủy</Button>
                                                </div>
                                            ),
                                        }] : []),
                                    ]}
                                />
                                <Modal
                                    title="Sửa lệnh điều động"
                                    open={!!editingAssignment}
                                    onCancel={() => setEditingAssignment(null)}
                                    onOk={() => editForm.submit()}
                                    okText="Lưu chỉnh sửa"
                                    cancelText="Đóng"
                                    confirmLoading={correctMutation.isPending}
                                    destroyOnClose
                                >
                                    <Typography.Paragraph type="secondary">
                                        Ngày hiệu lực không thể sửa tại đây để bảo toàn các mốc của timeline. Ngày bắt đầu: {editingAssignment ? dayjs(editingAssignment.effectiveFrom).format('DD/MM/YYYY') : '—'}.
                                    </Typography.Paragraph>
                                    <Form<AssignmentEditValues>
                                        form={editForm}
                                        layout="vertical"
                                        onFinish={(values) => correctMutation.mutate(values)}
                                        onValuesChange={(changed) => {
                                            if ('orgUnitId' in changed) editForm.setFieldValue('positionId', undefined);
                                        }}
                                    >
                                        <Form.Item label="Đơn vị / Phòng ban" name="orgUnitId" rules={[{required: true, message: 'Vui lòng chọn đơn vị'}]}>
                                            <Select
                                                showSearch
                                                optionFilterProp="label"
                                                options={orgUnits.filter((unit) => unit.tenantId === selectedEmployee?.tenantId).map((unit) => ({label: unit.name, value: unit.id}))}
                                            />
                                        </Form.Item>
                                        <Form.Item label="Vị trí / Chức danh" name="positionId" rules={[{required: true, message: 'Vui lòng chọn vị trí'}]}>
                                            <Select
                                                showSearch
                                                loading={editPositions.isFetching}
                                                disabled={!editUnitId}
                                                optionFilterProp="label"
                                                options={(editPositions.data ?? []).map((position) => ({label: position.title, value: position.id}))}
                                            />
                                        </Form.Item>
                                        <Form.Item label="Công trình" name="workSiteId">
                                            <Select allowClear options={workSites.filter((site) => site.tenantId === selectedEmployee?.tenantId && site.status === 'ACTIVE').map((site) => ({label: site.name, value: site.id}))}/>
                                        </Form.Item>
                                        <Form.Item label="Người quản lý trực tiếp" name="managerId">
                                            <Select allowClear showSearch optionFilterProp="label" options={employees.filter((employee) => employee.id !== selectedEmpId).map((employee) => ({label: `${employee.fullName} (${employee.code})`, value: employee.id}))}/>
                                        </Form.Item>
                                        <Form.Item label="Hình thức điều động" name="assignmentType" rules={[{required: true}]}>
                                            <Select options={ASSIGNMENT_TYPE_OPTIONS.map((option) => ({label: option.label, value: option.value}))}/>
                                        </Form.Item>
                                        <Form.Item label="Lý do / Quyết định điều động" name="reason">
                                            <Input.TextArea maxLength={500} showCount rows={3}/>
                                        </Form.Item>
                                    </Form>
                                </Modal>
                                <Modal
                                    title="Hủy lệnh điều động"
                                    open={!!cancelingAssignment}
                                    onCancel={() => setCancelingAssignment(null)}
                                    onOk={() => cancelForm.submit()}
                                    okText="Xác nhận hủy"
                                    cancelText="Không hủy"
                                    okButtonProps={{danger: true}}
                                    confirmLoading={cancelMutation.isPending}
                                    destroyOnClose
                                >
                                    <Alert
                                        type="warning"
                                        showIcon
                                        style={{marginBottom: 16}}
                                        message="Lệnh không bị xóa"
                                        description="Lệnh sẽ được đánh dấu đã hủy và giữ trong lịch sử. Nếu có dòng công tác liền trước, thời hạn của dòng đó sẽ được khôi phục."
                                    />
                                    <Form
                                        form={cancelForm}
                                        layout="vertical"
                                        onFinish={({reason}: {reason: string}) => cancelingAssignment && cancelMutation.mutate({assignment: cancelingAssignment, reason})}
                                    >
                                        <Form.Item label="Lý do hủy" name="reason" rules={[{required: true, whitespace: true, message: 'Vui lòng nhập lý do hủy'}, {max: 500, message: 'Tối đa 500 ký tự'}]}>
                                            <Input.TextArea maxLength={500} showCount rows={3}/>
                                        </Form.Item>
                                    </Form>
                                </Modal>
                            </>
                        ) : null}
                    </Card>
                </Col>
            </Row>
        </div>
    );
}
