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
  fileId?: number
  trang?: string
  soCheTao?: string
}
export type ThietBi = {
  id: string; nhaMay: NhaMay; loai: Loai; viTri: string; ten: string; pha?: string; tinhChat: string
  hang?: string; kieu?: string; nsx?: string; soCheTao?: string
  heSoNhan?: string; ct?: string; pt?: string; tySo?: string; dungLuong?: string; capChinhXac?: string
  pdm?: string; soQdPdm?: string; keHoachPdm?: string; keHoach?: string; thoiHan?: string
  han?: string; hanNguon?: string
  lichSu: LanKiemDinh[] // mới nhất ở đầu
  canXem?: string; thu?: boolean
  thayThe?: { soCheTao: string; kieu?: string; tu?: string; den?: string; ketLuan?: string; lichSu: LanKiemDinh[] }[]
}

/** Hôm nay, tính lại mỗi lần gọi (ứng dụng có thể mở qua đêm) */
export const homNay = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }

export type TrangThai = "Quá hạn" | "Gấp" | "Sắp hết hạn" | "Còn hạn" | "Chưa có hạn"
export const TRANG_THAI: TrangThai[] = ["Quá hạn", "Gấp", "Sắp hết hạn", "Còn hạn", "Chưa có hạn"]
export const parseNgay = (s: string) => { const [d, m, y] = s.split("/").map(Number); return new Date(y, m - 1, d) }
export const fmt = (s?: string) => { if (!s) return ""; if (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s; const [d, m, y] = s.split("/"); return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}` }
export const conNgay = (ngay: string) => Math.round((parseNgay(ngay).getTime() - homNay().getTime()) / 86400000)

/** Hạn do ứng dụng tính (theo GCN mới nhất, hoặc tạm theo bảng theo dõi) */
export const hanCua = (t: ThietBi): { ngay?: string; nguon: string } => ({ ngay: t.han, nguon: t.hanNguon ?? "" })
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

/** Phiên đăng nhập hết hạn giữa chừng: kho dùng chung đăng ký hàm này để quay về màn hình đăng nhập */
export const khiHetPhien: { chay: () => void } = { chay: () => {} }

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
    if (r.status === 401 && !url.startsWith("/api/dang-nhap") && !url.startsWith("/api/toi")) khiHetPhien.chay()
    throw new Error(loi || `Có lỗi khi xử lý (mã ${r.status}). Thử lại sau.`)
  }
  return boRong(await r.json()) as T
}

export const layDanhSach = () => goi<ThietBi[]>("/api/vi-tri")
export type SuaTay = Partial<Record<"heSoNhan" | "ct" | "pt" | "pdm" | "soQdPdm" | "keHoachPdm", string | null>>
export const luuSuaTay = (id: string, v: SuaTay) =>
  goi<ThietBi>(`/api/vi-tri/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) })

// ---------- Đẩy file, phiếu, nhật ký ----------
export type CanhBao = { ma: string; o: string; ly_do: string }
export type ThayDoi = { muc: string; cu: string; moi: string }
export type TTPhieu = "Tự cập nhật" | "Chờ xem" | "Đã cập nhật" | "Bỏ qua" | "Trùng" | "Lưu kèm" | "Đã hoàn tác"
export type Phieu = {
  id: number; fileId: number; file: string; trang?: string; kieuGiay: string; tieuDe: string
  viTriId?: string; cachTim?: string; duLieu: Record<string, unknown>; canhBao: CanhBao[]; thayDoi: ThayDoi[]
  trangThai: TTPhieu; ghiChu?: string; luc: string; lan?: LanKiemDinh; nhatKyId?: number; loai?: Loai
}
export type FileTL = { id: number; ten: string; trangThai: "Chờ đọc" | "Đang đọc" | "Xong" | "Lỗi" | "Không đọc" | "Đã đọc rồi"; loi?: string; soTrang?: number; luc: string }
export type LanDay = { dot?: string; files: FileTL[]; phieu: Phieu[]; choXem: Phieu[] }
export type DongNhatKy = {
  nguoi?: string; nguoiHoanTac?: string
  id: number; luc: string; phieuId: number; viTriId: string; file: string; cach: string; thayDoi: ThayDoi[]
  daHoanTac: boolean; lucHoanTac?: string; tieuDe: string; trang?: string; fileId?: number; viTri: string
}

