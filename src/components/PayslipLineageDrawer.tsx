import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Drawer, Skeleton, Tree, Typography } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { isAxiosError } from 'axios';
import dayjs from 'dayjs';
import { lineageApi } from '../api/operationsApi';
import { legalParameterLabel, lineageInputLabel, punchDirectionLabel, punchSourceLabel, requestKindLabel } from '../constants/labels';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import type { LineageNode, PayslipLine } from '../types/api';
import { QueryError } from './QueryError';

const text = (value: unknown) => (value == null ? '' : String(value));
const day = (iso: unknown) => dayjs(text(iso)).format('DD/MM/YYYY');
/** Các đầu vào (biến/hàm công thức) mà dòng lương lấy từ nút này, dạng "Lương cơ bản, Phụ cấp". */
const usedFor = (d: LineageNode['detail']) => (Array.isArray(d.variables) ? d.variables : []).map(v => lineageInputLabel(v)).join(', ');

/** Mô tả một nút nguồn gốc bằng tiếng Việt; không hiển thị mã kỹ thuật. */
function titleOf(node: LineageNode, line: PayslipLine): string {
	const d = node.detail;
	switch (node.kind) {
		case 'PayslipLine': return `Dòng lương: ${line.componentName}`;
		case 'FormulaVersion': return `Công thức (phiên bản ${text(d.version)}): ${text(d.formula)}`;
		case 'TimesheetSnapshot': return `Bảng công tháng ${text(d.month)}/${text(d.year)} đã chốt`;
		case 'DailyAttendance': return `Công ngày ${day(d.workDate)}${d.origin === 'DERIVED' ? ' · suy ra từ dữ liệu hiện có (tháng chốt trước khi ghi nhận nguồn)' : ''}`;
		case 'SalaryRecord': return `Hồ sơ lương hiệu lực từ ${day(d.effectiveFrom)} · dùng cho: ${usedFor(d)}`;
		case 'LegalParameter': return `Tham số pháp lý: ${legalParameterLabel(text(d.code))} (hiệu lực từ ${day(d.effectiveFrom)}) · dùng cho: ${usedFor(d)}`;
		case 'PunchLog': return `Log chấm công ${punchDirectionLabel(text(d.direction)).toLowerCase()} lúc ${dayjs(text(d.occurredAt)).format('HH:mm DD/MM')} · ${punchSourceLabel(text(d.source))}`;
		case 'Request': return `Đơn đã duyệt: ${requestKindLabel(text(d.kind))}`;
		case 'Roster': return `Lịch phân ca ngày ${day(d.workDate)}`;
		default: return node.kind;
	}
}

const toTree = (node: LineageNode, line: PayslipLine): DataNode => ({ key: `${node.kind}:${node.id}`, title: titleOf(node, line), children: node.children.map(c => toTree(c, line)) });

/**
 * "Vì sao?": dòng lương này đến từ công thức nào, bảng công đã chốt nào, ngày công nào và log chấm công/đơn nào.
 * Chỉ hiển thị nguồn gốc (khóa tham chiếu); số tiền của từng dòng lấy từ phiếu lương, không lưu trong đồ thị truy vết.
 */
export function PayslipLineageDrawer({ tenantId, line, mine, onClose }: { tenantId: string; line: PayslipLine; mine: boolean; onClose: () => void }) {
	const size = useResponsiveDrawerSize('wide');
	const lineage = useQuery({ queryKey: ['payslip-lineage', tenantId, line.id, mine], queryFn: () => lineageApi.ofLine(tenantId, line.id, mine), retry: false });
	return <Drawer open title={`Vì sao: ${line.componentName}`} onClose={onClose} size={size}>
		{lineage.isLoading ? <Skeleton active /> : lineage.error ? (isAxiosError(lineage.error) && lineage.error.response?.status === 404
			? <Alert type="info" showIcon title="Chưa có dữ liệu truy vết cho dòng này" description="Kỳ lương có thể được khóa trước khi ghi nhận nguồn gốc, hoặc dữ liệu truy vết đang được đồng bộ (thường vài giây). Vui lòng thử lại sau."
				action={<Button onClick={() => lineage.refetch()}>Thử lại</Button>} />
			: <QueryError error={lineage.error} retry={() => lineage.refetch()} />) : lineage.data && <>
			<Typography.Paragraph type="secondary">Nguồn gốc của dòng lương này: công thức đã dùng, hồ sơ lương và tham số pháp lý hiệu lực cuối kỳ, bảng công đã chốt và các ngày công, log chấm công, đơn đã duyệt tạo nên các giá trị đầu vào.</Typography.Paragraph>
			{lineage.data.tree.children.length === 0 && <Alert type="info" showIcon title="Chưa có dữ liệu truy vết cho dòng này" />}
			<Tree defaultExpandedKeys={[`PayslipLine:${lineage.data.tree.id}`]} treeData={[toTree(lineage.data.tree, line)]} selectable={false} />
		</>}
	</Drawer>;
}
