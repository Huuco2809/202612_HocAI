import type { ComponentType } from "react"
import type { LucideIcon } from "lucide-react"

export type Layout = "sidebar" | "topbar" | "tabs"
export type Variant = { id: "a" | "b" | "c"; label: string; layout: Layout }
export type ScreenProps = { variant: Variant }
export type Screen = {
  id: string; label: string; icon: LucideIcon; component: ComponentType<ScreenProps>
  /** Màn hình con (chi tiết, thêm, sửa): không lên menu, menu vẫn sáng ở màn hình cha */
  parent?: string
  /** Không lên menu (ví dụ đăng nhập) */
  hidden?: boolean
  /** Menu con hiện dưới mục này khi đang ở mục này (hoặc màn hình con của nó) */
  submenu?: ComponentType
}
/** Thanh đầu trang chạy suốt chiều ngang (tùy chọn): trái, giữa, phải */
export type TopBar = { left: ComponentType; middle?: ComponentType; right?: ComponentType; /** nằm bên phải hàng tiêu đề màn hình */ sub?: ComponentType }
export type AppConfig = { name: string; subtitle?: string; icon: LucideIcon; screens: Screen[]; variants: Variant[]; topBar?: TopBar }

/** Chuyển màn hình từ bất kỳ đâu */
export const go = (screenId: string) => { location.hash = screenId }
