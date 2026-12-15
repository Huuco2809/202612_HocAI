import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { ArrowRight, Check, ChevronLeft, ChevronRight, ExternalLink, FileUp, FolderUp, Pencil, RotateCw, Undo2, Upload } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  anhTrang, boQuaPhieu, capNhatPhieu, docLaiFile, guiFile, hoanTacNhatKy, layChiPhiAi, layLanDay, layNhatKy, linkFile, suaPhieu,
  type CanhBao, type ChiPhiAi, type TongChiPhi, type DongNhatKy, type FileTL, type LanDay, type Phieu, type ThayDoi, type TTPhieu,
} from "./data"
import { KetQua, moChiTiet, NhanCanXem, NhanDo } from "./parts"
import { taiDanhSach } from "./store"

// ---------- Nhãn trạng thái ----------
const MAU_TT: Record<TTPhieu, string> = {
  "Tự cập nhật": "bg-green-100 text-green-800", "Đã cập nhật": "bg-green-100 text-green-800", "Chờ xem": "bg-amber-100 text-amber-900",
  "Bỏ qua": "", "Trùng": "", "Lưu kèm": "", "Đã hoàn tác": "",
}
const TEN_TT: Record<TTPhieu, string> = {
  "Tự cập nhật": "Đã tự cập nhật", "Đã cập nhật": "Bạn đã duyệt", "Chờ xem": "Chờ bạn xem", "Bỏ qua": "Đã bỏ qua",
  "Trùng": "Trùng, không ghi", "Lưu kèm": "Lưu kèm file gốc", "Đã hoàn tác": "Đã hoàn tác",
}
const NhanTT = ({ tt }: { tt: TTPhieu }) =>
  MAU_TT[tt] ? <Badge className={MAU_TT[tt]}>{TEN_TT[tt]}</Badge> : <Badge variant="outline">{TEN_TT[tt]}</Badge>
const MAU_FILE: Record<FileTL["trangThai"], string> = {
  "Chờ đọc": "", "Đang đọc": "bg-blue-100 text-blue-800", "Xong": "bg-green-100 text-green-800", "Lỗi": "bg-red-100 text-red-800", "Không đọc": "", "Đã đọc rồi": "bg-amber-100 text-amber-900",
}
const tenViTri = (p: Phieu) => (p.cachTim ?? "").replace(/ \([^)]*\)$/, "")
const loiCua = (e: unknown) => (e as Error).message

// ---------- Các ô AI đọc được (sửa được khi phiếu chờ xem) ----------
const O_SUA: [string, string][] = [
  ["loai_thiet_bi", "Loại thiết bị"], ["so_che_tao", "Số chế tạo"], ["so_san_xuat_trang_kq", "Số sản xuất"], ["so_gcn", "Số GCN"],
  ["so_gcn_trang_kq", "Số GCN trang kết quả"], ["kieu", "Kiểu"], ["nha_san_xuat", "Nhà sản xuất"], ["nam_san_xuat", "Năm sản xuất"],
  ["ty_so", "Tỷ số"], ["dung_luong", "Dung lượng"], ["cap_chinh_xac", "Cấp chính xác"], ["noi_su_dung", "Nơi sử dụng"],
  ["don_vi_kiem_dinh", "Đơn vị kiểm định"], ["phuong_phap", "Phương pháp"], ["ngay_thuc_hien", "Ngày thực hiện"], ["ngay_cap", "Ngày cấp"],
  ["hieu_luc_den", "Hiệu lực đến"], ["so_tem", "Số tem"], ["ket_luan", "Kết luận"],
]
/** Cảnh báo chỉ vào ô nào (theo tên ô hoặc khóa) */
const oCua = (c: CanhBao) => O_SUA.find(([k, n]) => c.o === n || c.o === k)?.[0]