const JSON_H = { "Content-Type": "application/json" }
export const layLanDay = (dot?: string) => goi<LanDay>(`/api/tai-len${dot ? `?dot=${encodeURIComponent(dot)}` : ""}`)
export async function guiFile(ds: { file: File; duongDan: string }[]) {
  const f = new FormData()
  for (const x of ds) { f.append("files", x.file, x.file.name); f.append("duong_dan", x.duongDan) }
  return goi<{ dot: string }>("/api/tai-len", { method: "POST", body: f })
}
export const suaPhieu = (id: number, duLieu: Record<string, unknown>) =>
  goi<Phieu>(`/api/phieu/${id}`, { method: "PATCH", headers: JSON_H, body: JSON.stringify({ duLieu }) })
export const capNhatPhieu = (id: number) => goi<Phieu>(`/api/phieu/${id}/cap-nhat`, { method: "POST" })
export const boQuaPhieu = (id: number) => goi<Phieu>(`/api/phieu/${id}/bo-qua`, { method: "POST" })
export const layNhatKy = () => goi<DongNhatKy[]>("/api/nhat-ky")
export const hoanTacNhatKy = (id: number) => goi<DongNhatKy>(`/api/nhat-ky/${id}/hoan-tac`, { method: "POST" })
export const docLaiFile = (id: number) => goi<FileTL>(`/api/file/${id}/doc-lai`, { method: "POST" })
export const linkFile = (id: number) => `/api/file/${id}`
export const anhTrang = (id: number, so: number) => `/api/file/${id}/trang/${so}`

// ---------- Cài đặt, xuất Excel ----------
export type CaiDat = { sapHet: number; gap: number; chuKy: Record<Loai, number>; nguongPct: number; nguongPhut: number }
export const layCaiDat = () => goi<CaiDat>("/api/cai-dat")
export const luuCaiDat = (v: Record<string, unknown>) =>
  goi<CaiDat & { soKeHoachDoi: number }>("/api/cai-dat", { method: "PUT", headers: JSON_H, body: JSON.stringify(v) })

/** Tải file Excel về máy */
async function taiVe(url: string, init?: RequestInit) {
  let r: Response
  try { r = await fetch(url, init) } catch { throw new Error("Không kết nối được tới ứng dụng. Kiểm tra ứng dụng còn đang chạy không.") }
  if (!r.ok) {
    let loi = ""
    try { const j = await r.json(); loi = typeof j.detail === "string" ? j.detail : "" } catch { /* không phải JSON */ }
    if (r.status === 401) khiHetPhien.chay()
    throw new Error(loi || `Không xuất được file (mã ${r.status}).`)
  }
  const ten = /filename="([^"]+)"/.exec(r.headers.get("Content-Disposition") ?? "")?.[1] ?? "bao-cao.xlsx"
  const a = document.createElement("a")
  a.href = URL.createObjectURL(await r.blob())
  a.download = ten
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
export const xuatBaoCao = () => taiVe("/api/xuat/bao-cao")
export const xuatTheoLoc = (ids: string[]) => taiVe("/api/xuat/theo-loc", { method: "POST", headers: JSON_H, body: JSON.stringify({ ids }) })

