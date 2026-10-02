import type { OrgUnitTreeNode } from '../types/api.ts';

// Chi tiết phải lấy từ cùng snapshot với cây, tránh trộn dữ liệu hôm nay vào lịch sử.
export function flattenOrgTree(nodes: OrgUnitTreeNode[]): OrgUnitTreeNode[] {
	return nodes.flatMap((node) => [node, ...flattenOrgTree(node.children)]);
}

export function headLabel(id: string | null, employees: { id: string; fullName: string; code: string }[]): string {
	if (!id) return 'Chưa bổ nhiệm';
	const employee = employees.find((item) => item.id === id);
	return employee ? `${employee.fullName} (${employee.code})` : `Mã nhân viên: ${id}`;
}
