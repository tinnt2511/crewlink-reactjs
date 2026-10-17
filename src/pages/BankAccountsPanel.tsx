import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Checkbox, Col, Descriptions, Flex, Form, Input, Modal, Popconfirm, Row, Space, Table, Tag, Tooltip, Typography } from 'antd';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import type { BankAccountResponse, CreateBankAccountRequest, UpdateBankAccountRequest } from '../types/api';
import { PERMISSIONS } from '../constants/permissions';

interface BankAccountValues {
	bankName: string;
	bankCode?: string;
	branchName?: string;
	accountHolderName: string;
	accountNumber?: string;
	primary?: boolean;
}

function BankAccountEditor({ employeeId, employeeName, editing, onClose }: {
	employeeId: string; employeeName: string; editing: BankAccountResponse | null; onClose: () => void;
}) {
	const [form] = Form.useForm<BankAccountValues>();
	const client = useQueryClient();
	const { message } = App.useApp();
	const save = useMutation({
		gcTime: 0,
		mutationFn: (values: BankAccountValues) => {
			const body = {
				bankName: values.bankName.trim(), bankCode: values.bankCode?.trim() || null,
				branchName: values.branchName?.trim() || null,
				accountHolderName: values.accountHolderName.trim(),
			};
			if (editing) {
				const update: UpdateBankAccountRequest = { ...body, accountNumber: values.accountNumber || null };
				return employeeApi.updateBankAccount(employeeId, editing.id, update);
			}
			const create: CreateBankAccountRequest = { ...body, accountNumber: values.accountNumber!, primary: values.primary ?? false };
			return employeeApi.createBankAccount(employeeId, create);
		},
		onSuccess: () => {
			client.invalidateQueries({ queryKey: ['bank-accounts', employeeId] });
			client.removeQueries({ queryKey: ['bank-account-detail', employeeId] });
			message.success('Đã lưu tài khoản ngân hàng'); onClose();
		},
		onError: error => message.error(getApiErrorMessage(error)),
	});
	return <Modal open centered width={720} title={editing ? 'Sửa tài khoản ngân hàng' : 'Thêm tài khoản ngân hàng'}
		onCancel={() => !save.isPending && onClose()} onOk={() => form.submit()}
		confirmLoading={save.isPending} cancelButtonProps={{ disabled: save.isPending }}>
		<Form form={form} layout="vertical" disabled={save.isPending} onFinish={values => save.mutate(values)}
			initialValues={editing ? { ...editing, accountNumber: undefined } : { accountHolderName: employeeName }}>
			<Row gutter={16}>
				<Col xs={24} sm={12}><Form.Item name="bankName" label="Tên ngân hàng" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="bankCode" label="Mã ngân hàng"><Input maxLength={20} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="branchName" label="Chi nhánh"><Input maxLength={255} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="accountHolderName" label="Tên chủ tài khoản" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item></Col>
				<Col span={24}><Form.Item name="accountNumber" label="Số tài khoản" extra={editing ? 'Để trống để giữ số đã lưu.' : '4–34 ký tự chữ hoặc số; giữ nguyên số 0 ở đầu.'}
					rules={[{ required: !editing, message: 'Vui lòng nhập số tài khoản' }, { pattern: /^[A-Za-z0-9]{4,34}$/, message: 'Nhập 4–34 ký tự chữ hoặc số' }]}>
					<Input.Password autoComplete="new-password" maxLength={34} />
				</Form.Item></Col>
				{!editing && <Col span={24}><Form.Item name="primary" valuePropName="checked"><Checkbox>Đặt làm tài khoản nhận lương chính</Checkbox></Form.Item></Col>}
			</Row>
		</Form>
	</Modal>;
}

