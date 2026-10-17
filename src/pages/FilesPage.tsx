import { Alert, Button, Flex, Form, Input, Select, Space, Typography, message } from 'antd';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { storageApi, type StoredFile } from '../api/operationsApi';
import { useAuth } from '../auth/AuthContext';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';
import { fileKindLabel, toOptions } from '../constants/labels';

/** Backend nhận mã module viết hoa và chỉ module đã đăng ký chính sách tệp mới gắn được; hiện mới có hợp đồng. */
const OWNER_MODULES = [{ value: 'CONTRACT', label: 'Hợp đồng' }];

export function FilesPage() {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [file, setFile] = useState<File>();
	const [stored, setStored] = useState<StoredFile>();
	const [fileId, setFileId] = useState('');
	const [busy, setBusy] = useState(false);
	const [binding, setBinding] = useState({ ownerModule: 'CONTRACT', ownerRecordId: '' });
	async function open(id: string) { try { window.open(await storageApi.signedUrl(id), '_blank', 'noopener,noreferrer'); } catch (error) { message.error(getApiErrorMessage(error)); } }
	async function upload(values: { category: string; accessType: string }) { if (!file || !tenantId) return; setBusy(true); try { const result = await storageApi.upload(tenantId, file, values.category, values.accessType); setStored(result); setFileId(result.id); message.success('Đã tải tệp lên'); } catch (error) { message.error(getApiErrorMessage(error)); } finally { setBusy(false); } }
	async function bindFile() { if (!tenantId || !fileId || !binding.ownerRecordId) return; try { await storageApi.bind(fileId, { tenantId, ...binding }); message.success('Đã gắn tệp vào hồ sơ'); } catch (error) { message.error(getApiErrorMessage(error)); } }
	return <><OperationHeader eyebrow="TÀI LIỆU" title="Kho tệp" description="Tải tệp lên theo công ty và mở tệp được phân quyền bằng liên kết có thời hạn." /><div style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} /></div><Space orientation="vertical" size="large" style={{ width: '100%' }}>
		{hasPermission(PERMISSIONS.STORAGE_WRITE) && <OperationCard title="Tải tệp lên"><Form layout="vertical" onFinish={upload}><Form.Item label="Tệp"><Input type="file" onChange={e => setFile(e.target.files?.[0])} /></Form.Item><Flex gap={12} wrap><Form.Item name="category" label="Danh mục" initialValue="DOCUMENT" rules={[{ required: true }]}><Select style={{ minWidth: 180 }} options={toOptions(['AVATAR', 'DOCUMENT', 'CONTRACT', 'MEDIA_IMAGE', 'MEDIA_VIDEO'], fileKindLabel)} /></Form.Item><Form.Item name="accessType" label="Quyền truy cập" initialValue="PRIVATE_SIGNED" rules={[{ required: true }]}><Select style={{ minWidth: 180 }} options={[{ value: 'PRIVATE_SIGNED', label: 'Liên kết bảo mật' }, { value: 'PROTECTED', label: 'Đã đăng nhập' }, { value: 'PUBLIC_READ', label: 'Công khai' }]} /></Form.Item></Flex><Button type="primary" htmlType="submit" disabled={!tenantId || !file} loading={busy}>Tải lên</Button></Form>{stored && <Alert style={{ marginTop: 16 }} type="success" title={`Đã lưu: ${stored.filename}`} description={<Typography.Text copyable>{stored.id}</Typography.Text>} />}</OperationCard>}
		<OperationCard title="Mở tệp theo mã"><Flex gap={12} wrap><Input aria-label="Mã tệp" placeholder="UUID tệp" value={fileId} onChange={e => setFileId(e.target.value)} style={{ maxWidth: 420 }} /><Button onClick={() => open(fileId)} disabled={!fileId}>Mở tệp</Button></Flex><Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>Kho tệp hiện tra cứu theo mã; API chưa cung cấp danh sách tệp.</Typography.Paragraph></OperationCard>
		{hasPermission(PERMISSIONS.STORAGE_WRITE) && <OperationCard title="Gắn tệp vào hồ sơ"><Flex gap={12} wrap><Select value={binding.ownerModule} onChange={ownerModule => setBinding(v => ({ ...v, ownerModule }))} options={OWNER_MODULES} /><Input placeholder="UUID hồ sơ" value={binding.ownerRecordId} onChange={e => setBinding(v => ({ ...v, ownerRecordId: e.target.value }))} style={{ maxWidth: 360 }} /><Button type="primary" onClick={bindFile} disabled={!tenantId || !fileId || !binding.ownerRecordId}>Gắn tệp</Button></Flex></OperationCard>}
	</Space></>;
}