// ---------- Đọc file khi kéo thả cả thư mục ----------
type FileDay = { file: File; duongDan: string }
async function docMuc(e: FileSystemEntry, ra: FileDay[]) {
  if (e.isFile) {
    const f = await new Promise<File>((ok, loi) => (e as FileSystemFileEntry).file(ok, loi))
    ra.push({ file: f, duongDan: e.fullPath.replace(/^\//, "") })
  } else if (e.isDirectory) {
    const r = (e as FileSystemDirectoryEntry).createReader()
    for (;;) {
      const con = await new Promise<FileSystemEntry[]>((ok, loi) => r.readEntries(ok, loi))
      if (!con.length) break
      for (const c of con) await docMuc(c, ra)
    }
  }
}
async function fileTuKeoTha(dt: DataTransfer): Promise<FileDay[]> {
  const muc = [...dt.items].map((i) => i.webkitGetAsEntry?.()).filter((x): x is FileSystemEntry => !!x)
  if (!muc.length) return [...dt.files].map((f) => ({ file: f, duongDan: f.name }))
  const ra: FileDay[] = []
  for (const m of muc) await docMuc(m, ra)
  return ra
}

// ---------- Dữ liệu màn hình ----------
function useTaiLen() {
  const [lan, setLan] = useState<LanDay>()
  const [loi, setLoi] = useState<string>()
  const [dangGui, setDangGui] = useState(false)
  const [nhatKy, setNhatKy] = useState<DongNhatKy[]>()
  const dot = useRef<string | undefined>(undefined)
  const tai = useCallback(async () => {
    try { setLan(await layLanDay(dot.current)); setLoi(undefined) } catch (e) { setLoi(loiCua(e)) }
  }, [])
  const taiNhatKy = useCallback(async () => {
    try { setNhatKy(await layNhatKy()) } catch (e) { toast.error(loiCua(e)) }
  }, [])
  const dangDoc = !!lan?.files.some((f) => f.trangThai === "Chờ đọc" || f.trangThai === "Đang đọc")
  useEffect(() => { tai() }, [tai])
  // AI đang đọc: hỏi lại mỗi 2 giây; đọc xong thì làm mới sổ thiết bị
  const truoc = useRef(false)
  useEffect(() => {
    if (truoc.current && !dangDoc) { taiDanhSach(); taiNhatKy() }
    truoc.current = dangDoc
    if (!dangDoc) return
    const t = setInterval(tai, 2000)
    return () => clearInterval(t)
  }, [dangDoc, tai, taiNhatKy])
  const gui = async (ds: FileDay[]) => {
    if (!ds.length) return
    setDangGui(true)
    try {
      const r = await guiFile(ds)
      dot.current = r.dot
      await tai()
      toast.success(`Đã nhận ${ds.length} file, AI đang đọc`)
    } catch (e) { toast.error(loiCua(e)) } finally { setDangGui(false) }
  }
  /** Làm một thao tác rồi tải lại mọi thứ liên quan */
  const lam = async (viec: () => Promise<unknown>, bao?: string) => {
    try {
      await viec()
      if (bao) toast.success(bao)
      return true
    } catch (e) { toast.error(loiCua(e)); return false } finally { await tai(); taiDanhSach(); if (nhatKy) taiNhatKy() }
  }
  return { lan, loi, tai, dangGui, dangDoc, gui, lam, nhatKy, taiNhatKy }
}
type Ctx = ReturnType<typeof useTaiLen>

// ---------- Vùng kéo thả ----------
function VungTaiLen({ c }: { c: Ctx }) {
  const [keo, setKeo] = useState(false)
  const chonFile = useRef<HTMLInputElement>(null)
  const chonThuMuc = useRef<HTMLInputElement>(null)
  const tuInput = (fs: FileList | null) => c.gui([...(fs ?? [])].map((f) => ({ file: f, duongDan: f.webkitRelativePath || f.name })))
  const ban = c.dangGui || c.dangDoc
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center ${keo ? "border-primary bg-primary/5" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setKeo(true) }}
      onDragLeave={() => setKeo(false)}
      onDrop={async (e) => { e.preventDefault(); setKeo(false); c.gui(await fileTuKeoTha(e.dataTransfer)) }}
    >
      {ban ? <Spinner className="size-6" /> : <FileUp className="text-muted-foreground size-7" />}
      <div className="text-sm font-medium">{c.dangGui ? "Đang gửi file…" : c.dangDoc ? "AI đang đọc file…" : "Kéo thả file hoặc cả thư mục vào đây"}</div>
      <div className="text-muted-foreground text-xs">PDF (kể cả bản scan) hoặc Word. Một file có thể chứa nhiều giấy.</div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant="outline" disabled={c.dangGui} onClick={() => chonFile.current?.click()}><Upload /> Chọn file</Button>
        <Button size="sm" variant="outline" disabled={c.dangGui} onClick={() => chonThuMuc.current?.click()}><FolderUp /> Chọn thư mục</Button>
      </div>
      <input ref={chonFile} type="file" multiple accept=".pdf,.docx,.doc" hidden onChange={(e) => { tuInput(e.target.files); e.target.value = "" }} />
      <input ref={chonThuMuc} type="file" hidden {...{ webkitdirectory: "", directory: "" }} onChange={(e) => { tuInput(e.target.files); e.target.value = "" }} />
    </div>
  )
}

// ---------- Các file của lần đẩy ----------
function DanhSachFile({ c }: { c: Ctx }) {
  const files = c.lan?.files ?? []
  if (!files.length) return null
  const xong = files.filter((f) => !["Chờ đọc", "Đang đọc"].includes(f.trangThai)).length
  return (
    <div className="flex flex-col gap-1">
      <div className="text-muted-foreground text-sm font-medium">Lần đẩy lúc {files[0].luc} · đọc xong {xong}/{files.length} file</div>
      <ItemGroup className="gap-1">
        {files.map((f) => (
          <Item key={f.id} size="sm" variant="outline">
            <ItemContent>
              <ItemTitle className="break-all">{f.ten}</ItemTitle>
              {f.loi && <ItemDescription className={`[overflow-wrap:anywhere] ${f.trangThai === "Lỗi" ? "text-destructive" : ""}`}>{f.loi}</ItemDescription>}
            </ItemContent>
            <ItemActions className="flex-col items-end">
              {MAU_FILE[f.trangThai] ? <Badge className={MAU_FILE[f.trangThai]}>{f.trangThai === "Đang đọc" && <Spinner />}{f.trangThai}</Badge> : <Badge variant="outline">{f.trangThai}</Badge>}
              {(f.trangThai === "Lỗi" || f.trangThai === "Đã đọc rồi") && <Button size="sm" variant="outline" onClick={() => c.lam(() => docLaiFile(f.id))}><RotateCw /> Đọc lại</Button>}
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </div>
  )
}

// ---------- Ảnh trang gốc ----------
function AnhTrang({ p }: { p: Phieu }) {
  const [a, b] = (p.trang ?? "1").split("–").map(Number)
  const [so, setSo] = useState(a || 1)
  const cuoi = b || a || 1
  if (!p.file.toLowerCase().endsWith(".pdf"))
    return (
      <div className="bg-muted/40 text-muted-foreground flex flex-col items-center gap-2 rounded-lg border p-6 text-center text-sm">
        File Word không có ảnh trang.
        <Button asChild size="sm" variant="outline"><a href={linkFile(p.fileId)} target="_blank" rel="noreferrer"><ExternalLink /> Mở file gốc</a></Button>
      </div>
    )
  return (
    <div className="flex flex-col gap-2">
      <a href={`${linkFile(p.fileId)}#page=${so}`} target="_blank" rel="noreferrer" title="Mở file gốc ở trang này">
        <img src={anhTrang(p.fileId, so)} alt={`Trang ${so} của ${p.file}`} className="w-full rounded-lg border bg-white" />
      </a>
      <div className="flex items-center justify-between gap-2 text-xs">
        <Button variant="outline" size="icon-sm" aria-label="Trang trước" disabled={so <= a} onClick={() => setSo(so - 1)}><ChevronLeft /></Button>
        <span className="text-muted-foreground text-center">{p.file} · trang {so}{cuoi > a ? ` (giấy này: ${p.trang})` : ""}</span>
        <Button variant="outline" size="icon-sm" aria-label="Trang sau" disabled={so >= cuoi} onClick={() => setSo(so + 1)}><ChevronRight /></Button>
      </div>
    </div>
  )
}

// ---------- Bảng thay đổi cũ → mới ----------
function BangThayDoi({ ds, cho }: { ds: ThayDoi[]; cho: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm font-medium">{cho ? "Sẽ thay đổi khi cập nhật" : "Đã thay đổi"}</div>
      {ds.length === 0 ? <p className="text-muted-foreground text-sm">Không có thông tin nào thay đổi.</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>Mục</TableHead><TableHead>Trong sổ</TableHead><TableHead /><TableHead>{cho ? "Sau cập nhật" : "Mới"}</TableHead></TableRow></TableHeader>
          <TableBody>
            {ds.map((t) => (
              <TableRow key={t.muc}>
                <TableCell className="whitespace-normal">{t.muc}</TableCell>
                <TableCell className="text-muted-foreground whitespace-normal [overflow-wrap:anywhere]">{t.cu || "—"}</TableCell>
                <TableCell><ArrowRight className="text-muted-foreground size-4" /></TableCell>
                <TableCell className="font-medium whitespace-normal [overflow-wrap:anywhere]">{t.moi || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

// ---------- Nội dung một phiếu ----------
const chuoi = (v: unknown) => (v === null || v === undefined ? "" : String(v))
function NoiDung({ p, c }: { p: Phieu; c: Ctx }) {
  const cho = p.trangThai === "Chờ xem"
  const [sua, setSua] = useState<Record<string, string>>({})
  const [moTatCa, setMoTatCa] = useState(false)
  const [ban, setBan] = useState(false)
  const oCanhBao = [...new Set(p.canhBao.map(oCua).filter((x): x is string => !!x))]
  const oHien = moTatCa ? O_SUA.map(([k]) => k) : oCanhBao
  const daDoi = Object.keys(sua).filter((k) => sua[k] !== chuoi(p.duLieu[k]))
  const giaTri = (k: string) => (k in sua ? sua[k] : chuoi(p.duLieu[k]))
  const luuSua = async () => {
    if (!daDoi.length) return true
    const ok = await c.lam(() => suaPhieu(p.id, Object.fromEntries(daDoi.map((k) => [k, sua[k].trim() || null]))))
    if (ok) setSua({})
    return ok
  }
  const chay = async (f: () => Promise<unknown>) => { setBan(true); try { await f() } finally { setBan(false) } }
  const khongDat = p.lan?.ketLuan === "Không đạt"
  return (
    <div className="@container">
      <div className="grid items-start gap-5 @xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <AnhTrang key={p.id} p={p} />
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{p.tieuDe}</span>
            <Badge variant="secondary">{p.kieuGiay}</Badge>
            <NhanTT tt={p.trangThai} />
            {khongDat && <NhanDo>Không đạt</NhanDo>}
          </div>
          <div className="flex flex-col gap-1 text-sm">
            {p.viTriId
              ? <span>Vị trí: <button className="font-medium underline-offset-4 hover:underline" onClick={() => moChiTiet(p.viTriId!)}>{tenViTri(p)}</button>
                <span className="text-muted-foreground"> · {p.cachTim?.match(/\(([^)]*)\)$/)?.[1]}</span></span>
              : p.kieuGiay !== "Khác" && <span className="text-destructive">Chưa nhận ra vị trí.</span>}
            {p.ghiChu && <span className="text-muted-foreground">{p.ghiChu}</span>}
          </div>

          {p.canhBao.length > 0 && (
            <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <div className="flex flex-wrap items-center gap-2 text-sm font-medium"><NhanCanXem>Cần xem</NhanCanXem> {p.canhBao.length} điểm</div>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                {p.canhBao.map((x, i) => <li key={i}><span className="font-medium">{x.o}:</span> {x.ly_do}</li>)}
              </ul>
              {cho && oHien.length > 0 && (
                <div className="grid gap-3 @lg:grid-cols-2">
                  {oHien.map((k) => (
                    <Field key={k}>
                      <FieldLabel htmlFor={`o-${k}`} className="flex items-center gap-2">{O_SUA.find((x) => x[0] === k)?.[1]}{oCanhBao.includes(k) && <NhanCanXem />}</FieldLabel>
                      <Input id={`o-${k}`} className={oCanhBao.includes(k) ? "border-amber-400 bg-white" : "bg-white"} value={giaTri(k)} onChange={(e) => setSua({ ...sua, [k]: e.target.value })} />
                    </Field>
                  ))}
                </div>
              )}
              {cho && (
                <div className="flex flex-wrap gap-2">
                  {!moTatCa && <Button size="sm" variant="ghost" onClick={() => setMoTatCa(true)}><Pencil /> Sửa các ô khác</Button>}
                  {daDoi.length > 0 && <Button size="sm" variant="outline" disabled={ban} onClick={() => chay(luuSua)}>Lưu sửa và kiểm tra lại</Button>}
                </div>
              )}
              {cho && daDoi.length > 0 && <FieldDescription>Đã sửa {daDoi.length} ô. Bấm Cập nhật sẽ lưu sửa rồi cập nhật.</FieldDescription>}
            </div>
          )}
          {cho && p.canhBao.length === 0 && !moTatCa && <Button size="sm" variant="ghost" className="self-start" onClick={() => setMoTatCa(true)}><Pencil /> Sửa thông tin đọc được</Button>}
          {cho && p.canhBao.length === 0 && moTatCa && (
            <div className="grid gap-3 rounded-lg border p-3 @lg:grid-cols-2">
              {O_SUA.map(([k, n]) => <Field key={k}><FieldLabel htmlFor={`o-${k}`}>{n}</FieldLabel><Input id={`o-${k}`} value={giaTri(k)} onChange={(e) => setSua({ ...sua, [k]: e.target.value })} /></Field>)}
            </div>
          )}

          {p.kieuGiay !== "Khác" && p.viTriId && <BangThayDoi ds={p.thayDoi} cho={cho} />}

          {p.lan && (
            <Accordion type="single" collapsible className="rounded-lg border px-3">
              <AccordionItem value="o">
                <AccordionTrigger>Tất cả thông tin AI đọc được</AccordionTrigger>
                <AccordionContent>
                  <div className="grid gap-x-4 gap-y-2 text-sm @lg:grid-cols-2">
                    {O_SUA.map(([k, n]) => <div key={k}><span className="text-muted-foreground">{n}: </span>{chuoi(p.duLieu[k]) || "—"}</div>)}
                    {(p.lan.thongTin ?? []).map(([n, v]) => <div key={n}><span className="text-muted-foreground">{n}: </span>{v || "—"}</div>)}
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="kq" className="border-b-0">
                <AccordionTrigger>Hạng mục và sai số đọc được</AccordionTrigger>
                <AccordionContent><KetQua k={p.lan} loai={p.loai ?? "Công tơ"} /></AccordionContent>
              </AccordionItem>
            </Accordion>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            {cho && (<>
              <Button variant="ghost" disabled={ban} onClick={() => chay(() => c.lam(() => boQuaPhieu(p.id), "Đã bỏ qua – sổ không đổi"))}>Bỏ qua</Button>
              <Button disabled={ban} onClick={() => chay(async () => { if (await luuSua()) await c.lam(() => capNhatPhieu(p.id), `Đã cập nhật ${tenViTri(p)}`) })}>
                {ban ? <Spinner /> : <Check />} Cập nhật vào sổ
              </Button>
            </>)}
            {p.nhatKyId && (
              <Button variant="outline" disabled={ban} onClick={() => chay(() => c.lam(() => hoanTacNhatKy(p.nhatKyId!), `Đã hoàn tác – ${tenViTri(p)} trở lại như trước`))}><Undo2 /> Hoàn tác</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- Nhật ký ----------
function NhatKy({ c }: { c: Ctx }) {
  const { nhatKy, taiNhatKy } = c
  useEffect(() => { taiNhatKy() }, [taiNhatKy])
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nhật ký cập nhật</CardTitle>
        <CardDescription>Mọi thay đổi vào sổ từ file đẩy lên. Hoàn tác đưa vị trí về đúng như trước lần cập nhật đó. Một vị trí có nhiều lần thì hoàn tác lần mới nhất trước.</CardDescription>
      </CardHeader>
      <CardContent>
        {!nhatKy ? <div className="text-muted-foreground flex items-center gap-2 text-sm"><Spinner /> Đang tải…</div>
          : !nhatKy.length ? <p className="text-muted-foreground text-sm">Chưa có lần cập nhật nào.</p> : (
            <Table>
              <TableHeader><TableRow>{["Lúc", "Cách", "Người làm", "Phiếu", "Vị trí", "Thay đổi", "File", ""].map((h, i) => <TableHead key={i}>{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {nhatKy.map((d) => (
                  <TableRow key={d.id} className={d.daHoanTac ? "text-muted-foreground" : ""}>
                    <TableCell>{d.luc}</TableCell>
                    <TableCell>{d.cach}</TableCell>
                    <TableCell>{d.nguoi}{d.nguoiHoanTac && <div className="text-muted-foreground text-xs">Hoàn tác: {d.nguoiHoanTac}</div>}</TableCell>
                    <TableCell className="font-medium">{d.tieuDe}</TableCell>
                    <TableCell><button className="underline-offset-4 hover:underline" onClick={() => moChiTiet(d.viTriId)}>{d.viTri || d.viTriId}</button></TableCell>
                    <TableCell className="max-w-96 whitespace-normal text-xs">{d.thayDoi.map((t) => `${t.muc}: ${t.cu || "—"} → ${t.moi || "—"}`).join("; ") || "Không đổi"}</TableCell>
                    <TableCell className="text-xs">
                      {d.fileId ? <a className="underline-offset-4 hover:underline" href={`${linkFile(d.fileId)}${d.trang ? `#page=${d.trang.split("–")[0]}` : ""}`} target="_blank" rel="noreferrer">{d.file}{d.trang ? ` · tr. ${d.trang}` : ""}</a> : d.file}
                    </TableCell>
                    <TableCell>
                      {d.daHoanTac ? <span className="text-xs">Đã hoàn tác {d.lucHoanTac}</span>
                        : <Button size="sm" variant="outline" onClick={() => c.lam(() => hoanTacNhatKy(d.id), `Đã hoàn tác – ${d.viTri} trở lại như trước`)}><Undo2 /> Hoàn tác</Button>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
      </CardContent>
    </Card>
  )
}

// ---------- Chi phí AI ----------
const so = new Intl.NumberFormat("vi-VN")
const dong = (v?: number) => (v === undefined ? "chưa có giá" : `${so.format(Math.round(v))} đ`)
const usd = (v?: number) => (v === undefined ? "" : `${v.toLocaleString("vi-VN", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} USD`)
const TEN_TINH_NANG = { doc_file: "Đọc file", chat: "Hỏi đáp" }

function The({ ten, t }: { ten: string; t: TongChiPhi }) {
  return (
    <Card size="sm">
      <CardHeader><CardTitle className="text-muted-foreground text-xs font-normal">{ten}</CardTitle></CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tabular-nums">{dong(t.vnd)}</div>
        <div className="text-muted-foreground text-xs">{usd(t.usd)} · {so.format(t.luot)} lần gọi</div>
        <div className="text-muted-foreground text-xs">Vào {so.format(t.tokenVao)} · Ra {so.format(t.tokenRa)} token</div>
      </CardContent>
    </Card>
  )
}

function ChiPhiAiTab() {
  const [d, setD] = useState<ChiPhiAi>()
  const [loi, setLoi] = useState("")
  const tai = useCallback(() => { setLoi(""); layChiPhiAi().then(setD).catch((e) => setLoi(loiCua(e))) }, [])
  useEffect(tai, [tai])
  if (loi) return <Alert variant="destructive"><AlertTitle>Không tải được</AlertTitle><AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={tai}><RotateCw /> Thử lại</Button></AlertDescription></Alert>
  if (!d) return <div className="text-muted-foreground flex items-center gap-2 py-10"><Spinner /> Đang tải…</div>
  if (!d.tong.luot) return <Empty className="border"><EmptyHeader><EmptyMedia variant="icon"><FileUp /></EmptyMedia><EmptyTitle>Chưa có lần gọi AI nào được ghi</EmptyTitle><EmptyDescription>Từ nay mỗi lần AI đọc file hoặc trả lời câu hỏi đều được ghi số token và tiền ở đây.</EmptyDescription></EmptyHeader></Empty>
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-xs">Tiền tính theo bảng giá của mô hình lúc gọi, đổi ra đồng theo tỷ giá {so.format(d.tyGia)} đ/USD. Chỉ ghi các lần từ khi có tính năng này; số liệu là ước tính để theo dõi, không thay cho hóa đơn của nhà cung cấp AI.</p>
      {d.tong.chuaCoGia > 0 && <Alert><AlertDescription>{d.tong.chuaCoGia} lần gọi chưa có giá (mô hình chưa có trong bảng giá) nên chưa tính tiền.</AlertDescription></Alert>}
      <div className="grid gap-3 @3xl/main:grid-cols-3"><The ten="Tổng cộng" t={d.tong} /><The ten="Đọc file" t={d.docFile} /><The ten="Hỏi đáp" t={d.chat} /></div>
      <Card className="gap-2 pb-0">
        <CardHeader><CardTitle>Theo file</CardTitle><CardDescription>Tiền mỗi trang = tổng tiền của file chia cho số trang. Bấm Đọc lại là tính thêm một lần.</CardDescription></CardHeader>
        {!d.theoFile.length ? <p className="text-muted-foreground p-4 text-sm">Chưa có lần đọc file nào.</p> : (
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">File</TableHead><TableHead className="text-right">Số trang</TableHead><TableHead className="text-right">Lần gọi</TableHead><TableHead className="text-right">Token vào</TableHead><TableHead className="text-right">Token ra</TableHead><TableHead className="text-right">Tổng tiền</TableHead><TableHead className="pr-4 text-right">Mỗi trang</TableHead></TableRow></TableHeader>
            <TableBody>{d.theoFile.map((f) => (
              <TableRow key={f.fileId}>
                <TableCell className="max-w-72 truncate pl-4" title={f.ten}>{f.ten}</TableCell>
                <TableCell className="text-right tabular-nums">{f.soTrang ?? ""}</TableCell>
                <TableCell className="text-right tabular-nums">{f.luot}</TableCell>
                <TableCell className="text-right tabular-nums">{so.format(f.tokenVao)}</TableCell>
                <TableCell className="text-right tabular-nums">{so.format(f.tokenRa)}</TableCell>
                <TableCell className="text-right tabular-nums">{dong(f.vnd)}<div className="text-muted-foreground text-xs">{usd(f.usd)}</div></TableCell>
                <TableCell className="pr-4 text-right tabular-nums">{f.vndMoiTrang === undefined ? "" : dong(f.vndMoiTrang)}</TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        )}
      </Card>
      <Card className="gap-2 pb-0">
        <CardHeader><CardTitle>Từng lần gọi</CardTitle><CardDescription>{d.luot.length} lần gần nhất.</CardDescription></CardHeader>
        <Table>
          <TableHeader><TableRow><TableHead className="pl-4">Lúc</TableHead><TableHead>Tính năng</TableHead><TableHead>Người dùng</TableHead><TableHead>File</TableHead><TableHead className="text-right">Token vào</TableHead><TableHead className="text-right">Token ra</TableHead><TableHead className="pr-4 text-right">Tiền</TableHead></TableRow></TableHeader>
          <TableBody>{d.luot.map((l) => (
            <TableRow key={l.id}>
              <TableCell className="pl-4">{l.luc}</TableCell>
              <TableCell>{TEN_TINH_NANG[l.tinhNang]}</TableCell>
              <TableCell>{l.nguoi}</TableCell>
              <TableCell className="max-w-56 truncate" title={l.ten}>{l.ten}</TableCell>
              <TableCell className="text-right tabular-nums">{so.format(l.tokenVao)}</TableCell>
              <TableCell className="text-right tabular-nums">{so.format(l.tokenRa)}</TableCell>
              <TableCell className="pr-4 text-right tabular-nums">{dong(l.vnd)}</TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </Card>
    </div>
  )
}

// ---------- Danh sách phiếu bên trái, nội dung bên phải ----------
const DongPhieu = ({ p, chon, onClick }: { p: Phieu; chon?: boolean; onClick: () => void }) => (
  <Item size="sm" variant={chon ? "muted" : "outline"} className="cursor-pointer" onClick={onClick}>
    <ItemContent>
      <ItemTitle>{p.tieuDe}</ItemTitle>
      <ItemDescription>{tenViTri(p) || p.file}{p.trangThai === "Chờ xem" ? ` · ${p.canhBao.length} điểm cần xem` : ""}</ItemDescription>
    </ItemContent>
    <ItemActions><NhanTT tt={p.trangThai} /></ItemActions>
  </Item>
)

export function TaiLen() {
  const c = useTaiLen()
  const [chon, setChon] = useState<number>()
  const [tab, setTab] = useState("phieu")
  if (c.loi && !c.lan)
    return (
      <Alert variant="destructive">
        <AlertTitle>Không tải được</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-2">{c.loi}<Button size="sm" variant="outline" onClick={c.tai}><RotateCw /> Thử lại</Button></AlertDescription>
      </Alert>
    )
  if (!c.lan) return <div className="text-muted-foreground flex items-center gap-2 py-10"><Spinner /> Đang tải…</div>
  const choXem = c.lan.choXem
  const cuaLan = c.lan.phieu
  const tuCapNhat = cuaLan.filter((p) => p.trangThai === "Tự cập nhật")
  const khac = cuaLan.filter((p) => p.trangThai !== "Tự cập nhật" && p.trangThai !== "Chờ xem")
  const tatCa = [...choXem, ...cuaLan.filter((p) => p.trangThai !== "Chờ xem")]
  const p = tatCa.find((x) => x.id === chon) ?? tatCa[0]
  const nhom: [string, Phieu[]][] = [[`Chờ bạn xem (${choXem.length})`, choXem], [`Đã tự cập nhật (${tuCapNhat.length})`, tuCapNhat], [`Khác của lần đẩy này (${khac.length})`, khac]]
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList><TabsTrigger value="phieu">Phiếu đọc được</TabsTrigger><TabsTrigger value="nk">Nhật ký</TabsTrigger><TabsTrigger value="cp">Chi phí AI</TabsTrigger></TabsList>
      <TabsContent value="phieu" className="flex flex-col gap-3">
        <p className="text-muted-foreground text-xs">Phiếu đọc rõ ràng được cập nhật vào sổ ngay; phiếu có điểm cần xem chờ bạn sửa rồi bấm Cập nhật. Mỗi lần đọc file là gửi nội dung tới AI (có tốn phí).</p>
        <div className="grid items-start gap-4 @3xl/main:grid-cols-[300px_1fr]">
          <div className="flex flex-col gap-3">
            <VungTaiLen c={c} />
            <DanhSachFile c={c} />
            {nhom.filter(([, ds]) => ds.length).map(([ten, ds]) => (
              <div key={ten} className="flex flex-col gap-1">
                <div className="text-muted-foreground text-sm font-medium">{ten}</div>
                <ItemGroup className="gap-1">{ds.map((x) => <DongPhieu key={x.id} p={x} chon={x.id === p?.id} onClick={() => setChon(x.id)} />)}</ItemGroup>
              </div>
            ))}
          </div>
          {p ? <Card><CardContent><NoiDung key={`${p.id}-${p.trangThai}-${JSON.stringify(p.duLieu).length}`} p={p} c={c} /></CardContent></Card> : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon"><FileUp /></EmptyMedia>
                <EmptyTitle>{c.dangDoc ? "AI đang đọc file…" : "Chưa có phiếu nào"}</EmptyTitle>
                <EmptyDescription>{c.dangDoc ? "Phiếu sẽ hiện ở đây khi đọc xong. Bản scan nhiều trang có thể mất vài phút." : "Kéo thả giấy chứng nhận, trang kết quả hoặc biên bản kiểm định vào ô bên trái."}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      </TabsContent>
      <TabsContent value="nk"><NhatKy c={c} /></TabsContent>
      <TabsContent value="cp"><ChiPhiAiTab /></TabsContent>
    </Tabs>
  )
}
