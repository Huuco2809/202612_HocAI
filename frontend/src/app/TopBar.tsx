import { Bell, ChevronDown, KeyRound, LogOut, UserRound } from "lucide-react"
import logo from "@/assets/logo-cong-ty.png"
import { useState } from "react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { go } from "@/shell/types"
import { NHOM, type Loai, type NhaMay } from "./data"
import { demCanhBao, useTatCa } from "./parts"
import { raKhoiHeThong, setStore, useStore } from "./store"
import { HopDoiMatKhau } from "./MenuNguoi"

export const TEN_HE_THONG = "Hệ thống Giám sát Thiết bị Đo đếm Điện năng"

/** Logo và tên ở bên trái thanh đầu trang */
export const ThuongHieu = () => (
  <img src={logo} alt="EVNGENCO1 - Công ty Thủy điện Đồng Nai" className="h-12 w-auto shrink-0" />
)

/** Tên hệ thống, viết hoa, ở giữa thanh trên cùng */
export const TenHeThong = () => (
  <div className="text-center text-xl xl:text-2xl text-white drop-shadow leading-tight font-bold tracking-wide uppercase max-lg:hidden">{TEN_HE_THONG}</div>
)

/** Bộ lọc nhanh ở giữa: áp dụng cho mọi màn hình */
export function LocNhanh() {
  const { nhaMay, loai } = useStore()
  return (
    <div className="flex items-center gap-2">
      <NativeSelect aria-label="Nhà máy" value={nhaMay} onChange={(e) => setStore({ nhaMay: e.target.value as "" | NhaMay })}>
        <NativeSelectOption value="">Tất cả nhà máy</NativeSelectOption>
        <NativeSelectOption value="Đồng Nai 3">NMTĐ Đồng Nai 3</NativeSelectOption>
        <NativeSelectOption value="Đồng Nai 4">NMTĐ Đồng Nai 4</NativeSelectOption>
      </NativeSelect>
      <NativeSelect aria-label="Nhóm thiết bị" value={loai} onChange={(e) => setStore({ loai: e.target.value as "" | Loai })}>
        <NativeSelectOption value="">Công tơ, TU, TI</NativeSelectOption>
        {NHOM.map((n) => <NativeSelectOption key={n} value={n}>{n}</NativeSelectOption>)}
      </NativeSelect>
      {(nhaMay || loai) && <Button variant="ghost" size="sm" onClick={() => setStore({ nhaMay: "", loai: "" })}>Xóa lọc</Button>}
    </div>
  )
}

/** Chuông cảnh báo (đếm toàn sổ, không phụ thuộc bộ lọc) và giờ cập nhật */
export function ChuongVaGio() {
  const ds = useTatCa()
  const { capNhatLuc, dangTai } = useStore()
  const n = demCanhBao(ds)
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-xs text-white/85 xl:inline">
        {dangTai ? "Đang tải…" : capNhatLuc ? `Cập nhật lúc ${capNhatLuc.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} ${capNhatLuc.toLocaleDateString("vi-VN")}` : ""}
      </span>
      <MenuNguoi />
      <Button variant="secondary" size="icon" className="relative bg-white text-primary hover:bg-white/90" aria-label={`Cảnh báo: ${n} thiết bị`} onClick={() => go("canh-bao")}>
        <Bell />
        {n > 0 && <Badge className="bg-red-600 absolute -top-2 -right-2 h-5 min-w-5 justify-center rounded-full px-1 text-white tabular-nums">{n}</Badge>}
      </Button>
    </div>
  )
}

function MenuNguoi() {
  const { nguoi } = useStore()
  const [mo, setMo] = useState(false)
  if (!nguoi) return null
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" className="bg-white text-primary hover:bg-white/90"><UserRound /><span className="max-w-32 truncate max-md:hidden">{nguoi.hoTen || nguoi.tenDangNhap}</span><ChevronDown /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{nguoi.hoTen || nguoi.tenDangNhap}<div className="text-muted-foreground text-xs font-normal">{nguoi.tenVaiTro}</div></DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setMo(true)}><KeyRound /> Đổi mật khẩu</DropdownMenuItem>
          <DropdownMenuItem onClick={raKhoiHeThong}><LogOut /> Đăng xuất</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <HopDoiMatKhau mo={mo} dong={() => setMo(false)} />
    </>
  )
}
