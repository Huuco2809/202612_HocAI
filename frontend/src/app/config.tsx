import { ClipboardList, FileUp, Gauge } from "lucide-react"
import type { AppConfig } from "@/shell/types"
import { ChiTietTB, DanhSach } from "./DanhSach"
import { TaiLen } from "./TaiLen"

export const config: AppConfig = {
  name: "Sổ kiểm định thiết bị đo đếm",
  subtitle: "Công tơ, TU, TI – Đồng Nai 3 & 4",
  icon: Gauge,
  screens: [
    { id: "thiet-bi", label: "Thiết bị", icon: ClipboardList, component: DanhSach },
    { id: "tai-len", label: "Đẩy file & cập nhật", icon: FileUp, component: TaiLen },
    { id: "chi-tiet", label: "Chi tiết thiết bị", icon: ClipboardList, component: ChiTietTB, parent: "thiet-bi" },
  ],
  variants: [
    { id: "a", label: "Bảng tra cứu", layout: "sidebar" },
  ],
}
