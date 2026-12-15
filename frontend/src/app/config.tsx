import { Bell, CalendarClock, UserCog, ClipboardList, FileText, FileUp, Gauge, LayoutDashboard } from "lucide-react"
import type { AppConfig } from "@/shell/types"
import { ChiTietTB, DanhSach } from "./DanhSach"
import { BaoCao, CanhBao, LichKeHoach, TongQuan } from "./ManHinh"
import { TaiKhoan } from "./TaiKhoan"
import { TaiLen } from "./TaiLen"
import { MenuDanhMuc } from "./MenuDanhMuc"
import { ChuongVaGio, LocNhanh, TenHeThong, ThuongHieu } from "./TopBar"

export const config: AppConfig = {
  name: "Sổ kiểm định thiết bị đo đếm",
  subtitle: "Công tơ, TU, TI – Đồng Nai 3 & 4",
  icon: Gauge,
  topBar: { left: ThuongHieu, middle: TenHeThong, right: ChuongVaGio, sub: LocNhanh },
  screens: [
    { id: "tong-quan", label: "Tổng quan", icon: LayoutDashboard, component: TongQuan },
    { id: "thiet-bi", label: "Danh mục thiết bị", icon: ClipboardList, component: DanhSach, submenu: MenuDanhMuc },
    { id: "chi-tiet", label: "Chi tiết thiết bị", icon: ClipboardList, component: ChiTietTB, parent: "thiet-bi" },
    { id: "lich-ke-hoach", label: "Lịch & Kế hoạch kiểm định", icon: CalendarClock, component: LichKeHoach },
    { id: "canh-bao", label: "Cảnh báo", icon: Bell, component: CanhBao },
    { id: "bao-cao", label: "Báo cáo & Pháp lý", icon: FileText, component: BaoCao },
    { id: "tai-len", label: "Đẩy file & cập nhật", icon: FileUp, component: TaiLen },
    { id: "tai-khoan", label: "Tài khoản", icon: UserCog, component: TaiKhoan },
  ],
  variants: [
    { id: "a", label: "Bảng tra cứu", layout: "sidebar" },
  ],
}

/** Menu theo vai trò: Chỉ xem không có Đẩy file & cập nhật; chỉ Quản trị có Tài khoản */
export const configCho = (vaiTro: "xem" | "ky_thuat" | "quan_tri"): AppConfig => ({
  ...config,
  screens: config.screens.filter((s) => (s.id !== "tai-len" || vaiTro !== "xem") && (s.id !== "tai-khoan" || vaiTro === "quan_tri")),
})
