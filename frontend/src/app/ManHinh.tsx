import { useMemo, useState } from "react"
import { Inbox, Upload } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search } from "lucide-react"
import { go } from "@/shell/types"
import { fmt, homNay, parseNgay, TRANG_THAI, type TrangThai } from "./data"
import { CacNhan, chuConLai, type Dong, lyDoCanhBao, MoFileGoc, moChiTiet, NhanDo, NutCaiDat, NutXuat, useTatCaLoc } from "./parts"
import { moDanhMuc, useQuyen, useStore } from "./store"

const NGAY = /^\d{1,2}\/\d{1,2}\/\d{4}$/
const KhongCo = ({ children }: { children: string }) => (
  <Empty className="border">
    <EmptyHeader><EmptyMedia variant="icon"><Inbox /></EmptyMedia><EmptyTitle>{children}</EmptyTitle><EmptyDescription>Thử đổi nhà máy hoặc nhóm ở thanh trên cùng.</EmptyDescription></EmptyHeader>
  </Empty>
)
const Thieu = ({ d }: { d: Dong }) => (
  <button type="button" className="text-left font-medium underline-offset-4 hover:underline" onClick={() => moChiTiet(d.id)}>
    {d.ten}{d.pha ? ` · Pha ${d.pha}` : ""}<span className="text-muted-foreground block text-xs font-normal">{d.nhaMay} · {d.loai} · {d.viTri}</span>
  </button>
)

