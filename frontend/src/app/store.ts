import { useSyncExternalStore } from "react"
import { tuDongBanDau, type ThietBi } from "./mock"

// Trạng thái dùng chung giữa các màn hình (chỉ trong bản mẫu, không lưu lại)
export type LanCapNhat = { id: string; luc: string; cach: "Tự động" | "Bạn duyệt" }
type State = {
  sapHet: number // số ngày "Sắp hết hạn"
  gap: number // số ngày "Gấp"
  nguongTroi: { pct: number; phut: number } // ngưỡng tô vàng khi so sánh các năm
  chon?: string // id vị trí đang xem chi tiết
  the?: string // thẻ mở sẵn ở chi tiết
  daCapNhat: LanCapNhat[] // các phiếu đã áp vào sổ, theo thứ tự
  daHoanTac: LanCapNhat[] // các lần đã hoàn tác (để hiện trong nhật ký)
  boQua: string[]
  suaTay: Record<string, Partial<ThietBi>> // mục nhập tay ở chi tiết – giấy mới không ghi đè
}

let state: State = {
  sapHet: 60, gap: 30, nguongTroi: { pct: 0.1, phut: 1 },
  daCapNhat: tuDongBanDau.map((id, i) => ({ id, luc: `12/12/2026 08:1${i}`, cach: "Tự động" })),
  daHoanTac: [], boQua: [], suaTay: {},
}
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

export const capNhat = (id: string) =>
  setStore((s) => ({ daCapNhat: [...s.daCapNhat, { id, luc: "12/12/2026 09:30", cach: "Bạn duyệt" }] }))
export const hoanTac = (id: string) =>
  setStore((s) => ({ daCapNhat: s.daCapNhat.filter((x) => x.id !== id), daHoanTac: [...s.daHoanTac, ...s.daCapNhat.filter((x) => x.id === id)] }))
export const boQua = (id: string) => setStore((s) => ({ boQua: [...s.boQua, id] }))
export const suaTay = (id: string, v: Partial<ThietBi>) => setStore((s) => ({ suaTay: { ...s.suaTay, [id]: { ...s.suaTay[id], ...v } } }))
