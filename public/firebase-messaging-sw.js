// Service worker nhận thông báo đẩy (Firebase Cloud Messaging) khi không có tab CrewLink nào đang hiển thị.
// Phải nằm ở gốc web (/firebase-messaging-sw.js). Cấu hình Firebase (công khai) được truyền qua query string
// lúc đăng ký (src/lib/webPush.ts) vì Firebase cần khởi tạo ngay khi service worker chạy.
// Phiên bản phải trùng gói `firebase` trong package.json.

// Đăng ký TRƯỚC khi nạp Firebase: SDK cũng nghe notificationclick và chặn các listener đăng ký sau nó.
self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {};
  // Thông báo do SDK tự hiện mang payload trong data.FCM_MSG; thông báo tự hiện bên dưới để path ở data.path.
  const payload = data.FCM_MSG || {};
  const path = (payload.data && payload.data.path) || data.path || '/';
  if (typeof path !== 'string' || !path.startsWith('/')) return;
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const tab = windows.find((w) => new URL(w.url).origin === self.location.origin);
    if (tab) {
      await tab.focus();
      // Tab chưa chắc do service worker này điều khiển nên không dùng tab.navigate(); để React Router tự chuyển trang.
      tab.postMessage({ type: 'crewlink.push.open', path });
    } else {
      await clients.openWindow(path);
    }
  })());
});

importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js');

const params = new URL(self.location).searchParams;
firebase.initializeApp({
  apiKey: params.get('apiKey'),
  authDomain: params.get('authDomain'),
  projectId: params.get('projectId'),
  storageBucket: params.get('storageBucket'),
  messagingSenderId: params.get('messagingSenderId'),
  appId: params.get('appId'),
});

// Tin có phần notification (kênh PUSH của backend) được SDK tự hiện. Handler này chỉ chạy cho data message:
// backend gửi "tín hiệu IN_APP" {historyId, path} để tab đang mở làm mới chuông. Trình duyệt bắt buộc hiện thông báo
// cho mỗi push lúc tab ẩn, nên hiện một thông báo ngắn — trừ khi đã có thông báo cho cùng đường dẫn (PUSH tới trước).
firebase.messaging().onBackgroundMessage(async (payload) => {
  const data = payload.data || {};
  if (!data.historyId) return;
  const path = data.path && data.path.startsWith('/') ? data.path : '/';
  const shown = await self.registration.getNotifications();
  if (shown.some((n) => {
    const d = n.data || {};
    const p = (d.FCM_MSG && d.FCM_MSG.data && d.FCM_MSG.data.path) || d.path;
    return p === path;
  })) return;
  await self.registration.showNotification('CrewLink', {
    body: 'Bạn có thông báo mới',
    icon: '/favicon.svg',
    tag: `crewlink-${path}`,
    data: { path },
  });
});
