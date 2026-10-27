/** Đường dẫn trang → tên bài hướng dẫn trong thư mục wiki/ (không có đuôi .md). */
export const WIKI_PAGE_OF_ROUTE: Record<string, string> = {
	'/': 'dashboard', '/chat': 'chat', '/posts': 'posts', '/blogs': 'blogs', '/blogs/review': 'blog-admin', '/blogs/mine': 'blog-admin', '/blogs/categories': 'blog-admin',
	'/account/security': 'account-security', '/account/permissions': 'account-permissions',
	'/organizations/tenants': 'tenants', '/organizations/structure': 'org-structure', '/organizations/worksites': 'work-sites',
	'/employees': 'employees', '/employees/positions': 'positions', '/employees/reassign': 'employee-reassign',
	'/contracts': 'contracts', '/attendance': 'attendance', '/punch': 'punch', '/roster': 'roster', '/team': 'team', '/groups': 'groups', '/events': 'events', '/leave': 'leave', '/workflow': 'workflow',
	'/policy': 'policy', '/documents': 'documents', '/payroll': 'payroll', '/payslips': 'my-payslips', '/salary': 'salary', '/reports': 'reports',
	'/integrations': 'integrations', '/files': 'files', '/catalog': 'catalog', '/iam/admin': 'iam-admin',
	'/audit': 'audit', '/audit/search': 'audit-search', '/admin/graph': 'graph-health', '/settings': 'settings',
};
