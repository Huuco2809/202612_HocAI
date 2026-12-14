import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ExternalLink, FileDown, FileSpreadsheet, Filter, Search, Settings2 } from "lucide-react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Checkbox } from "@/components/ui/checkbox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { conNgay, fmt, hanCua, linkFile, xuatBaoCao, xuatTheoLoc, NHOM, pdmHetHan, TRANG_THAI, trangThai, type LanKiemDinh, type Loai, type NhaMay, type SuaTay, type ThietBi, type TrangThai } from "./data"
import { luuCaiDatMoi, setStore, suaTay, useStore } from "./store"

// ---------- Nhãn ----------
const MAU: Record<TrangThai, string> = {
  "Quá hạn": "bg-red-100 text-red-800", "Gấp": "bg-red-100 text-red-800", "Sắp hết hạn": "bg-amber-100 text-amber-900",
  "Còn hạn": "bg-green-100 text-green-800", "Chưa có hạn": "bg-amber-100 text-amber-900",
}
export const NhanTrangThai = ({ tt }: { tt: TrangThai }) => <Badge className={MAU[tt]}>{tt}</Badge>
export const NhanDo = ({ children }: { children: React.ReactNode }) => <Badge className="bg-red-100 text-red-800">{children}</Badge>
export const NhanCanXem = ({ children = "Cần xem" }: { children?: React.ReactNode }) => <Badge className="bg-amber-100 text-amber-900">{children}</Badge>
export const chuConLai = (n?: number) => (n === undefined ? "" : n < 0 ? `quá ${-n} ngày` : `còn ${n} ngày`)

export function CacNhan({ d }: { d: Dong }) {
  return (
    <div className="flex flex-wrap gap-1">
      <NhanTrangThai tt={d.tt} />
      {d.khongDat && <NhanDo>Không đạt</NhanDo>}
      {d.pdmHet && <NhanCanXem>PDM hết hạn</NhanCanXem>}
      {d.canXem && <NhanCanXem />}
      {d.thu && <Badge variant="outline">thử</Badge>}
    </div>
  )
}

// ---------- Dữ liệu danh sách ----------
export type Dong = ThietBi & { han?: string; hanNguon: string; ngay?: number; tt: TrangThai; khongDat: boolean; pdmHet: boolean }
export type BoLoc = { nhaMay: "" | NhaMay; tim: string; tt: "" | TrangThai; tinhChat: string; loai: "" | Loai }
export const boLocTrong: BoLoc = { nhaMay: "", tim: "", tt: "", tinhChat: "", loai: "" }
export const TINH_CHAT = ["Chính", "Dự phòng 1", "Dự phòng 2", "Đầu cực", "Tự dùng"]

export const toDong = (t: ThietBi, sapHet: number, gap: number): Dong => {
  const h = hanCua(t)
  const ngay = h.ngay ? conNgay(h.ngay) : undefined
  return { ...t, han: h.ngay, hanNguon: h.nguon, ngay, tt: trangThai(ngay, sapHet, gap), khongDat: t.lichSu[0]?.ketLuan === "Không đạt", pdmHet: pdmHetHan(t) }
}
export function useTatCa(): Dong[] {
  const { sapHet, gap, danhSach } = useStore()
  return useMemo(() => danhSach.map((t) => toDong(t, sapHet, gap)), [sapHet, gap, danhSach])
}

export function useDanhSach(loc: BoLoc) {
  const tatCa = useTatCa()
  const q = loc.tim.trim().toLowerCase()
  // Ô đếm tính theo mọi bộ lọc trừ trạng thái, để bấm vào là lọc đúng
  const coSo = tatCa.filter((d) =>
    (!loc.nhaMay || d.nhaMay === loc.nhaMay) && (!loc.loai || d.loai === loc.loai) && (!loc.tinhChat || d.tinhChat.includes(loc.tinhChat)) &&
    (!q || [d.ten, d.soCheTao, d.kieu, ...d.lichSu.flatMap((l) => [l.soTem, l.soGcn])].some((v) => (v ?? "").toLowerCase().includes(q))))
  const dem = Object.fromEntries(TRANG_THAI.map((s) => [s, coSo.filter((d) => d.tt === s).length])) as Record<TrangThai, number>
  const dong = coSo.filter((d) => !loc.tt || d.tt === loc.tt)
  const theoNhom = Object.fromEntries(NHOM.map((n) => [n, dong.filter((d) => d.loai === n)])) as Record<Loai, Dong[]>
  return { dong, dem, theoNhom }
}

/** Gom TU, TI theo bộ 3 pha cùng nhà máy và tên thiết bị */
export type Bo = { key: string; ten: string; nhaMay: NhaMay; loai: Loai; pha: Dong[] }
export const gomBo = (ds: Dong[]): Bo[] => {
  const m = new Map<string, Bo>()
  for (const d of ds) {
    const key = `${d.loai}-${d.nhaMay}-${d.ten}`
    if (!m.has(key)) m.set(key, { key, ten: d.ten, nhaMay: d.nhaMay, loai: d.loai, pha: [] })
    m.get(key)!.pha.push(d)
  }
  return [...m.values()]
}
/** Trạng thái xấu nhất của bộ (để hiện ở dòng bộ) */
export const xauNhat = (ds: Dong[]) => ds.reduce((a, b) => (TRANG_THAI.indexOf(b.tt) < TRANG_THAI.indexOf(a.tt) ? b : a))

export const moChiTiet = (id: string, the = "tt") => { sessionStorage.setItem("chon", id); setStore({ chon: id, the }); location.hash = "chi-tiet" }

