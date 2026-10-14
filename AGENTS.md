# CrewLink Web Frontend Guidelines

Please refer to the comprehensive design rules in [.agents/rules/ui-design-rules.md](file:///Users/trungtin/StudySpace/SDH/.agents/rules/ui-design-rules.md) and [AGENTS.md](file:///Users/trungtin/StudySpace/SDH/AGENTS.md).

### Quick Summary of Strict Requirements:
1. **Never hardcode hex colors**. Always use `import { COLORS } from '../theme/colors';`.
2. **Swiss Minimalist Theme**:
   - Sidebar: `COLORS.bg.sidebar` (`#FAFAFA`) + `1px solid ${COLORS.border.default}`.
   - Canvas: `COLORS.bg.app` (`#F9FAFB`).
   - Cards: `COLORS.bg.card` (`#FFFFFF`) + `1px solid ${COLORS.border.default}`.
   - Primary Accent: Mint Green `COLORS.primary.main` (`#059669`), gradient `COLORS.primary.gradient`, soft tint `COLORS.primary.light` (`#DEF8ED`).
3. **Card & Metric Patterns**: Rounded 12-14px, thin 1px borders, bold metric numbers (28-32px), icon pills with `#DEF8ED` background.
4. **Validation**: Always run `npm run build` to ensure type-safety and 0 compile errors.

### Wiki page (bắt buộc khi làm task)
Mỗi page (route trong `src/App.tsx`) có một file mô tả nghiệp vụ, rule và hướng dẫn sử dụng tại `wiki/<slug>.md` (xem [wiki/README.md](wiki/README.md)).
- Tạo page mới → tạo file wiki từ `wiki/_template.md` và thêm vào mục lục.
- Thêm hoặc sửa tính năng, hành động, tab, rule trong một page → **cập nhật file wiki của page đó** (sửa mục 2–6 cho đúng hiện trạng, thêm một dòng vào mục 7 "Nhật ký thay đổi"), không tạo file mới.
- Chạy `npm run wiki:check` cùng với `npm run build` trước khi báo xong.
