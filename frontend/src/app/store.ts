import { useSyncExternalStore } from "react"
import { dangNhap, dangXuat, khiHetPhien, layCaiDat, layDanhSach, layToi, type Nguoi, luuCaiDat, luuSuaTay, type CaiDat, type Loai, type NhaMay, type SuaTay, type ThietBi, type TrangThai } from "./data"

// Trạng thái dùng chung giữa các màn hình
type State = {
  sapHet: number // số ngày "Sắp hết hạn"
  gap: number // số ngày "Gấp"
  nguongTroi: { pct: number; phut: number } // ngưỡng tô vàng khi so sánh các năm
  chuKy: CaiDat["chuKy"]
  chon?: string // id vị trí đang xem chi tiết
  the?: string // thẻ mở sẵn ở chi tiết
  nguoi?: Nguoi // người đang đăng nhập
  daKiemTra: boolean // đã hỏi máy chủ xem còn đăng nhập không
  nhaMay: "" | NhaMay // bộ lọc nhanh trên thanh đầu trang
  loai: "" | Loai
  ttMo?: TrangThai // trạng thái cần lọc sẵn khi mở Danh mục thiết bị
  capNhatLuc?: Date // lần cuối tải sổ thiết bị
  danhSach: ThietBi[]
  dangTai: boolean
  loi?: string
}

let state: State = { sapHet: 60, gap: 30, nguongTroi: { pct: 0.1, phut: 1 }, chuKy: { "Công tơ": 3, TU: 5, TI: 5 }, nhaMay: "", loai: "", daKiemTra: false, danhSach: [], dangTai: true }
const listeners = new Set<() => void>()

export const setStore = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) }
  listeners.forEach((l) => l())
}

export const useStore = () =>
  useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l) },
    () => state,
  )

/** Mở Danh mục thiết bị với sẵn một trạng thái hạn */
export const moDanhMuc = (tt?: TrangThai) => { setStore({ ttMo: tt }); location.hash = "thiet-bi" }
/** Lấy trạng thái chờ lọc sẵn một lần rồi xóa đi */
export const layTtMo = (): "" | TrangThai => { const tt = state.ttMo; state = { ...state, ttMo: undefined }; return tt ?? "" }

export async function taiDanhSach() {
  setStore({ dangTai: true, loi: undefined })
  try {
    setStore({ danhSach: await layDanhSach(), dangTai: false, capNhatLuc: new Date() })
  } catch (e) {
    setStore({ dangTai: false, loi: (e as Error).message })
  }
}

/** Lưu các mục nhập tay; lỗi thì ném ra để hộp thoại báo */
export async function suaTay(id: string, v: SuaTay) {
  const moi = await luuSuaTay(id, v)
  setStore((s) => ({ danhSach: s.danhSach.map((t) => (t.id === id ? moi : t)) }))
}

const apCaiDat = (c: CaiDat) => setStore({ sapHet: c.sapHet, gap: c.gap, chuKy: c.chuKy, nguongTroi: { pct: c.nguongPct, phut: c.nguongPhut } })

export async function taiCaiDat() {
  try { apCaiDat(await layCaiDat()) } catch { /* giữ mặc định; danh sách sẽ báo lỗi kết nối */ }
}

/** Lưu cài đặt; đổi chu kỳ thì tải lại sổ vì kế hoạch được tính lại. Trả về số vị trí đổi kế hoạch */
export async function luuCaiDatMoi(v: Record<string, unknown>) {
  const r = await luuCaiDat(v)
  apCaiDat(r)
  if (r.soKeHoachDoi) await taiDanhSach()
  return r.soKeHoachDoi
}

// ---------- Đăng nhập ----------
/** Chỉ tải dữ liệu sau khi đã đăng nhập và đã đổi mật khẩu (nếu bị buộc) */
const taiDuLieu = () => { taiCaiDat(); taiDanhSach() }
const datNguoi = (nguoi?: Nguoi) => {
  setStore({ nguoi, daKiemTra: true, danhSach: nguoi ? state.danhSach : [], nhaMay: "", loai: "" })
  if (nguoi && !nguoi.phaiDoiMatKhau) taiDuLieu()
}
export async function kiemTraDangNhap() {
  try { datNguoi(await layToi()) } catch { datNguoi(undefined) }
}
export async function vaoHeThong(ten: string, mk: string) { datNguoi(await dangNhap(ten, mk)) }
export async function raKhoiHeThong() { try { await dangXuat() } finally { datNguoi(undefined) } }
/** Sau khi đổi mật khẩu thành công */
export const daDoiMatKhau = (nguoi: Nguoi) => datNguoi(nguoi)
khiHetPhien.chay = () => { if (state.nguoi) setStore({ nguoi: undefined }) }

/** Quyền theo vai trò: quản lý kỹ thuật cập nhật được dữ liệu; quản trị làm được tất cả */
export const useQuyen = () => {
  const v = useStore().nguoi?.vaiTro
  return { capNhat: v === "ky_thuat" || v === "quan_tri", quanTri: v === "quan_tri" }
}