// ---------- Tổng quan ----------
export function TongQuan() {
  const ds = useTatCaLoc()
  const { dangTai } = useStore()
  const { capNhat } = useQuyen()
  const dem = Object.fromEntries(TRANG_THAI.map((s) => [s, ds.filter((d) => d.tt === s).length])) as Record<TrangThai, number>
  const sapDen = useMemo(() => ds.filter((d) => d.ngay !== undefined && d.tt !== "Còn hạn").sort((a, b) => a.ngay! - b.ngay!).slice(0, 12), [ds])
  const khongDat = ds.filter((d) => d.khongDat).length
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-muted-foreground mr-auto text-sm">Hôm nay {homNay().toLocaleDateString("vi-VN")} · {ds.length} vị trí đang xem</p>
        {capNhat && <Button onClick={() => go("tai-len")}><Upload /> Đẩy file lên</Button>}
      </div>
      <div className="grid grid-cols-2 gap-3 @3xl/main:grid-cols-5">
        {TRANG_THAI.map((s) => (
          <button key={s} type="button" className="text-left" onClick={() => moDanhMuc(s)}>
            <Card size="sm" className="hover:bg-muted/50"><CardHeader><CardTitle className="text-muted-foreground text-xs font-normal">{s}</CardTitle></CardHeader>
              <CardContent className="text-3xl font-semibold tabular-nums">{dem[s]}</CardContent></Card>
          </button>
        ))}
      </div>
      <div className="grid gap-4 @3xl/main:grid-cols-[2fr_1fr]">
        <Card className="gap-2 pb-0">
          <CardHeader><CardTitle>Việc sắp đến hạn</CardTitle><CardDescription>Quá hạn, Gấp và Sắp hết hạn, gần nhất trước. Bấm tên để xem chi tiết.</CardDescription></CardHeader>
          {dangTai && !ds.length ? <p className="text-muted-foreground p-4 text-sm">Đang tải…</p> : sapDen.length === 0 ? <p className="text-muted-foreground p-4 text-sm">Không có thiết bị nào sắp đến hạn.</p> : (
            <Table>
              <TableHeader><TableRow><TableHead className="pl-4">Thiết bị</TableHead><TableHead>Hạn kiểm định</TableHead><TableHead>Trạng thái</TableHead></TableRow></TableHeader>
              <TableBody>{sapDen.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="pl-4"><Thieu d={d} /></TableCell>
                  <TableCell className="tabular-nums">{fmt(d.han)}<div className="text-muted-foreground text-xs">{chuConLai(d.ngay)}</div></TableCell>
                  <TableCell><CacNhan d={d} /></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader><CardTitle>Cần chú ý</CardTitle><CardDescription>Từ giấy kiểm định đã đẩy lên.</CardDescription></CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <button type="button" className="flex items-center justify-between hover:underline" onClick={() => go("canh-bao")}><span>Kết luận không đạt</span><NhanDo>{khongDat}</NhanDo></button>
            <Button variant="outline" size="sm" onClick={() => go("canh-bao")}>Xem tất cả cảnh báo</Button>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

// ---------- Lịch & Kế hoạch kiểm định ----------
type Theo = "han" | "keHoach"
export function LichKeHoach() {
  const ds = useTatCaLoc()
  const [theo, setTheo] = useState<Theo>("han")
  const ngayCua = (d: Dong) => (theo === "han" ? d.han : d.keHoach)
  const nhom = useMemo(() => {
    const m = new Map<string, Dong[]>()
    const hop = ds.filter((d) => ngayCua(d) && NGAY.test(ngayCua(d)!)).sort((a, b) => +parseNgay(ngayCua(a)!) - +parseNgay(ngayCua(b)!))
    for (const d of hop) { const n = parseNgay(ngayCua(d)!); const k = `Tháng ${n.getMonth() + 1}/${n.getFullYear()}`; m.set(k, [...(m.get(k) ?? []), d]) }
    return [...m.entries()]
  }, [ds, theo])
  const chua = ds.filter((d) => !ngayCua(d) || !NGAY.test(ngayCua(d)!)).length
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={theo} onValueChange={(v) => setTheo(v as Theo)}>
          <TabsList><TabsTrigger value="han">Theo hạn kiểm định</TabsTrigger><TabsTrigger value="keHoach">Theo kế hoạch</TabsTrigger></TabsList>
        </Tabs>
        <p className="text-muted-foreground mr-auto text-xs">Gom theo tháng. Kế hoạch tính theo chu kỳ trong Cài đặt.</p>
        <NutCaiDat />
      </div>
      {nhom.length === 0 ? <KhongCo>Chưa có thiết bị nào có ngày</KhongCo> : nhom.map(([thang, rows]) => (
        <Card key={thang} className="gap-2 pb-0">
          <CardHeader><CardTitle>{thang} <Badge variant="secondary">{rows.length}</Badge></CardTitle></CardHeader>
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">Thiết bị</TableHead><TableHead>Hạn kiểm định</TableHead><TableHead>Kế hoạch kiểm định</TableHead><TableHead>Trạng thái</TableHead></TableRow></TableHeader>
            <TableBody>{rows.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="pl-4"><Thieu d={d} /></TableCell>
                <TableCell className="tabular-nums">{fmt(d.han)}<div className="text-muted-foreground text-xs">{chuConLai(d.ngay)}</div></TableCell>
                <TableCell className="tabular-nums">{fmt(d.keHoach)}</TableCell>
                <TableCell><CacNhan d={d} /></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        </Card>
      ))}
      {chua > 0 && <p className="text-muted-foreground text-xs">{chua} thiết bị chưa có {theo === "han" ? "hạn" : "kế hoạch"} nên không nằm trong lịch.</p>}
    </>
  )
}

// ---------- Cảnh báo ----------
const LOAI_CB = ["Tất cả", "Quá hạn", "Gấp", "Sắp hết hạn", "Không đạt"] as const
export function CanhBao() {
  const ds = useTatCaLoc()
  const [loai, setLoai] = useState<(typeof LOAI_CB)[number]>("Tất cả")
  const dong = useMemo(() => ds.map((d) => ({ d, ly: lyDoCanhBao(d) })).filter((x) => x.ly.length && (loai === "Tất cả" || x.ly.some((l) => l.ten === loai)))
    .sort((a, b) => (a.ly.some((l) => l.mucDo === "do") ? 0 : 1) - (b.ly.some((l) => l.mucDo === "do") ? 0 : 1) || (a.d.ngay ?? 1e9) - (b.d.ngay ?? 1e9)), [ds, loai])
  const dem = (t: string) => ds.filter((d) => lyDoCanhBao(d).some((l) => l.ten === t)).length
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {LOAI_CB.map((t) => (
          <Button key={t} size="sm" variant={loai === t ? "default" : "outline"} onClick={() => setLoai(t)}>{t}{t !== "Tất cả" && <Badge variant="secondary" className="ml-1">{dem(t)}</Badge>}</Button>
        ))}
      </div>
      <p className="text-muted-foreground text-xs">Cảnh báo lấy từ giấy kiểm định đã đẩy lên. Mức báo trước chỉnh ở Cài đặt.</p>
      {dong.length === 0 ? <KhongCo>Không có cảnh báo</KhongCo> : (
        <Card className="gap-0 py-0">
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">Thiết bị</TableHead><TableHead>Cảnh báo</TableHead><TableHead>Hạn kiểm định</TableHead><TableHead>Kết quả gần nhất</TableHead></TableRow></TableHeader>
            <TableBody>{dong.map(({ d, ly }) => (
              <TableRow key={d.id}>
                <TableCell className="pl-4"><Thieu d={d} /></TableCell>
                <TableCell><div className="flex flex-wrap gap-1">{ly.map((l) => l.mucDo === "do" ? <NhanDo key={l.ten}>{l.ten}</NhanDo> : <Badge key={l.ten} className="bg-amber-100 text-amber-900">{l.ten}</Badge>)}</div></TableCell>
                <TableCell className="tabular-nums">{fmt(d.han)}<div className="text-muted-foreground text-xs">{chuConLai(d.ngay)}</div></TableCell>
                <TableCell>{d.lichSu[0]?.ketLuan ?? <span className="text-muted-foreground text-xs">Chưa có giấy</span>}</TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        </Card>
      )}
    </>
  )
}

// ---------- Báo cáo & Pháp lý ----------
export function BaoCao() {
  const ds = useTatCaLoc()
  const [tim, setTim] = useState("")
  const giay = useMemo(() => ds.flatMap((d) => d.lichSu.filter((k) => k.fileId).map((k) => ({ d, k }))), [ds])
  const q = tim.trim().toLowerCase()
  const loc = giay.filter(({ d, k }) => !q || [d.ten, d.soCheTao, k.soGcn, k.soTem].some((v) => (v ?? "").toLowerCase().includes(q)))
    .sort((a, b) => +parseNgay(b.k.ngayThucHien ?? b.k.ngayCap ?? "01/01/1900") - +parseNgay(a.k.ngayThucHien ?? a.k.ngayCap ?? "01/01/1900"))
  return (
    <>
      <Card>
        <CardHeader><CardTitle>Xuất báo cáo Excel</CardTitle><CardDescription>Báo cáo đúng mẫu gồm 3 sheet Công tơ, TU, TI. Nút thứ hai xuất đúng các thiết bị đang xem theo bộ lọc trên cùng.</CardDescription></CardHeader>
        <CardContent className="flex flex-wrap gap-2"><NutXuat ids={ds.map((d) => d.id)} /></CardContent>
      </Card>
      <Card className="gap-2 pb-0">
        <CardHeader>
          <CardTitle>Giấy kiểm định gốc <Badge variant="secondary">{loc.length}</Badge></CardTitle>
          <CardDescription>Giấy chứng nhận và biên bản đã đẩy lên; bấm Mở file gốc để xem đúng trang.</CardDescription>
        </CardHeader>
        <div className="px-4 pb-3">
          <InputGroup className="w-80"><InputGroupAddon><Search /></InputGroupAddon>
            <InputGroupInput placeholder="Tìm tên thiết bị, số chế tạo, số GCN, số tem" value={tim} onChange={(e) => setTim(e.target.value)} /></InputGroup>
        </div>
        {loc.length === 0 ? <p className="text-muted-foreground p-4 pt-0 text-sm">Chưa có giấy nào. Hãy đẩy file lên ở mục Đẩy file &amp; cập nhật.</p> : (
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">Thiết bị</TableHead><TableHead>Loại giấy</TableHead><TableHead>Ngày</TableHead><TableHead>Số GCN</TableHead><TableHead>Số tem</TableHead><TableHead>Hiệu lực đến</TableHead><TableHead className="pr-4" /></TableRow></TableHeader>
            <TableBody>{loc.slice(0, 200).map(({ d, k }, i) => (
              <TableRow key={`${d.id}-${k.id ?? i}`}>
                <TableCell className="pl-4"><Thieu d={d} /></TableCell>
                <TableCell>{k.nguon}</TableCell>
                <TableCell className="tabular-nums">{fmt(k.ngayThucHien ?? k.ngayCap)}</TableCell>
                <TableCell>{k.soGcn}</TableCell><TableCell>{k.soTem}</TableCell>
                <TableCell className="tabular-nums">{fmt(k.hieuLucDen)}</TableCell>
                <TableCell className="pr-4"><MoFileGoc k={k} nho /></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        )}
        {loc.length > 200 && <p className="text-muted-foreground p-4 text-xs">Chỉ hiện 200 giấy mới nhất; dùng ô tìm để thu hẹp.</p>}
      </Card>
    </>
  )
}