/** Tóm tắt kết quả của một lần: kết luận, số hạng mục đạt, sai số lớn nhất */
export function tomTat(k?: LanKiemDinh) {
  if (!k || (!k.hangMuc && !k.saiSoCongTo && !k.saiSoTuTi)) return undefined
  const hm = k.hangMuc ?? [], dat = hm.filter((h) => !h.kq.startsWith("Không")).length
  const so = (v?: string) => (v ? Math.abs(Number(v.replace(",", ".").replace("+", ""))) : 0)
  const max = k.saiSoCongTo ? Math.max(...k.saiSoCongTo.flatMap((r) => [r.wh1, r.varh1, r.wh2, r.varh2].map(so)))
    : k.saiSoTuTi ? Math.max(...k.saiSoTuTi.map((r) => so(r.f))) : undefined
  return { ketLuan: k.ketLuan, hangMuc: hm.length ? `${dat}/${hm.length} hạng mục đạt` : "", saiSo: max === undefined ? "" : `sai số lớn nhất ${max.toFixed(3).replace(".", ",")} %`, hmKhongDat: hm.filter((h) => h.kq.startsWith("Không")).map((h) => h.ten) }
}
export function OKetQua({ d }: { d: Dong }) {
  const t = tomTat(d.lichSu[0])
  if (!t) return <span className="text-muted-foreground text-xs">Chưa có giấy</span>
  return (
    <button type="button" className="text-left" onClick={(e) => { e.stopPropagation(); moChiTiet(d.id, "kq") }}>
      <div className="flex items-center gap-1.5 underline-offset-4 hover:underline">{t.ketLuan === "Không đạt" ? <NhanDo>Không đạt</NhanDo> : <span className="font-medium">{t.ketLuan ?? "—"}</span>}<span className="text-muted-foreground text-xs">{t.hangMuc.replace(" hạng mục đạt", " hạng mục")}</span></div>
      {t.saiSo && <div className="text-muted-foreground text-xs">{t.saiSo[0].toUpperCase() + t.saiSo.slice(1)}</div>}
    </button>
  )
}

// ---------- Ô đếm ----------
export function ODem({ dem, loc, setLoc, gon }: { dem: Record<TrangThai, number>; loc: BoLoc; setLoc: (l: BoLoc) => void; gon?: boolean }) {
  return (
    <div className={`grid gap-3 ${gon ? "grid-cols-5" : "grid-cols-2 @3xl/main:grid-cols-5"}`}>
      {TRANG_THAI.map((s) => (
        <button key={s} type="button" onClick={() => setLoc({ ...loc, tt: loc.tt === s ? "" : s })} className="text-left">
          <Card size="sm" className={loc.tt === s ? "ring-primary ring-2" : "hover:bg-muted/50"}>
            <CardHeader><CardTitle className="text-muted-foreground text-xs font-normal">{s}</CardTitle></CardHeader>
            <CardContent className={`${gon ? "text-xl" : "text-3xl"} font-semibold tabular-nums`}>{dem[s]}</CardContent>
          </Card>
        </button>
      ))}
    </div>
  )
}