// ---------- So sánh qua các năm ----------
export type KetQuaSoSanh = {
  lan: { id: number; nhan: string; nguon: string }[]
  daiLuong: { id: string; ten: string }[]
  cuon: { id: string; ten: string }[]
  soThietBi?: string
  du: boolean
  chon?: number[]; dl?: string; cuonChon?: string; nguong?: number
  dong?: { khoa: string; nhan: string; giaTri: (number | null)[]; chenh: number | null; vuot: boolean }[]
  tomTat?: { lan: number; max: number | null; tb: number | null; n: number }[]
  soVuot?: number; soCoChenh?: number
  lonNhat?: { nhan: string; chenh: number; khoa: string } | null
}
export const laySoSanh = (id: string, q: { chon?: number[]; dl?: string; cuon?: string }) => {
  const p = new URLSearchParams()
  if (q.chon?.length) p.set("chon", q.chon.join(","))
  if (q.dl) p.set("dl", q.dl)
  if (q.cuon) p.set("cuon", q.cuon)
  return fetch(`/api/vi-tri/${encodeURIComponent(id)}/so-sanh?${p}`).then(async (r) => {
    if (!r.ok) throw new Error(r.status === 404 ? "Không tìm thấy vị trí này" : `Không tính được so sánh (mã ${r.status}).`)
    return (await r.json()) as KetQuaSoSanh
  }, () => { throw new Error("Không kết nối được tới ứng dụng. Kiểm tra ứng dụng còn đang chạy không.") })
}

// ---------- Đăng nhập và tài khoản ----------
export type VaiTro = "xem" | "ky_thuat" | "quan_tri"
export type Nguoi = { id: number; tenDangNhap: string; hoTen: string; vaiTro: VaiTro; tenVaiTro: string; khoa: boolean; phaiDoiMatKhau: boolean; taoLuc: string }
export const layToi = () => goi<Nguoi>("/api/toi")
export const dangNhap = (tenDangNhap: string, matKhau: string) => goi<Nguoi>("/api/dang-nhap", { method: "POST", headers: JSON_H, body: JSON.stringify({ tenDangNhap, matKhau }) })
export const dangXuat = () => goi<{ ok: boolean }>("/api/dang-xuat", { method: "POST" })
export const doiMatKhau = (matKhauCu: string, matKhauMoi: string) => goi<Nguoi>("/api/doi-mat-khau", { method: "POST", headers: JSON_H, body: JSON.stringify({ matKhauCu, matKhauMoi }) })
export const layNguoiDung = () => goi<Nguoi[]>("/api/nguoi-dung")
export const themNguoiDung = (v: { tenDangNhap: string; hoTen: string; vaiTro: VaiTro; matKhau: string }) => goi<Nguoi>("/api/nguoi-dung", { method: "POST", headers: JSON_H, body: JSON.stringify(v) })
export const suaNguoiDung = (id: number, v: { hoTen?: string; vaiTro?: VaiTro; khoa?: boolean; matKhauMoi?: string }) => goi<Nguoi>(`/api/nguoi-dung/${id}`, { method: "PATCH", headers: JSON_H, body: JSON.stringify(v) })

// ---------- Chatbot ----------
export type TinChat = { id: number; vai: "user" | "assistant"; noiDung: string; luc: string }
export const layLichSuChat = () => goi<TinChat[]>("/api/chat")
export const guiCauHoiChat = (noiDung: string) => goi<{ cauHoi: TinChat; traLoi: TinChat }>("/api/chat", { method: "POST", headers: JSON_H, body: JSON.stringify({ noiDung }) })
export const xoaChat = () => goi<{ ok: boolean }>("/api/chat", { method: "DELETE" })

// ---------- Chi phí AI ----------
export type TongChiPhi = { luot: number; tokenVao: number; tokenRa: number; usd: number; vnd: number; chuaCoGia: number }
export type LuotAi = { id: number; luc: string; tinhNang: "doc_file" | "chat"; model: string; nguoi?: string; fileId?: number; ten?: string; tokenVao: number; tokenRa: number; usd?: number; vnd?: number }
export type FileChiPhi = TongChiPhi & { fileId: number; ten: string; soTrang?: number; usdMoiTrang?: number; vndMoiTrang?: number }
export type ChiPhiAi = { tyGia: number; tong: TongChiPhi; docFile: TongChiPhi; chat: TongChiPhi; theoFile: FileChiPhi[]; luot: LuotAi[] }
export const layChiPhiAi = () => goi<ChiPhiAi>("/api/chi-phi-ai")
