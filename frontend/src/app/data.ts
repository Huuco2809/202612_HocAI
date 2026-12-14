// Kiểu dữ liệu và các phép tính dùng chung (hạn, trạng thái, ngày tháng).
export type Loai = "Công tơ" | "TU" | "TI"
export type NhaMay = "Đồng Nai 3" | "Đồng Nai 4"
export const NHOM: Loai[] = ["Công tơ", "TU", "TI"]

export type SaiSoCongTo = { stt: number; u: string; tai: string; pha: string; pf: string; wh1: string; varh1: string; wh2?: string; varh2?: string }
export type SaiSoTuTi = { cuon: string; dungLuong: string; muc: string; f: string; d: string }
export type LanKiemDinh = {
  id?: number
  nguon: "GCN" | "Biên bản" | "Bảng theo dõi"
  thu?: boolean
  thongTin?: [string, string][]
  ngayThucHien?: string // dd/mm/yyyy
  soTem?: string
  soGcn?: string
  donVi?: string
  phuongPhap?: string
  ngayCap?: string
  hieuLucDen?: string
  ketLuan?: "Đạt" | "Không đạt"
  hangMuc?: { ten: string; kq: string }[]
  saiSoCongTo?: SaiSoCongTo[]
  saiSoTuTi?: SaiSoTuTi[]
  file?: string
  trang?: string
}
export type ThietBi = {
  id: string; nhaMay: NhaMay; loai: Loai; viTri: string; ten: string; pha?: string; tinhChat: string
  hang?: string; kieu?: string; nsx?: string; soCheTao?: string
  heSoNhan?: string; ct?: string; pt?: string; tySo?: string; dungLuong?: string; capChinhXac?: string
  pdm?: string; soQdPdm?: string; keHoachPdm?: string; keHoach?: string; thoiHan?: string
  lichSu: LanKiemDinh[] // mới nhất ở đầu
  canXem?: string; thu?: boolean
  thayThe?: { soCheTao: string; kieu: string; den: string; ketLuan?: string; lan?: LanKiemDinh }[]
}

/** Hôm nay, tính lại mỗi lần gọi (ứng dụng có thể mở qua đêm) */
export const homNay = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }

export type TrangThai = "Quá hạn" | "Gấp" | "Sắp hết hạn" | "Còn hạn" | "Chưa có hạn"
export const TRANG_THAI: TrangThai[] = ["Quá hạn", "Gấp", "Sắp hết hạn", "Còn hạn", "Chưa có hạn"]
export const parseNgay = (s: string) => { const [d, m, y] = s.split("/").map(Number); return new Date(y, m - 1, d) }
export const fmt = (s?: string) => { if (!s) return ""; if (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s; const [d, m, y] = s.split("/"); return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}` }
export const conNgay = (ngay: string) => Math.round((parseNgay(ngay).getTime() - homNay().getTime()) / 86400000)

/** Hạn theo hiệu lực trên giấy; lần mới nhất chưa có GCN thì tạm theo kế hoạch của bảng theo dõi */
export function hanCua(t: ThietBi): { ngay?: string; nguon: string } {
  const moi = t.lichSu[0]
  if (moi?.nguon === "GCN" && moi.hieuLucDen) return { ngay: moi.hieuLucDen, nguon: `theo GCN ${moi.soGcn ?? ""}`.trim() }
  if (t.keHoach) return { ngay: t.keHoach, nguon: "theo bảng theo dõi" }
  return { nguon: "" }
}
export const trangThai = (ngay: number | undefined, sapHet: number, gap: number): TrangThai =>
  ngay === undefined ? "Chưa có hạn" : ngay < 0 ? "Quá hạn" : ngay <= gap ? "Gấp" : ngay <= sapHet ? "Sắp hết hạn" : "Còn hạn"
export const pdmHetHan = (t: ThietBi) => !!t.pdm && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(t.pdm) && parseNgay(t.pdm) < homNay()

export const CHU_KY: Record<Loai, number> = { "Công tơ": 3, TU: 5, TI: 5 }

// ---------- Gọi phía sau ----------
/** Bỏ các mục rỗng (null) để giao diện coi như "không có" */
const boRong = <T,>(x: T): T => {
  if (Array.isArray(x)) return x.map(boRong) as T
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).filter(([, v]) => v !== null).map(([k, v]) => [k, boRong(v)])) as T
  return x
}

async function goi<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response
  try {
    r = await fetch(url, init)
  } catch {
    throw new Error("Không kết nối được tới ứng dụng. Kiểm tra ứng dụng còn đang chạy không.")
  }
  if (!r.ok) {
    let loi = ""
    try { const j = await r.json(); loi = typeof j.detail === "string" ? j.detail : "" } catch { /* không phải JSON */ }
    throw new Error(loi || `Có lỗi khi xử lý (mã ${r.status}). Thử lại sau.`)
  }
  return boRong(await r.json()) as T
}

export const layDanhSach = () => goi<ThietBi[]>("/api/vi-tri")
export type SuaTay = Partial<Record<"heSoNhan" | "ct" | "pt" | "pdm" | "soQdPdm" | "keHoachPdm", string | null>>
export const luuSuaTay = (id: string, v: SuaTay) =>
  goi<ThietBi>(`/api/vi-tri/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) })
