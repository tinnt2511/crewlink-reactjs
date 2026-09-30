import { Alert, Button } from 'antd';
import { getApiErrorMessage } from '../api/errors';

export function QueryError({ error, retry }: { error: unknown; retry?: () => void }) {
	return error ? <Alert type="error" showIcon title={getApiErrorMessage(error)}
		action={retry && <Button onClick={retry}>Thử lại</Button>} style={{ marginBottom: 16 }} /> : null;
}
