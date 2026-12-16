# Tracking: feat/relax-mode

Cập nhật: 16/12/2026. Note theo dõi phạm vi, quyết định và kiểm tra của branch.
Khi tiếp tục công việc trên branch, cập nhật các mục tương ứng bên dưới.

## Mốc branch

- Branch: `feat/relax-mode`.
- Base: `main` tại `5c87174`.
- `4aa8851` — `relax/mode`: thêm Relax, các tùy chọn review candidate và auto count.
- `69bf176` — `Fix line count borders and focused candidate display`: chỉnh viền và lọc candidate khi focus.

## Đã triển khai

- [x] Thêm nhóm tùy chọn sau cụm điều khiển, ẩn trong chế độ nhập puzzle tùy chỉnh.
- [x] Highlight candidate có từ 2 đến ngưỡng 2/3/4 vị trí trong box. Đọc auto candidate hoặc cả corner/center mark khi dùng ghi chú thủ công.
- [x] Thêm tùy chọn focus candidate khi review một số hoặc dựng chain; làm dịu các số đã nhập để dễ nhìn candidate.
- [x] Auto count row/col: thêm dải số còn thiếu ở bên phải và phía dưới bàn, tính số vị trí cho từng candidate trong hàng/cột.
- [x] Màu auto count: 1 vị trí màu hồng, 2 màu xanh, 3 màu vàng; ngưỡng tô màu chọn 2 hoặc 3.
- [x] Relax / Auto single box/cell: bật auto candidate khi kích hoạt, đánh dấu ván có hỗ trợ và đợi người chơi điền một số trước khi tự chạy.
- [x] Auto single ưu tiên naked single của mọi số; sau đó xét hidden single trong box cho số người chơi vừa điền. Không tự xét hidden single theo hàng/cột.
- [x] Hiệu ứng tự điền gồm fade và reveal, thời gian mỗi ô chỉnh từ 100–1000 ms, bước 100 ms.
- [x] Gom các ô tự điền trong một đợt thành một bước Undo; kiểm tra trạng thái để dừng đợt đang chạy khi bàn chơi thay đổi, pause hoặc đổi ván.
- [x] Bổ sung chuỗi giao diện tiếng Na Uy và Tây Ban Nha cho các tùy chọn mới.

## Quyết định hiển thị ngày 09/12/2026

- Hàng/cột không còn số thiếu trong dải auto count thì không vẽ khung trống.
- Khi đang theo dõi một số (`hlDigit`), dải auto count chỉ hiện candidate của số đó; ẩn các số khác.
- Trong trạng thái này, bỏ khung của ô auto count và bỏ vòng viền quanh candidate đang theo dõi.
- Khi bỏ focus, hiện lại các số còn thiếu và khung ở những hàng/cột còn số thiếu.
- Việc lọc dải auto count theo `hlDigit` độc lập với checkbox focus candidate khi review.

## File chính

| Phần | File |
| --- | --- |
| Auto single, Undo và hủy đợt tự điền | `src/state/gameStore.ts` |
| Giới hạn và chia thời gian hiệu ứng | `src/config/relax.ts` |
| Cấu hình và mặc định | `src/state/settings.ts` |
| Nhóm tùy chọn sau cụm điều khiển | `src/ui/BoxCandidateOption.tsx`, `src/ui/App.tsx` |
| Highlight candidate theo box | `src/state/boxCandidates.ts` |
| Tính candidate theo hàng/cột | `src/state/lineCounts.ts` |
| Vẽ bàn, dải auto count và hiệu ứng | `src/ui/Grid.tsx`, `src/ui/styles.css` |

## Kiểm tra

- [x] Ngày 09/12/2026: chạy 4 file test `relax`, `boxCandidates`, `focusReview`, `lineCounts` — 24/24 test pass.
- [x] Sau thay đổi `69bf176`: `npx tsc -b` pass.
- [ ] Kiểm tra trực quan trên trình duyệt: hàng/cột hoàn tất không để lại khung trống.
- [ ] Kiểm tra trực quan: focus một số rồi bỏ focus, dải auto count ẩn/hiện đúng candidate và viền.
- [ ] Kiểm tra giao diện trên màn hình nhỏ và các theme.

Các mục chưa đánh dấu là kiểm tra chưa ghi nhận thực hiện, không phải lỗi đã xác nhận.
Chưa có yêu cầu tính năng tiếp theo sau chỉnh sửa auto count ngày 09/12/2026.

## Rebase ngày 16/12/2026

- Branch `leave-as-is` được rebase lên `oxx/main` tại `4e0c68f`.
- Giữ nguồn bấm số (`via`) của main cùng luồng Relax; giữ bố trí corner marks và Hide marks cùng highlight theo box.
- Relax bật auto candidates thì hiện marks như thao tác bật candidates thông thường; nếu candidates đã bật, giữ lựa chọn ẩn marks hiện có.
- Chỉ thêm wrapper và gradient khi có animation, giữ markup cũ khi bàn đứng yên.
- Nhóm tùy chọn chuyển xuống sau cụm điều khiển để không đẩy thông báo ẩn marks và bàn phím khỏi vị trí; nhãn xuống dòng trên màn hình hẹp.
- Build và toàn bộ unit test pass trên Node 22.24.0: 2.756 pass, 3 expected fail, 18 skipped.
- Sau chỉnh bố cục: 74 test trọng tâm và 31 test Playwright (Relax, Hide marks, Digit guard) pass; typecheck pass.
