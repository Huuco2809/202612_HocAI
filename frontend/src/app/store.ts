import { useSyncExternalStore } from "react"
import { layCaiDat, layDanhSach, luuCaiDat, luuSuaTay, type CaiDat, type SuaTay, type ThietBi } from "./data"

// Trạng thái dùng chung giữa các màn hình
type State = {
  sapHet: number // số ngày "Sắp hết hạn"
  gap: number // số ngày "Gấp"
  nguongTroi: { pct: number; phut: number } // ngưỡng tô vàng khi so sánh các năm
  chuKy: CaiDat["chuKy"]
  chon?: string // id vị trí đang xem chi tiết
  the?: string // thẻ mở sẵn ở chi tiết
  danhSach: ThietBi[]
  dangTai: boolean
  loi?: string
}

let state: State = { sapHet: 60, gap: 30, nguongTroi: { pct: 0.1, phut: 1 }, chuKy: { "Công tơ": 3, TU: 5, TI: 5 }, danhSach: [], dangTai: true }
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

export async function taiDanhSach() {
  setStore({ dangTai: true, loi: undefined })
  try {
    setStore({ danhSach: await layDanhSach(), dangTai: false })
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

taiCaiDat()
taiDanhSach()
