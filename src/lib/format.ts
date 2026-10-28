import dayjs from 'dayjs';

/** Định dạng ngày giờ thống nhất dd/MM/yyyy HH:mm theo giờ trình duyệt (giờ Việt Nam), không phụ thuộc ngôn ngữ trình duyệt. */
export const dateTimeFormatter = { format: (value: Date | string | number) => dayjs(value).format('DD/MM/YYYY HH:mm') };