export function ChonNhaMay({ loc, setLoc }: { loc: BoLoc; setLoc: (l: BoLoc) => void }) {
  return (
    <Tabs value={loc.nhaMay || "all"} onValueChange={(v) => setLoc({ ...loc, nhaMay: v === "all" ? "" : (v as NhaMay) })}>
      <TabsList>
        <TabsTrigger value="Đồng Nai 3">NMTĐ Đồng Nai 3</TabsTrigger>
        <TabsTrigger value="Đồng Nai 4">NMTĐ Đồng Nai 4</TabsTrigger>
        <TabsTrigger value="all">Tất cả</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

// ---------- Hàng tìm và lọc ----------
export function HangLoc({ loc, setLoc, coLoai }: { loc: BoLoc; setLoc: (l: BoLoc) => void; coLoai?: boolean }) {
  const soLoc = (loc.tt ? 1 : 0) + (loc.tinhChat ? 1 : 0) + (loc.loai ? 1 : 0)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <InputGroup className="w-80">
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput placeholder="Tìm tên thiết bị, số chế tạo, số tem, GCN" value={loc.tim} onChange={(e) => setLoc({ ...loc, tim: e.target.value })} />
      </InputGroup>
      <Popover>
        <PopoverTrigger asChild><Button variant="outline"><Filter /> Bộ lọc{soLoc > 0 && ` (${soLoc})`}</Button></PopoverTrigger>
        <PopoverContent className="w-64">
          <FieldGroup>
            {coLoai && (
              <Field>
                <FieldLabel>Nhóm</FieldLabel>
                <NativeSelect className="w-full" value={loc.loai} onChange={(e) => setLoc({ ...loc, loai: e.target.value as BoLoc["loai"] })}>
                  <NativeSelectOption value="">Tất cả</NativeSelectOption>
                  {NHOM.map((n) => <NativeSelectOption key={n} value={n}>{n}</NativeSelectOption>)}
                </NativeSelect>
              </Field>
            )}
            <Field>
              <FieldLabel>Trạng thái hạn</FieldLabel>
              <NativeSelect className="w-full" value={loc.tt} onChange={(e) => setLoc({ ...loc, tt: e.target.value as BoLoc["tt"] })}>
                <NativeSelectOption value="">Tất cả</NativeSelectOption>
                {TRANG_THAI.map((s) => <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>)}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel>Tính chất</FieldLabel>
              <NativeSelect className="w-full" value={loc.tinhChat} onChange={(e) => setLoc({ ...loc, tinhChat: e.target.value })}>
                <NativeSelectOption value="">Tất cả</NativeSelectOption>
                {TINH_CHAT.map((s) => <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>)}
              </NativeSelect>
            </Field>
            <Button variant="ghost" onClick={() => setLoc({ ...boLocTrong, nhaMay: loc.nhaMay })}>Xóa bộ lọc</Button>
          </FieldGroup>
        </PopoverContent>
      </Popover>
    </div>
  )
}

// ---------- Xuất Excel ----------
export function NutXuat({ ids }: { ids: string[] }) {
  const [dang, setDang] = useState<"" | "mau" | "loc">("")
  const chay = async (loai: "mau" | "loc") => {
    setDang(loai)
    try {
      await (loai === "mau" ? xuatBaoCao() : xuatTheoLoc(ids))
      toast.success(loai === "mau" ? "Đã xuất báo cáo đúng mẫu" : `Đã xuất ${ids.length} thiết bị đang hiện`)
    } catch (e) { toast.error((e as Error).message) } finally { setDang("") }
  }
  return (
    <>
      <Button variant="outline" disabled={!!dang} onClick={() => chay("mau")}>{dang === "mau" ? <Spinner /> : <FileSpreadsheet />} Xuất báo cáo đúng mẫu</Button>
      <Button variant="outline" disabled={!!dang || !ids.length} onClick={() => chay("loc")}>{dang === "loc" ? <Spinner /> : <FileDown />} Xuất theo bộ lọc ({ids.length})</Button>
    </>
  )
}

// ---------- Cài đặt ----------
const soVN = (n: number) => String(n).replace(".", ",")
export function NutCaiDat() {
  const st = useStore()
  const giaTriDau = () => ({
    sapHet: String(st.sapHet), gap: String(st.gap), ct: String(st.chuKy["Công tơ"]), tu: String(st.chuKy.TU), ti: String(st.chuKy.TI),
    pct: soVN(st.nguongTroi.pct), phut: soVN(st.nguongTroi.phut),
  })
  const [v, setV] = useState(giaTriDau)
  const [mo, setMo] = useState(false)
  const [dangLuu, setDangLuu] = useState(false)
  const [loiLuu, setLoiLuu] = useState("")
  const loi = Number(v.gap) >= Number(v.sapHet) ? "Số ngày Gấp phải nhỏ hơn số ngày Sắp hết hạn" : ""
  const o = (k: keyof ReturnType<typeof giaTriDau>, nhan: string, kieu = "number") => (
    <Field><FieldLabel htmlFor={`cd-${k}`}>{nhan}</FieldLabel><Input id={`cd-${k}`} type={kieu} inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>
  )
  const luu = async () => {
    setDangLuu(true); setLoiLuu("")
    try {
      const doi = await luuCaiDatMoi({ sapHet: v.sapHet, gap: v.gap, chuKy: { "Công tơ": v.ct, TU: v.tu, TI: v.ti }, nguongPct: v.pct, nguongPhut: v.phut })
      setMo(false)
      toast.success(doi ? `Đã lưu cài đặt. Kế hoạch của ${doi} vị trí được tính lại theo chu kỳ mới.` : "Đã lưu cài đặt")
    } catch (e) { setLoiLuu((e as Error).message) } finally { setDangLuu(false) }
  }
  return (
    <Dialog open={mo} onOpenChange={(x) => { setMo(x); setLoiLuu(""); if (x) setV(giaTriDau()) }}>
      <DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Cài đặt"><Settings2 /></Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cài đặt</DialogTitle>
          <DialogDescription>Mốc cảnh báo tính theo số ngày còn lại đến hạn kiểm định.</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          {o("sapHet", "Sắp hết hạn khi còn tối đa (ngày)")}
          <Field>
            <FieldLabel htmlFor="cd-gap">Gấp khi còn tối đa (ngày)</FieldLabel><Input id="cd-gap" type="number" value={v.gap} onChange={(e) => setV({ ...v, gap: e.target.value })} />
            {loi && <FieldDescription className="text-destructive">{loi}</FieldDescription>}
          </Field>
          <div className="grid grid-cols-3 gap-3">{o("ct", "Chu kỳ công tơ (năm)")}{o("tu", "Chu kỳ TU (năm)")}{o("ti", "Chu kỳ TI (năm)")}</div>
          <FieldDescription>Kế hoạch kiểm định = ngày hết hạn trên GCN + chu kỳ. Đổi chu kỳ thì kế hoạch của các vị trí đã có GCN được tính lại.</FieldDescription>
          <div className="grid grid-cols-2 gap-3">{o("pct", "Ngưỡng thay đổi sai số (%)", "text")}{o("phut", "Ngưỡng thay đổi góc δ (phút)", "text")}</div>
          <FieldDescription>Khi so sánh các năm, điểm đo thay đổi từ ngưỡng trở lên được tô vàng.</FieldDescription>
          {loiLuu && <FieldDescription className="text-destructive">{loiLuu}</FieldDescription>}
        </FieldGroup>
        <DialogFooter>
          <Button disabled={!!loi || dangLuu} onClick={luu}>{dangLuu ? "Đang lưu…" : "Lưu"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------- Kết quả kiểm định của một lần ----------
/** Liên kết mở file gốc ở đúng trang (trình duyệt tự mở PDF) */
export function MoFileGoc({ k, nho }: { k: LanKiemDinh; nho?: boolean }) {
  if (!k.fileId) return null
  const trang = k.trang?.split(/[–-]/)[0]
  return (
    <Button asChild variant={nho ? "link" : "outline"} size="sm" className={nho ? "h-auto p-0" : ""}>
      <a href={`${linkFile(k.fileId)}${trang ? `#page=${trang}` : ""}`} target="_blank" rel="noreferrer"><ExternalLink /> Mở file gốc{k.trang ? ` (tr. ${k.trang})` : ""}</a>
    </Button>
  )
}

export function KetQua({ k, loai }: { k: LanKiemDinh; loai: Loai }) {
  if (!k.hangMuc && !k.saiSoCongTo && !k.saiSoTuTi)
    return (
      <p className="text-muted-foreground text-sm">
        {k.nguon === "Bảng theo dõi" ? "Lần này lấy từ bảng theo dõi, chưa có giấy chứng nhận nên chưa có kết quả chi tiết. Đẩy GCN lên để bổ sung." : "Giấy này không có hạng mục và bảng sai số."}
        {" "}<MoFileGoc k={k} nho />
      </p>
    )
  return (
    <div className="flex flex-col gap-4">
      <Card size="sm">
        <CardHeader><CardTitle className="flex flex-wrap items-center gap-2">{k.nguon === "Biên bản" ? "Biên bản kiểm định" : "Giấy chứng nhận kiểm định"} {fmt(k.ngayThucHien ?? k.ngayCap)}<span className="ml-auto" /><MoFileGoc k={k} /></CardTitle>
          <CardDescription>{[k.soGcn, k.phuongPhap, k.donVi, k.soTem && `Tem ${k.soTem}`].filter(Boolean).join(" · ")}{k.nguon === "Biên bản" ? " · Biên bản không ghi số GCN và hiệu lực" : ""}</CardDescription></CardHeader>
        {k.thongTin && <CardContent className="grid gap-x-6 text-sm @3xl/main:grid-cols-2">{k.thongTin.filter(([, v]) => v).map(([n, v]) => <Muc key={n} nhan={n} gt={v} />)}</CardContent>}
      </Card>
      {k.hangMuc && (
        <Card size="sm">
          <CardHeader><CardTitle>Hạng mục kiểm tra</CardTitle></CardHeader>
          <CardContent className="grid gap-x-6 @3xl/main:grid-cols-2">
            {k.hangMuc.map((h) => (
              <div key={h.ten} className="flex justify-between gap-3 border-b py-1.5 text-sm last:border-0">
                <span>{h.ten}</span>{h.kq.startsWith("Không") ? <NhanDo>{h.kq}</NhanDo> : <span className="font-medium">{h.kq}</span>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {loai === "Công tơ" && k.saiSoCongTo && (
        <Card size="sm">
          <CardHeader><CardTitle>Sai số cơ bản ({k.saiSoCongTo.length} điểm)</CardTitle><CardDescription>Sai số (%) theo chiều Giao và Nhận</CardDescription></CardHeader>
          <CardContent className="max-h-80 overflow-y-auto">
            <Table>
              <TableHeader><TableRow>{["Stt", "Điện áp", "Tải (%In)", "Pha", "Cos", "Giao Wh", "Giao Varh", "Nhận Wh", "Nhận Varh"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {k.saiSoCongTo.map((r) => (
                  <TableRow key={r.stt}>{[r.stt, r.u, r.tai, r.pha, r.pf, r.wh1, r.varh1, r.wh2 ?? "", r.varh2 ?? ""].map((v, i) => <TableCell key={i} className="tabular-nums">{v}</TableCell>)}</TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
      {loai !== "Công tơ" && k.saiSoTuTi && (
        <Card size="sm">
          <CardHeader><CardTitle>Sai số tỷ số F (%) và góc δ (phút)</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow>{["Cuộn", "Dung lượng", `Mức (%${loai === "TI" ? "In" : "Un"})`, "F (%)", "δ (phút)"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {k.saiSoTuTi.map((r, i) => <TableRow key={i}>{[r.cuon, r.dungLuong, r.muc, r.f, r.d].map((v, j) => <TableCell key={j} className="tabular-nums">{v}</TableCell>)}</TableRow>)}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ---------- So sánh qua các năm ----------
// ---------- So sánh sai số qua các lần kiểm định ----------
const so = (s?: string) => (s && s !== "/" ? Number(s.replace(",", ".").replace("+", "")) : undefined)
const ghiSo = (n?: number, dau = false) => (n === undefined ? "—" : `${dau && n > 0 ? "+" : ""}${n.toFixed(3).replace(".", ",")}`)
const ngayCua = (k: LanKiemDinh) => k.ngayThucHien ?? k.ngayCap ?? ""
type DiemDo = { key: string; nhan: string }
const DL_CT = [["wh1", "Giao – Wh (%)"], ["varh1", "Giao – Varh (%)"], ["wh2", "Nhận – Wh (%)"], ["varh2", "Nhận – Varh (%)"]] as const
const DL_TT = [["f", "Sai số tỉ số F (%)"], ["d", "Sai số góc δ (phút)"]] as const
const pfChuan = (pf: string) => pf.replace(".", ",")
const keyCT = (r: { u: string; pha: string; tai: string; pf: string }) => `${r.u && r.u !== "100" ? `U${r.u}|` : ""}${r.pha}|${r.tai}|${pfChuan(r.pf)}`
const nhanCT = (r: { u: string; pha: string; tai: string; pf: string }) =>
  `${r.pha} · ${r.tai === "Imax" ? "Imax" : `${r.tai}% In`} · cos ${pfChuan(r.pf)}${r.u && r.u !== "100" ? ` · U ${r.u}` : ""}`
/** Dung lượng quy về % định mức: 30 VA ↔ 100 %, 7,5 VA ↔ 25 % (giấy 2024 ghi %, biên bản 2026 ghi VA) */
const phanTramDL = (k: LanKiemDinh, cuon: string, dl: string) => {
  if (dl.endsWith("%")) return dl
  const ds = (k.saiSoTuTi ?? []).filter((r) => r.cuon === cuon).map((r) => parseFloat(r.dungLuong.replace(",", ".")))
  return `${Math.round((parseFloat(dl.replace(",", ".")) / Math.max(...ds)) * 100)}%`
}

export function SoSanh({ d }: { d: Dong }) {
  const { nguongTroi } = useStore()
  const lan = [...d.lichSu].filter((k) => k.saiSoTuTi || k.saiSoCongTo).reverse() // cũ → mới
  const ct = d.loai === "Công tơ"
  const [che, setChe] = useState<"hai" | "nhieu">("hai")
  const [goc, setGoc] = useState(Math.max(0, lan.length - 2))
  const [moi, setMoi] = useState(lan.length - 1)
  const [chonNhieu, setChonNhieu] = useState<number[]>(lan.map((_, i) => i))
  const [dl, setDl] = useState<string>(ct ? "wh1" : "f")
  const cacCuon = [...new Set(lan.flatMap((k) => (k.saiSoTuTi ?? []).map((r) => r.cuon)))]
  const [cuon, setCuon] = useState(cacCuon[0] ?? "")
  const [diemChon, setDiemChon] = useState<string>()
  if (lan.length < 2)
    return (
      <p className="text-muted-foreground text-sm">
        Cần ít nhất 2 lần kiểm định có bảng sai số. Hiện có {lan.length} lần. Đẩy thêm giấy hoặc biên bản các năm trước (ví dụ 2020, 2021) để so sánh.
      </p>
    )
  const nhanLan = (i: number) => {
    const k = lan[i], n = ngayCua(k).split("/")[2]
    const trung = lan.filter((x) => ngayCua(x).split("/")[2] === n).length > 1
    return `${trung ? fmt(ngayCua(k)) : n}${k.thu ? " (thử)" : ""}`
  }
  const chon = che === "hai" ? [...new Set([goc, moi])].sort((a, b) => a - b) : [...chonNhieu].sort((a, b) => a - b)
  // điểm đo và giá trị theo từng lần
  const giaTri = (k: LanKiemDinh): Map<string, number | undefined> => {
    const m = new Map<string, number | undefined>()
    if (ct) for (const r of k.saiSoCongTo ?? []) m.set(keyCT(r), so(r[dl as "wh1"]))
    else for (const r of (k.saiSoTuTi ?? []).filter((r) => r.cuon === cuon)) m.set(`${phanTramDL(k, r.cuon, r.dungLuong)}|${r.muc}`, so(r[dl as "f"]))
    return m
  }
  const bang = lan.map(giaTri)
  const diem: DiemDo[] = []
  for (const k of lan) {
    if (ct) for (const r of k.saiSoCongTo ?? []) { if (!diem.some((x) => x.key === keyCT(r))) diem.push({ key: keyCT(r), nhan: nhanCT(r) }) }
    else for (const r of (k.saiSoTuTi ?? []).filter((r) => r.cuon === cuon)) {
      const key = `${phanTramDL(k, r.cuon, r.dungLuong)}|${r.muc}`
      if (!diem.some((x) => x.key === key)) diem.push({ key, nhan: `${key.split("|")[0]} dung lượng · ${r.muc} ${d.loai === "TI" ? "In" : "Un"}` })
    }
  }
  const dau = chon[0], cuoi = chon[chon.length - 1]
  const coSo = (key: string) => chon.some((i) => bang[i].get(key) !== undefined)
  diem.splice(0, diem.length, ...diem.filter((p) => coSo(p.key)))
  const nguong = dl === "d" ? nguongTroi.phut : nguongTroi.pct
  const dong = diem.map((p) => {
    const a = bang[dau].get(p.key), b = bang[cuoi].get(p.key)
    return { ...p, delta: a === undefined || b === undefined ? undefined : Math.round((b - a) * 1000) / 1000 }
  })
  const coDelta = dong.filter((x) => x.delta !== undefined)
  const vuot = coDelta.filter((x) => Math.abs(x.delta!) >= nguong - 1e-9)
  const lonNhat = coDelta.reduce<(typeof dong)[number] | undefined>((a, x) => (!a || Math.abs(x.delta!) > Math.abs(a.delta!) ? x : a), undefined)
  const tk = (i: number) => {
    const v = [...bang[i].values()].filter((x): x is number => x !== undefined)
    return { max: v.length ? Math.max(...v.map(Math.abs)) : undefined, tb: v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined, n: v.length }
  }
  const MAU_DUONG = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]
  const cfg = Object.fromEntries(chon.map((i, j) => [`l${i}`, { label: nhanLan(i), color: MAU_DUONG[j % 5] }])) satisfies ChartConfig
  const duLieu = diem.map((p, j) => ({ stt: j + 1, nhan: p.nhan, ...Object.fromEntries(chon.map((i) => [`l${i}`, bang[i].get(p.key)])) }))
  const diemXem = diem.find((p) => p.key === diemChon) ?? (lonNhat ? diem.find((p) => p.key === lonNhat.key) : diem[0])!
  const xuHuong = lan.map((_, i) => ({ nam: nhanLan(i), v: bang[i].get(diemXem.key) }))
  const tenDL = (ct ? DL_CT : DL_TT).find(([k]) => k === dl)![1]
  return (
    <div className="flex flex-col gap-4">
      <Card size="sm">
        <CardContent className="flex flex-wrap items-end gap-3">
          <Field className="w-auto">
            <FieldLabel>Cách so</FieldLabel>
            <ToggleGroup type="single" variant="outline" value={che} onValueChange={(v) => v && setChe(v as "hai" | "nhieu")}>
              <ToggleGroupItem value="hai">Hai lần</ToggleGroupItem><ToggleGroupItem value="nhieu">Nhiều lần</ToggleGroupItem>
            </ToggleGroup>
          </Field>
          {che === "hai" ? (<>
            <Field className="w-auto"><FieldLabel>Lần gốc</FieldLabel>
              <NativeSelect value={String(goc)} onChange={(e) => setGoc(Number(e.target.value))}>{lan.map((_, i) => <NativeSelectOption key={i} value={String(i)}>{nhanLan(i)}</NativeSelectOption>)}</NativeSelect></Field>
            <Field className="w-auto"><FieldLabel>So với lần</FieldLabel>
              <NativeSelect value={String(moi)} onChange={(e) => setMoi(Number(e.target.value))}>{lan.map((_, i) => <NativeSelectOption key={i} value={String(i)}>{nhanLan(i)}</NativeSelectOption>)}</NativeSelect></Field>
          </>) : (
            <Field className="w-auto"><FieldLabel>Các lần đưa vào so sánh</FieldLabel>
              <div className="flex h-9 flex-wrap items-center gap-4">
                {lan.map((_, i) => (
                  <label key={i} className="flex items-center gap-1.5 text-sm">
                    <Checkbox checked={chonNhieu.includes(i)} onCheckedChange={(c) => setChonNhieu(c ? [...chonNhieu, i] : chonNhieu.length > 2 ? chonNhieu.filter((x) => x !== i) : chonNhieu)} />{nhanLan(i)}
                  </label>
                ))}
              </div>
            </Field>
          )}
          {!ct && (
            <Field className="w-auto"><FieldLabel>Cuộn</FieldLabel>
              <NativeSelect value={cuon} onChange={(e) => setCuon(e.target.value)}>{cacCuon.map((c) => <NativeSelectOption key={c} value={c}>{c}</NativeSelectOption>)}</NativeSelect></Field>
          )}
          <Field className="w-auto"><FieldLabel>Đại lượng</FieldLabel>
            <NativeSelect value={dl} onChange={(e) => setDl(e.target.value)}>{(ct ? DL_CT : DL_TT).map(([k, n]) => <NativeSelectOption key={k} value={k}>{n}</NativeSelectOption>)}</NativeSelect></Field>
        </CardContent>
      </Card>

      <div className="grid gap-3 @3xl/main:grid-cols-4">
        {chon.map((i) => { const t = tk(i); return (
          <Card key={i} size="sm"><CardHeader><CardDescription>Năm {nhanLan(i)} · lớn nhất (trị tuyệt đối)</CardDescription><CardTitle className="text-2xl tabular-nums">{ghiSo(t.max)}</CardTitle></CardHeader>
            <CardContent className="text-muted-foreground text-xs">Trung bình {ghiSo(t.tb, true)} · {t.n} điểm có số liệu</CardContent></Card>
        ) })}
        <Card size="sm"><CardHeader><CardDescription>Điểm thay đổi từ {ghiSo(nguong).replace(/0+$/, "").replace(/,$/, "")} trở lên ({nhanLan(dau)} → {nhanLan(cuoi)})</CardDescription><CardTitle className="text-2xl tabular-nums">{vuot.length} / {coDelta.length}</CardTitle></CardHeader>
          <CardContent className="text-muted-foreground text-xs">{lonNhat ? `Nhiều nhất: ${lonNhat.nhan}, ${ghiSo(lonNhat.delta, true)}` : "Không có điểm chung"}</CardContent></Card>
      </div>

      <Card size="sm">
        <CardHeader><CardTitle>{tenDL} tại từng điểm đo</CardTitle><CardDescription>Mỗi đường là một lần kiểm định. Điểm không đo (/) bị bỏ qua.</CardDescription></CardHeader>
        <CardContent>
          <ChartContainer config={cfg} className="h-64 w-full">
            <LineChart data={duLieu} margin={{ left: 8, right: 16, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="stt" tickLine={false} axisLine={false} interval={0} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => v.toFixed(2).replace(".", ",")} domain={["auto", "auto"]} />
              <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `${p?.[0]?.payload?.stt}. ${p?.[0]?.payload?.nhan ?? ""}`} />} />
              <ChartLegend content={<ChartLegendContent />} />
              {chon.map((i) => <Line key={i} dataKey={`l${i}`} stroke={`var(--color-l${i})`} strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} isAnimationActive={false} />)}
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 @5xl/main:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card size="sm">
          <CardHeader><CardTitle>Bảng so sánh tại cùng điểm đo</CardTitle>
            <CardDescription>Chênh lệch = {nhanLan(cuoi)} trừ {nhanLan(dau)}. Ô vàng: thay đổi từ ngưỡng trở lên (đặt trong Cài đặt). Bấm một dòng để xem xu hướng.</CardDescription></CardHeader>
          <CardContent className="max-h-[480px] overflow-y-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>#</TableHead><TableHead>Điểm đo</TableHead>
                {chon.map((i) => <TableHead key={i} className="text-right">{nhanLan(i)}</TableHead>)}
                <TableHead className="text-right">Chênh lệch</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {dong.map((p, j) => (
                  <TableRow key={p.key} className="cursor-pointer" data-state={p.key === diemXem.key ? "selected" : undefined} onClick={() => setDiemChon(p.key)}>
                    <TableCell className="text-muted-foreground">{j + 1}</TableCell><TableCell>{p.nhan}</TableCell>
                    {chon.map((i) => <TableCell key={i} className="text-right tabular-nums">{ghiSo(bang[i].get(p.key))}</TableCell>)}
                    <TableCell className="text-right tabular-nums">
                      {p.delta !== undefined && Math.abs(p.delta) >= nguong - 1e-9 ? <Badge className="bg-amber-100 text-amber-900">{ghiSo(p.delta, true)}</Badge> : <span className="font-medium">{ghiSo(p.delta, true)}</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader><CardTitle>Xu hướng một điểm qua mọi lần</CardTitle><CardDescription>{diemXem.nhan} · {tenDL}</CardDescription></CardHeader>
          <CardContent>
            <ChartContainer config={{ v: { label: tenDL, color: "var(--chart-1)" } }} className="h-52 w-full">
              <LineChart data={xuHuong} margin={{ left: 8, right: 16, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="nam" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => v.toFixed(2).replace(".", ",")} domain={["auto", "auto"]} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line dataKey="v" stroke="var(--color-v)" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
              </LineChart>
            </ChartContainer>
            <p className="text-muted-foreground mt-2 text-xs">
              {ct ? "Ghép điểm theo Pha + %In + cos. Giấy 2024 ghi \"Wh, Varh, Wh (2), Varh (2)\" được hiểu là Giao, Nhận như biên bản 2026." : "Ghép điểm theo Cuộn + % dung lượng + mức. Dung lượng quy về %: 30 VA = 100 %, 7,5 VA = 25 %."}
              {" "}Chỉ so các lần của thiết bị số chế tạo {d.soCheTao}; thiết bị đã thay xem ở Lịch sử thay thế.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ---------- Chi tiết thiết bị ----------
const Muc = ({ nhan, gt }: { nhan: string; gt?: string }) =>
  gt ? <div className="flex justify-between gap-4 border-b py-1.5 text-sm last:border-0"><span className="text-muted-foreground">{nhan}</span><span className="text-right font-medium">{gt}</span></div> : null

export function ChiTiet({ d }: { d: Dong }) {
  const [lanChon, setLanChon] = useState(0)
  const [the, setThe] = useState(useStore().the ?? new URLSearchParams(location.search).get("the") ?? "tt")
  const tt0 = tomTat(d.lichSu[0])
  // Các lần để xem kết quả: thiết bị đang lắp, rồi các thiết bị đã tháo
  const cacLan = [
    ...d.lichSu.map((l) => ({ l, nhan: "" })),
    ...(d.thayThe ?? []).flatMap((x) => x.lichSu.map((l) => ({ l, nhan: ` · thiết bị đã tháo ${x.soCheTao}` }))),
  ]
  const k = cacLan[lanChon]?.l ?? d.lichSu[0]
  const ten = `${d.ten.startsWith(d.loai) ? "" : `${d.loai} `}${d.ten}${d.pha ? ` pha ${d.pha}` : ""}`
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-semibold">{ten}</h2>
        <span className="text-muted-foreground text-sm">{d.nhaMay} · Số chế tạo {d.soCheTao}</span>
        <CacNhan d={d} />
        <span className="ml-auto" />
        <NutSua d={d} />
      </div>
      {d.canXem && <p className="text-sm"><NhanCanXem /> {d.canXem}</p>}
      <Tabs value={the} onValueChange={setThe}>
        <TabsList>
          <TabsTrigger value="tt">Thông tin</TabsTrigger>
          <TabsTrigger value="kq">Kết quả kiểm định</TabsTrigger>
          <TabsTrigger value="ss">So sánh qua các năm</TabsTrigger>
        </TabsList>
        <TabsContent value="tt" className="mt-3 flex flex-col gap-4">
          <div className="grid gap-4 @3xl/main:grid-cols-2">
            <Card size="sm">
              <CardHeader><CardTitle>Thiết bị</CardTitle></CardHeader>
              <CardContent>
                <Muc nhan="Nhà máy" gt={d.nhaMay} /><Muc nhan="Vị trí lắp đặt" gt={d.viTri} /><Muc nhan="Tên thiết bị · Pha" gt={`${d.ten}${d.pha ? ` · ${d.pha}` : ""}`} />
                <Muc nhan="Tính chất" gt={d.tinhChat} /><Muc nhan="Loại công tơ" gt={d.hang} /><Muc nhan="Kiểu" gt={d.kieu} /><Muc nhan="Nhà sản xuất" gt={d.nsx} />
                <Muc nhan="Số chế tạo" gt={d.soCheTao} /><Muc nhan="Hệ số nhân" gt={d.heSoNhan} /><Muc nhan="CT ratio" gt={d.ct} /><Muc nhan="PT ratio" gt={d.pt} />
                <Muc nhan="Tỷ số" gt={d.tySo} /><Muc nhan="Dung lượng" gt={d.dungLuong} /><Muc nhan="Cấp chính xác" gt={d.capChinhXac} />
              </CardContent>
            </Card>
            <Card size="sm">
              <CardHeader><CardTitle>Hạn và phê duyệt mẫu</CardTitle></CardHeader>
              <CardContent>
                <Muc nhan="Hạn kiểm định" gt={d.han ? `${fmt(d.han)} (${chuConLai(d.ngay)})` : "Chưa có"} /><Muc nhan="Nguồn của hạn" gt={d.hanNguon} />
                <Muc nhan="Ngày kiểm định gần nhất" gt={fmt(d.lichSu[0]?.ngayThucHien)} /><Muc nhan="Số tem kiểm định" gt={d.lichSu[0]?.soTem} />
                <Muc nhan="Kế hoạch kiểm định" gt={fmt(d.keHoach)} />
                <Muc nhan="Hạn phê duyệt mẫu" gt={d.pdm ? `${fmt(d.pdm)}${d.pdmHet ? " (đã hết hạn)" : ""}` : undefined} /><Muc nhan="Số QĐ phê duyệt mẫu" gt={d.soQdPdm} /><Muc nhan="Kế hoạch phê duyệt mẫu" gt={d.keHoachPdm} />
              </CardContent>
            </Card>
          </div>
          <Card size="sm">
            <CardHeader><CardTitle>Kết quả kiểm định gần nhất</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              {tt0 ? (<>
                <span>Kết luận: {tt0.ketLuan === "Không đạt" ? <NhanDo>Không đạt</NhanDo> : <span className="font-medium">{tt0.ketLuan}</span>}</span>
                {tt0.hangMuc && <span>{tt0.hangMuc}{tt0.hmKhongDat.length ? ` (không đạt: ${tt0.hmKhongDat.join(", ")})` : ""}</span>}
                {tt0.saiSo && <span>{tt0.saiSo[0].toUpperCase() + tt0.saiSo.slice(1)}</span>}
                <span className="text-muted-foreground">{[d.lichSu[0].nguon === "Biên bản" ? `Biên bản ${fmt(d.lichSu[0].ngayThucHien)}` : d.lichSu[0].soGcn, d.lichSu[0].phuongPhap].filter(Boolean).join(" · ")}</span>
                <Button className="ml-auto" variant="outline" size="sm" onClick={() => { setLanChon(0); setThe("kq") }}>Xem đầy đủ kết quả</Button>
              </>) : <span className="text-muted-foreground">Chưa có giấy chứng nhận nên chưa có kết quả. Đẩy GCN hoặc trang kết quả lên để bổ sung.</span>}
            </CardContent>
          </Card>
          {d.thayThe?.length ? (
            <Card size="sm">
              <CardHeader><CardTitle>Lịch sử thay thế</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>{["Số chế tạo", "Kiểu", "Lắp từ", "Tháo ngày", "Kết luận lần cuối", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
                  <TableBody>
                    {d.thayThe.map((x) => {
                      const i = cacLan.findIndex((c) => c.l === x.lichSu[0])
                      return (
                        <TableRow key={x.soCheTao}>
                          <TableCell className="font-medium">{x.soCheTao}</TableCell><TableCell>{x.kieu}</TableCell><TableCell>{fmt(x.tu) || "—"}</TableCell><TableCell>{fmt(x.den) || "—"}</TableCell>
                          <TableCell>{x.ketLuan === "Không đạt" ? <NhanDo>Không đạt</NhanDo> : x.ketLuan}</TableCell>
                          <TableCell>{i >= 0 && <Button variant="link" size="sm" onClick={() => { setLanChon(i); setThe("kq") }}>Xem kết quả ({x.lichSu.length} lần)</Button>}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}
          <Card size="sm">
            <CardHeader><CardTitle>Lịch sử kiểm định ({d.lichSu.length} lần)</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow>{["Ngày thực hiện", "Nguồn", "Số GCN", "Số tem", "Hiệu lực đến", "Kết luận", "", ""].map((h, i) => <TableHead key={i}>{h}</TableHead>)}</TableRow></TableHeader>
                <TableBody>
                  {d.lichSu.map((l, i) => (
                    <TableRow key={i}>
                      <TableCell>{fmt(l.ngayThucHien) || `cấp ${fmt(l.ngayCap)}`}</TableCell><TableCell>{l.nguon}</TableCell><TableCell>{l.soGcn}</TableCell><TableCell>{l.soTem}</TableCell>
                      <TableCell>{fmt(l.hieuLucDen)}</TableCell><TableCell>{l.ketLuan === "Không đạt" ? <NhanDo>Không đạt</NhanDo> : l.ketLuan}</TableCell>
                      <TableCell>{(l.hangMuc || l.saiSoCongTo || l.saiSoTuTi) && <Button variant="link" size="sm" onClick={() => { setLanChon(i); setThe("kq") }}>Xem kết quả</Button>}</TableCell>
                      <TableCell><MoFileGoc k={l} nho /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="kq" className="mt-3 flex flex-col gap-3">
          {cacLan.length > 1 && (
            <NativeSelect value={String(lanChon)} onChange={(e) => setLanChon(Number(e.target.value))}>
              {cacLan.map(({ l, nhan }, i) => <NativeSelectOption key={i} value={String(i)}>Lần {fmt(l.ngayThucHien) || `cấp ${fmt(l.ngayCap)}`} · {l.nguon}{l.soGcn ? ` ${l.soGcn}` : ""}{nhan}</NativeSelectOption>)}
            </NativeSelect>
          )}
          {k ? <KetQua k={k} loai={d.loai} /> : <p className="text-muted-foreground text-sm">Chưa có lần kiểm định nào.</p>}
        </TabsContent>
        <TabsContent value="ss" className="mt-3"><SoSanh d={d} /></TabsContent>
      </Tabs>
    </div>
  )
}

// ---------- Sửa các mục không có trên giấy ----------
const MUC_SUA: [keyof SuaTay, string][] = [["heSoNhan", "Hệ số nhân"], ["ct", "CT ratio"], ["pt", "PT ratio"], ["pdm", "Hạn phê duyệt mẫu (dd/mm/yyyy, \"Không\" hoặc \"Được miễn\")"], ["soQdPdm", "Số QĐ phê duyệt mẫu"], ["keHoachPdm", "Kế hoạch phê duyệt mẫu"]]
export function NutSua({ d }: { d: Dong }) {
  const [mo, setMo] = useState(false)
  const [dangLuu, setDangLuu] = useState(false)
  const [loi, setLoi] = useState("")
  const muc = MUC_SUA.filter(([k]) => d.loai === "Công tơ" || !["heSoNhan", "ct", "pt"].includes(k))
  const [v, setV] = useState<Record<string, string>>({})
  const luu = async () => {
    setDangLuu(true); setLoi("")
    try {
      await suaTay(d.id, Object.fromEntries(muc.map(([k]) => [k, v[k]?.trim() || null])))
      setMo(false); toast.success("Đã lưu")
    } catch (e) { setLoi((e as Error).message) } finally { setDangLuu(false) }
  }
  return (
    <Dialog open={mo} onOpenChange={(x) => { setMo(x); setLoi(""); if (x) setV(Object.fromEntries(muc.map(([k]) => [k, String(d[k] ?? "")]))) }}>
      <DialogTrigger asChild><Button variant="outline">Sửa</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sửa thông tin không có trên giấy</DialogTitle>
          <DialogDescription>Giấy kiểm định mới đẩy lên sẽ không ghi đè các mục này.</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          {muc.map(([k, nhan]) => (
            <Field key={k}><FieldLabel htmlFor={`sua-${k}`}>{nhan}</FieldLabel><Input id={`sua-${k}`} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>
          ))}
          {loi && <FieldDescription className="text-destructive">{loi}</FieldDescription>}
        </FieldGroup>
        <DialogFooter>
          <Button disabled={dangLuu} onClick={luu}>{dangLuu ? "Đang lưu…" : "Lưu"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
