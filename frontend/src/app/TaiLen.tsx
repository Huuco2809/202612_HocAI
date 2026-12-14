import { useState } from "react"
import { toast } from "sonner"
import { ArrowRight, Check, ChevronLeft, ChevronRight, FileUp, Undo2, Upload } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { go, type ScreenProps } from "@/shell/types"
import { fmt, hanCua, phieuMoi, type Phieu, type ThietBi } from "./mock"
import { apSo, KetQua, moChiTiet, NhanCanXem, NhanDo } from "./parts"
import { boQua, capNhat, hoanTac, useStore } from "./store"

// ---------- Trạng thái các phiếu ----------
type TinhTrang = "Đã tự cập nhật" | "Bạn đã duyệt" | "Chờ bạn xem" | "Đã bỏ qua"
function usePhieu() {
  const s = useStore()
  const ids = s.daCapNhat.map((x) => x.id)
  const tinhTrang = (p: Phieu): TinhTrang => {
    const c = s.daCapNhat.find((x) => x.id === p.id)
    if (c) return c.cach === "Tự động" ? "Đã tự cập nhật" : "Bạn đã duyệt"
    return s.boQua.includes(p.id) ? "Đã bỏ qua" : "Chờ bạn xem"
  }
  /** Thiết bị trước và sau khi áp phiếu này */
  const truocSau = (p: Phieu): [ThietBi, ThietBi] => {
    const i = ids.indexOf(p.id)
    const truoc = apSo(i < 0 ? ids : ids.slice(0, i), s.suaTay).find((t) => t.id === p.viTri)!
    return [truoc, i < 0 ? p.apDung(truoc) : apSo(ids.slice(0, i + 1), s.suaTay).find((t) => t.id === p.viTri)!]
  }
  const cho = phieuMoi.filter((p) => tinhTrang(p) === "Chờ bạn xem")
  const xong = phieuMoi.filter((p) => ids.includes(p.id))
  const [dangDoc, setDangDoc] = useState(false)
  const chonFile = () => { setDangDoc(true); setTimeout(() => { setDangDoc(false); toast.info("Minh họa: đã đọc xong") }, 1200) }
  return { s, tinhTrang, truocSau, cho, xong, dangDoc, chonFile }
}
type Ctx = ReturnType<typeof usePhieu>

const NhanTT = ({ tt }: { tt: TinhTrang }) =>
  tt === "Chờ bạn xem" ? <NhanCanXem>Chờ bạn xem</NhanCanXem>
    : tt === "Đã bỏ qua" ? <Badge variant="outline">Đã bỏ qua</Badge>
    : <Badge className="bg-green-100 text-green-800">{tt}</Badge>
const tenViTri = (t: ThietBi) => `${t.loai === "Công tơ" ? "Công tơ " : ""}${t.ten}${t.pha ? ` pha ${t.pha}` : ""} – ${t.nhaMay}`
const soCanXem = (p: Phieu) => p.o.filter((o) => o.canXem).length

