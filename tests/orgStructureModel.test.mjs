import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flattenOrgTree, headLabel } from '../src/pages/orgStructureModel.ts';

test('historical details follow the selected snapshot including parent and head', () => {
	const child = { id: 'child', name: 'Tên cũ', parentId: 'root', headEmployeeId: 'old-head', children: [] };
	const past = [{ id: 'root', children: [child] }];
	const current = [{ id: 'child', name: 'Tên mới', parentId: null, headEmployeeId: 'new-head', children: [] }];
	assert.equal(flattenOrgTree(past).find(n => n.id === 'child'), child);
	assert.equal(flattenOrgTree(current).find(n => n.id === 'child').headEmployeeId, 'new-head');
	assert.deepEqual(flattenOrgTree([]), []);
});

test('an assigned head outside visible employee scope is not shown as vacant', () => {
	assert.equal(headLabel(null, []), 'Chưa bổ nhiệm');
	assert.equal(headLabel('hidden', []), 'Mã nhân viên: hidden');
	assert.equal(headLabel('head', [{ id: 'head', fullName: 'Nguyễn An', code: 'NV01' }]), 'Nguyễn An (NV01)');
});