function BankAccountDetail({ employeeId, id, onClose }: { employeeId: string; id: string; onClose: () => void }) {
	const query = useQuery({ queryKey: ['bank-account-detail', employeeId, id],
		queryFn: () => employeeApi.getBankAccount(employeeId, id), gcTime: 0, retry: false });
	return <Modal open title="Thông tin tài khoản ngân hàng" footer={null} onCancel={onClose}>
		<QueryError error={query.error} retry={() => query.refetch()} />
		{query.data && <Descriptions column={1} items={[
			{ key: 'bank', label: 'Ngân hàng', children: query.data.bankName },
			{ key: 'code', label: 'Mã ngân hàng', children: query.data.bankCode || '—' },
			{ key: 'branch', label: 'Chi nhánh', children: query.data.branchName || '—' },
			{ key: 'holder', label: 'Chủ tài khoản', children: query.data.accountHolderName },
			{ key: 'number', label: 'Số tài khoản', children: <Input.Password aria-label="Số tài khoản" value={query.data.accountNumber} readOnly autoComplete="off" /> },
			{ key: 'primary', label: 'Nhận lương chính', children: query.data.primary ? 'Có' : 'Không' },
		]} />}
	</Modal>;
}

export function BankAccountsPanel({ employeeId, employeeName }: { employeeId: string; employeeName: string }) {
	const { hasPermission } = useAuth();
	const canWrite = hasPermission(PERMISSIONS.EMPLOYEE_BANK_ACCOUNT_WRITE);
	const { message } = App.useApp();
	const client = useQueryClient();
	const [editing, setEditing] = useState<BankAccountResponse | null>();
	const [detailId, setDetailId] = useState<string>();
	const query = useQuery({ queryKey: ['bank-accounts', employeeId], queryFn: () => employeeApi.listBankAccounts(employeeId), gcTime: 0, retry: false });
	const refresh = () => client.invalidateQueries({ queryKey: ['bank-accounts', employeeId] });
	const makePrimary = useMutation({ mutationFn: (id: string) => employeeApi.makePrimaryBankAccount(employeeId, id),
		onSuccess: () => { refresh(); message.success('Đã đổi tài khoản nhận lương chính'); },
		onError: error => message.error(getApiErrorMessage(error)),
	});
	const remove = useMutation({ mutationFn: (id: string) => employeeApi.archiveBankAccount(employeeId, id),
		onSuccess: () => { refresh(); message.success('Đã hủy tài khoản ngân hàng'); },
		onError: error => message.error(getApiErrorMessage(error)),
	});
	const accounts = query.data ?? [];
	return <section style={{ marginTop: 24 }}>
		<Flex align="center" justify="space-between" wrap gap={12} style={{ marginBottom: 12 }}>
			<Typography.Title level={5} style={{ margin: 0, color: COLORS.text.main }}>Tài khoản ngân hàng</Typography.Title>
			{canWrite && <Button type="primary" onClick={() => setEditing(null)}>Thêm</Button>}
		</Flex>
		<QueryError error={query.error} retry={() => query.refetch()} />
		<Table<BankAccountResponse> rowKey="id" size="small" dataSource={accounts} loading={query.isPending}
			scroll={{ x: 'max-content' }} pagination={false} columns={[
				{ title: 'Ngân hàng', dataIndex: 'bankName' },
				{ title: 'Số tài khoản', dataIndex: 'accountNumber' },
				{ title: 'Nhận lương', render: (_, row) => row.primary ? <Tag color="success">Chính</Tag> : '—' },
				{ title: 'Thao tác', render: (_, row) => <Space wrap>
					<Button size="small" onClick={() => setDetailId(row.id)}>Chi tiết</Button>
					{canWrite && <>
						<Button size="small" onClick={() => setEditing(row)}>Sửa</Button>
						{!row.primary && <Popconfirm title="Đổi tài khoản nhận lương chính?" onConfirm={() => makePrimary.mutate(row.id)}>
							<Button size="small" disabled={makePrimary.isPending}>Đặt làm chính</Button>
						</Popconfirm>}
						<Tooltip title={row.primary && accounts.length > 1 ? 'Chọn tài khoản khác làm chính trước khi hủy' : undefined}>
							<span><Popconfirm title="Hủy tài khoản ngân hàng?" description="Hồ sơ vẫn được giữ để đối soát chi lương."
								onConfirm={() => remove.mutate(row.id)}><Button size="small" danger disabled={remove.isPending || (row.primary && accounts.length > 1)}>Hủy</Button></Popconfirm></span>
						</Tooltip>
					</>}
				</Space> },
			]} />
		{editing !== undefined && <BankAccountEditor employeeId={employeeId} employeeName={employeeName} editing={editing} onClose={() => setEditing(undefined)} />}
		{detailId && <BankAccountDetail employeeId={employeeId} id={detailId} onClose={() => setDetailId(undefined)} />}
	</section>;
}