function VungTaiLen({ c, gon }: { c: Ctx; gon?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center ${gon ? "p-4" : "p-8"}`}>
      {c.dangDoc ? <Spinner className="size-6" /> : <FileUp className="text-muted-foreground size-7" />}
      <div className="font-medium">{c.dangDoc ? "AI đang đọc file…" : "Kéo thả giấy chứng nhận hoặc trang kết quả kiểm định (PDF, Word)"}</div>
      {!gon && <div className="text-muted-foreground text-sm">Một file có thể chứa nhiều giấy. Phiếu đọc rõ ràng được cập nhật vào sổ ngay; phiếu có điểm đáng ngờ chờ bạn xem.</div>}
      <Button variant="outline" disabled={c.dangDoc} onClick={c.chonFile}><Upload /> Chọn file (minh họa)</Button>
    </div>
  )
}

// ---------- Bảng thay đổi cũ → mới ----------
const MUC_SO: [string, (t: ThietBi) => string | undefined][] = [
  ["Số chế tạo", (t) => t.soCheTao], ["Kiểu", (t) => t.kieu], ["Cấp chính xác", (t) => t.capChinhXac],
  ["Số GCN mới nhất", (t) => t.lichSu[0]?.soGcn], ["Số tem", (t) => t.lichSu[0]?.soTem],
  ["Ngày kiểm định", (t) => fmt(t.lichSu[0]?.ngayThucHien ?? t.lichSu[0]?.ngayCap)], ["Hiệu lực đến", (t) => fmt(hanCua(t).ngay)],
  ["Kế hoạch kiểm định", (t) => fmt(t.keHoach)], ["Kết luận", (t) => t.lichSu[0]?.ketLuan],
  ["Hạng mục kiểm tra", (t) => String(t.lichSu.reduce((n, l) => n + (l.hangMuc?.length ?? 0), 0) || "")],
  ["Hạn phê duyệt mẫu", (t) => fmt(t.pdm)], ["Số lần trong lịch sử", (t) => String(t.lichSu.length)],
]
function ThayDoi({ p, c }: { p: Phieu; c: Ctx }) {
  const [truoc, sau] = c.truocSau(p)
  const dong = MUC_SO.map(([nhan, f]) => [nhan, f(truoc) ?? "", f(sau) ?? ""] as const).filter(([, a, b]) => a !== b)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Vị trí: <button className="font-medium underline-offset-4 hover:underline" onClick={() => moChiTiet(p.viTri)}>{tenViTri(truoc)}</button></span>
        <span className="text-muted-foreground">· ghép {p.cach}</span>
      </div>
      {dong.length === 0 ? <p className="text-muted-foreground text-sm">Không có thông số nào thay đổi.</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>Mục</TableHead><TableHead>Trong sổ</TableHead><TableHead /><TableHead>Sau cập nhật</TableHead></TableRow></TableHeader>
          <TableBody>
            {dong.map(([nhan, a, b]) => (
              <TableRow key={nhan}>
                <TableCell>{nhan}</TableCell>
                <TableCell className="text-muted-foreground">{a || "—"}</TableCell>
                <TableCell><ArrowRight className="text-muted-foreground size-4" /></TableCell>
                <TableCell className="font-medium">{b || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <p className="text-muted-foreground text-xs">Hệ số nhân, CT/PT ratio, phê duyệt mẫu nhập tay ở chi tiết thiết bị – giấy mới không ghi đè.</p>
    </div>
  )
}

function AnhTrang({ p }: { p: Phieu }) {
  const get = (n: string) => p.o.find((o) => o.nhan === n)?.giaTri
  return (
    <div className="bg-muted/40 flex aspect-[1/1.41] w-full flex-col items-center gap-2 rounded-lg border p-4 text-center text-xs">
      <div className="text-muted-foreground">Ảnh trang {p.trang.split("–")[0]} của file gốc (minh họa)</div>
      <div className="mt-3 text-sm font-semibold tracking-wide">{p.kieuFile === "GCN đầy đủ" ? "GIẤY CHỨNG NHẬN KIỂM ĐỊNH" : "KẾT QUẢ KIỂM ĐỊNH"}</div>
      <div>{get("Số GCN")}</div>
      <div className="mt-2 w-full space-y-1 text-left">
        {get("Kiểu") && <div>Kiểu: {get("Kiểu")} · Số: {get("Số chế tạo")}</div>}
        {get("Số sản xuất") && <div>Số sản xuất: {get("Số sản xuất")}</div>}
        {get("Nơi sử dụng") && <div>Nơi sử dụng: {get("Nơi sử dụng")}</div>}
        {get("Hiệu lực đến") && <div>Thời hạn đến: {get("Hiệu lực đến")}</div>}
      </div>
      <div className="text-muted-foreground mt-auto">{p.file} · trang {p.trang}</div>
    </div>
  )
}

/** Nội dung một phiếu: ảnh trang, điểm cần xem, thay đổi, thông tin đọc được, nút */
function NoiDung({ p, c }: { p: Phieu; c: Ctx }) {
  const tt = c.tinhTrang(p)
  const [o, setO] = useState(p.o)
  const [truoc] = c.truocSau(p)
  const khongDat = p.lan.ketLuan === "Không đạt"
  return (
    <div className="@container">
      <div className="grid items-start gap-5 @xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <AnhTrang p={p} />
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{p.tieuDe}</span>
            <Badge variant="secondary">{p.kieuFile}</Badge>
            <NhanTT tt={tt} />
            {khongDat && <NhanDo>Không đạt</NhanDo>}
            {p.thu && <Badge variant="outline">thử</Badge>}
          </div>
          {tt === "Chờ bạn xem" && (
            <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
              {o.filter((x) => x.canXem).map((x) => (
                <Field key={x.nhan}>
                  <FieldLabel className="flex items-center gap-2">{x.nhan} <NhanCanXem /></FieldLabel>
                  <Input value={x.giaTri} onChange={(e) => setO(o.map((y) => (y.nhan === x.nhan ? { ...y, giaTri: e.target.value } : y)))} />
                  <FieldDescription>{x.canXem}</FieldDescription>
                </Field>
              ))}
            </div>
          )}
          <ThayDoi p={p} c={c} />
          <Accordion type="single" collapsible className="rounded-lg border px-3">
            <AccordionItem value="o">
              <AccordionTrigger>Tất cả thông tin AI đọc được ({o.length} ô)</AccordionTrigger>
              <AccordionContent>
                <div className="grid gap-x-4 gap-y-2 text-sm @lg:grid-cols-2">
                  {o.map((x) => <div key={x.nhan}><span className="text-muted-foreground">{x.nhan}: </span>{x.giaTri || "—"}</div>)}
                </div>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="kq" className="border-b-0">
              <AccordionTrigger>Kết quả kiểm định đọc được</AccordionTrigger>
              <AccordionContent><KetQua k={p.lan} loai={truoc.loai} /></AccordionContent>
            </AccordionItem>
          </Accordion>
          <div className="flex flex-wrap justify-end gap-2">
            {tt === "Chờ bạn xem" && (<>
              <Button variant="ghost" onClick={() => { boQua(p.id); toast("Đã bỏ qua – sổ không đổi") }}>Bỏ qua</Button>
              <Button onClick={() => { capNhat(p.id); toast.success(`Đã cập nhật ${tenViTri(truoc)}`) }}><Check /> Cập nhật vào sổ</Button>
            </>)}
            {(tt === "Đã tự cập nhật" || tt === "Bạn đã duyệt") && (
              <Button variant="outline" onClick={() => { hoanTac(p.id); toast(`Đã hoàn tác – ${tenViTri(truoc)} trở lại như cũ`) }}><Undo2 /> Hoàn tác</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- Nhật ký ----------
function NhatKy({ c }: { c: Ctx }) {
  const dong = [
    ...c.s.daCapNhat.map((x) => ({ id: x.id, luc: x.luc, viec: x.cach === "Tự động" ? "Tự cập nhật" : "Bạn duyệt cập nhật", con: true })),
    ...c.s.daHoanTac.map((x) => ({ id: x.id, luc: "12/12/2026 09:45", viec: "Đã hoàn tác", con: false })),
    ...c.s.boQua.map((id) => ({ id, luc: "12/12/2026 09:40", viec: "Bỏ qua", con: false })),
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nhật ký cập nhật</CardTitle>
        <CardDescription>Mọi thay đổi vào sổ từ file đẩy lên. Hoàn tác đưa thiết bị về như trước lần cập nhật đó.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow>{["Lúc", "Việc", "Phiếu", "Vị trí", "File", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {dong.map((d, i) => {
              const p = phieuMoi.find((x) => x.id === d.id)!
              return (
                <TableRow key={i}>
                  <TableCell>{d.luc}</TableCell><TableCell>{d.viec}</TableCell><TableCell className="font-medium">{p.tieuDe}</TableCell>
                  <TableCell>{tenViTri(c.truocSau(p)[0])}</TableCell><TableCell className="text-muted-foreground">{p.file} · tr. {p.trang}</TableCell>
                  <TableCell>{d.con && <Button size="sm" variant="outline" onClick={() => hoanTac(p.id)}><Undo2 /> Hoàn tác</Button>}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

const GhiChu = () => <p className="text-muted-foreground text-xs">Minh họa: 3 phiếu từ file GCN mẫu 2024 và 3 phiếu thử (ghi "thử"). Hôm nay: 12/12/2026.</p>
const DongPhieu = ({ p, c, chon, onClick }: { p: Phieu; c: Ctx; chon?: boolean; onClick: () => void }) => (
  <Item size="sm" variant={chon ? "muted" : "outline"} className="cursor-pointer" onClick={onClick}>
    <ItemContent>
      <ItemTitle>{p.tieuDe}</ItemTitle>
      <ItemDescription>{tenViTri(c.truocSau(p)[0])}{c.tinhTrang(p) === "Chờ bạn xem" ? ` · ${soCanXem(p)} điểm cần xem` : ""}</ItemDescription>
    </ItemContent>
    <ItemActions><NhanTT tt={c.tinhTrang(p)} /></ItemActions>
  </Item>
)

// ---------- A: danh sách phiếu bên trái, nội dung bên phải ----------
function A({ c }: { c: Ctx }) {
  const [chon, setChon] = useState((c.cho[0] ?? phieuMoi[0]).id)
  const p = phieuMoi.find((x) => x.id === chon)!
  const nhom: [string, Phieu[]][] = [[`Chờ bạn xem (${c.cho.length})`, c.cho], [`Đã cập nhật (${c.xong.length})`, c.xong], ["Đã bỏ qua", phieuMoi.filter((x) => c.tinhTrang(x) === "Đã bỏ qua")]]
  return (
    <Tabs defaultValue="phieu">
      <TabsList><TabsTrigger value="phieu">Phiếu đọc được</TabsTrigger><TabsTrigger value="nk">Nhật ký</TabsTrigger></TabsList>
      <TabsContent value="phieu" className="flex flex-col gap-3">
        <GhiChu />
        <div className="grid items-start gap-4 @3xl/main:grid-cols-[280px_1fr]">
          <div className="flex flex-col gap-3">
            <VungTaiLen c={c} gon />
            {nhom.filter(([, ds]) => ds.length).map(([ten, ds]) => (
              <div key={ten} className="flex flex-col gap-1">
                <div className="text-muted-foreground text-sm font-medium">{ten}</div>
                <ItemGroup className="gap-1">{ds.map((x) => <DongPhieu key={x.id} p={x} c={c} chon={x.id === chon} onClick={() => setChon(x.id)} />)}</ItemGroup>
              </div>
            ))}
          </div>
          <Card><CardContent><NoiDung key={p.id} p={p} c={c} /></CardContent></Card>
        </div>
      </TabsContent>
      <TabsContent value="nk"><NhatKy c={c} /></TabsContent>
    </Tabs>
  )
}

// ---------- B: từng phiếu một, theo nhóm ----------
function B({ c }: { c: Ctx }) {
  const [tab, setTab] = useState("cho")
  const [i, setI] = useState(0)
  const ds = tab === "cho" ? c.cho : c.xong
  const k = Math.max(0, Math.min(i, ds.length - 1))
  const p = ds[k]
  return (
    <>
      <VungTaiLen c={c} />
      <GhiChu />
      <Tabs value={tab} onValueChange={(v) => { setTab(v); setI(0) }}>
        <TabsList>
          <TabsTrigger value="cho">Chờ bạn xem ({c.cho.length})</TabsTrigger>
          <TabsTrigger value="xong">Đã cập nhật ({c.xong.length})</TabsTrigger>
          <TabsTrigger value="nk">Nhật ký</TabsTrigger>
        </TabsList>
      </Tabs>
      {tab === "nk" ? <NhatKy c={c} /> : !p ? (
        <Card><CardContent className="flex flex-col items-center gap-3 py-6 text-sm">
          {tab === "cho" ? "Không còn phiếu nào chờ bạn xem." : "Chưa có phiếu nào được cập nhật."}
          <Button variant="outline" onClick={() => go("thiet-bi")}>Xem sổ thiết bị</Button>
        </CardContent></Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Phiếu {k + 1}/{ds.length}
              <span className="ml-auto flex gap-1">
                <Button variant="outline" size="icon" aria-label="Phiếu trước" disabled={k === 0} onClick={() => setI(k - 1)}><ChevronLeft /></Button>
                <Button variant="outline" size="icon" aria-label="Phiếu sau" disabled={k >= ds.length - 1} onClick={() => setI(k + 1)}><ChevronRight /></Button>
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent><NoiDung key={p.id} p={p} c={c} /></CardContent>
        </Card>
      )}
    </>
  )
}

// ---------- C: mở rộng từng phiếu ----------
function NhomC({ ten, ds, c }: { ten: string; ds: Phieu[]; c: Ctx }) {
  if (!ds.length) return null
  return (
    <div className="flex flex-col gap-2">
      <div className="font-semibold">{ten}</div>
      <Accordion type="single" collapsible defaultValue={ds[0].id} className="rounded-xl border px-4">
        {ds.map((x) => (
          <AccordionItem key={x.id} value={x.id}>
            <AccordionTrigger><span className="flex flex-wrap items-center gap-2">{x.tieuDe} → {tenViTri(c.truocSau(x)[0])} <NhanTT tt={c.tinhTrang(x)} /></span></AccordionTrigger>
            <AccordionContent><NoiDung p={x} c={c} /></AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
function C({ c }: { c: Ctx }) {
  return (
    <>
      <VungTaiLen c={c} gon />
      <GhiChu />
      <NhomC ten={`Chờ bạn xem (${c.cho.length})`} ds={c.cho} c={c} />
      <NhomC ten={`Đã cập nhật (${c.xong.length})`} ds={c.xong} c={c} />
      <NhatKy c={c} />
    </>
  )
}

export function TaiLen({ variant }: ScreenProps) {
  const c = usePhieu()
  return variant.id === "b" ? <B c={c} /> : variant.id === "c" ? <C c={c} /> : <A c={c} />
}
