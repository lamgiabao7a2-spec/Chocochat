# ChocoChat Pro – Bản PWA (Tách module & Offline-first)

Ứng dụng **ChocoChat Pro – Gemini Roleplay Engine** đã được tách từ file HTML đơn (~2 MB) thành cấu trúc module rõ ràng, kèm hỗ trợ **PWA** (cài đặt như ứng dụng gốc trên điện thoại/máy tính và chạy offline phần giao diện).

## Cấu trúc thư mục

```text
chocochat-pwa/
├── index.html                  # Shell HTML gọn nhẹ (~11 KB)
├── manifest.webmanifest        # Khai báo PWA (tên app, icon, màu nền, chế độ standalone)
├── sw.js                       # Service Worker lưu cache app shell để mở nhanh & chạy offline
├── css/
│   ├── styles-head.css         # Style chính phần <head>
│   ├── styles-body.css         # Style chính phần <body>
│   └── pwa.css                 # Toast cài đặt app, cập nhật và nhãn offline
├── js/
│   ├── 01-choco-core.js        # Lõi dữ liệu & UI chính
│   ├── ...                     # Các module tính năng tách riêng theo đúng thứ tự tải
│   ├── 28-choco-vrm3d-js.js    # Module trợ lý 3D VRM (~1,1 MB, cache riêng bởi SW)
│   └── pwa-register.js         # Đăng ký Service Worker & xử lý nút cài app
└── icons/
    ├── icon.svg
    ├── icon-192.png
    ├── icon-512.png
    └── icon-maskable-512.png
```

## Cách chạy thử trên máy

> Service Worker chỉ hoạt động trên `https://` hoặc `http://localhost` (không hoạt động khi mở trực tiếp bằng `file://`).

```bash
python3 -m http.server 8080
```

Sau đó mở `http://localhost:8080`.

## Cách cài lên điện thoại / máy tính

1. Đưa thư mục `chocochat-pwa/` lên host hỗ trợ **HTTPS** (ví dụ: GitHub Pages, Cloudflare Pages, Vercel, Netlify — chỉ cần kéo thả thư mục, không cần build).
2. **Android / Chrome / Edge:** Bấm nút **Cài app** khi thông báo hiện lên, hoặc mở menu trình duyệt → *Cài đặt ứng dụng / Thêm vào màn hình chính*.
3. **iPhone / Safari:** Bấm nút **Chia sẻ** → *Thêm vào màn hình chính*.

## Cập nhật phiên bản mới

Mỗi khi bạn sửa file trong `css/` hoặc `js/`, chỉ cần đổi số phiên bản `CACHE_NAME` trong `sw.js` (ví dụ `chocochat-pwa-v1` → `chocochat-pwa-v2`). Người dùng sẽ tự thấy thông báo cập nhật ngay trong app.
