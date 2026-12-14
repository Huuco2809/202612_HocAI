import { useSyncExternalStore } from "react"
import { layDanhSach, luuSuaTay, type SuaTay, type ThietBi } from "./data"

// Trạng thái dùng chung giữa các màn hình
type State = {
  sapHet: number // số ngày "Sắp hết hạn"
  gap: number // số ngày "Gấp"
  nguongTroi: { pct: number; phut: number } // ngưỡng tô vàng khi so sánh các năm
  chon?: string // id vị trí đang xem chi tiết
  the?: string // thẻ mở sẵn ở chi tiết
  danhSach: ThietBi[]
  dangTai: boolean
  loi?: string
}

let state: State = { sapHet: 60, gap: 30, nguongTroi: { pct: 0.1, phut: 1 }, danhSach: [], dangTai: true }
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

taiDanhSach()
