import { Fragment, useState } from "react"
import { toast } from "sonner"
import { ChevronDown, ChevronRight, Ellipsis, Inbox, Upload } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { go, type ScreenProps } from "@/shell/types"
import { fmt, NHOM, TRANG_THAI, type Loai, type NhaMay } from "./mock"
import { boLocTrong, OKetQua, CacNhan, ChiTiet, ChonNhaMay, chuConLai, gomBo, HangLoc, moChiTiet, NhanTrangThai, NutCaiDat, NutXuat, ODem, useDanhSach, useTatCa, xauNhat, type Bo, type BoLoc, type Dong } from "./parts"
import { setStore, useStore } from "./store"

function ThanhCongCu({ soDong }: { soDong: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-muted-foreground mr-auto text-xs">Minh họa: 116 thiết bị thật + dòng "(thử)". Hôm nay: 12/12/2026.</p>
      <NutCaiDat />
      <NutXuat soDong={soDong} />
      <Button onClick={() => go("tai-len")}><Upload /> Đẩy file lên</Button>
    </div>
  )
}

const KhongCo = () => (
  <Empty className="border">
    <EmptyHeader><EmptyMedia variant="icon"><Inbox /></EmptyMedia><EmptyTitle>Không có thiết bị nào</EmptyTitle><EmptyDescription>Thử đổi nhà máy, bộ lọc hoặc từ khóa.</EmptyDescription></EmptyHeader>
  </Empty>
)

const MenuDong = ({ d }: { d: Dong }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Thao tác" onClick={(e) => e.stopPropagation()}><Ellipsis /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
      <DropdownMenuItem onClick={() => moChiTiet(d.id)}>Xem chi tiết</DropdownMenuItem>
      <DropdownMenuItem onClick={() => toast.info(`Minh họa: mở "${d.lichSu[0]?.file ?? ""}"`)}>Mở file gốc</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
)

const Phu = ({ children }: { children: React.ReactNode }) => <div className="text-muted-foreground text-xs">{children}</div>
const hanSom = (ds: Dong[]) => ds.filter((d) => d.ngay !== undefined).sort((a, b) => a.ngay! - b.ngay!)[0]

// ---------- Các cột đầy đủ (theo bảng theo dõi) ----------
type Cot = [string, (d: Dong) => React.ReactNode]
const ngayKD = (d: Dong) => fmt(d.lichSu[0]?.ngayThucHien ?? d.lichSu[0]?.ngayCap)
const COT_DAU: Cot[] = [["Nhà máy", (d) => d.nhaMay], ["Vị trí lắp đặt", (d) => d.viTri]]
const COT_CUOI: Cot[] = [
  ["Ngày kiểm định gần nhất", ngayKD], ["Số tem kiểm định", (d) => d.lichSu[0]?.soTem], ["Kết quả kiểm định", (d) => <OKetQua d={d} />],
  ["Hạn kiểm định", (d) => <><div>{fmt(d.han)}</div><Phu>{chuConLai(d.ngay)}</Phu></>], ["Kế hoạch kiểm định", (d) => fmt(d.keHoach)],
  ["Hạn phê duyệt mẫu", (d) => fmt(d.pdm)], ["Số QĐ phê duyệt mẫu", (d) => d.soQdPdm],
]
export const COT_CT: Cot[] = [...COT_DAU, ["Tính chất", (d) => d.tinhChat], ["Loại công tơ", (d) => d.hang], ["Kiểu công tơ", (d) => d.kieu], ["Số chế tạo", (d) => d.soCheTao],
  ["Hệ số nhân", (d) => d.heSoNhan], ["CT ratio", (d) => d.ct], ["PT ratio", (d) => d.pt], ["Cấp chính xác", (d) => d.capChinhXac], ...COT_CUOI]
export const COT_BO: Cot[] = [...COT_DAU, ["Tính chất", (d) => d.tinhChat], ["Kiểu", (d) => d.kieu], ["Nhà sản xuất", (d) => d.nsx], ["Số chế tạo", (d) => d.soCheTao],
  ["Tỷ số biến", (d) => d.tySo], ["Dung lượng", (d) => d.dungLuong], ["Cấp chính xác", (d) => d.capChinhXac], ...COT_CUOI]

const DINH_TRAI = "bg-card sticky left-0 z-10 shadow-[1px_0_0_var(--border)]"
const DINH_PHAI = "bg-card sticky right-0 z-10 w-[190px] min-w-[190px]"
const DINH_KQ = "bg-card sticky right-[190px] z-10 w-[210px] min-w-[210px] whitespace-normal shadow-[-1px_0_0_var(--border)]"
const KQ = "Kết quả kiểm định"
const boKQ = (c: Cot[]) => c.filter(([h]) => h !== KQ)

// ---------- A: bảng đầy đủ theo nhóm ----------
function BangCongTo({ ds }: { ds: Dong[] }) {
  return (
    <Table>
      <TableHeader><TableRow>
        <TableHead className={`pl-4 ${DINH_TRAI}`}>Tên thiết bị</TableHead>
        {boKQ(COT_CT).map(([h]) => <TableHead key={h}>{h}</TableHead>)}
        <TableHead className={DINH_KQ}>{KQ}</TableHead><TableHead className={DINH_PHAI}>Trạng thái</TableHead>
      </TableRow></TableHeader>
      <TableBody>
        {ds.map((d) => (
          <TableRow key={d.id} className="group cursor-pointer" onClick={() => moChiTiet(d.id)}>
            <TableCell className={`pl-4 font-medium ${DINH_TRAI} group-hover:bg-muted`}>{d.ten}</TableCell>
            {boKQ(COT_CT).map(([h, f]) => <TableCell key={h} className="tabular-nums">{f(d) || "—"}</TableCell>)}
            <TableCell className={`${DINH_KQ} group-hover:bg-muted`}><OKetQua d={d} /></TableCell>
            <TableCell className={`${DINH_PHAI} group-hover:bg-muted`}><div className="flex items-center gap-1"><CacNhan d={d} /><MenuDong d={d} /></div></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function BangBo({ ds }: { ds: Dong[] }) {
  const [dong, setDong] = useState<Record<string, boolean>>({})
  return (
    <Table>
      <TableHeader><TableRow>
        <TableHead className={`pl-4 ${DINH_TRAI}`}>Tên thiết bị · Pha</TableHead>
        {boKQ(COT_BO).map(([h]) => <TableHead key={h}>{h}</TableHead>)}
        <TableHead className={DINH_KQ}>{KQ}</TableHead><TableHead className={DINH_PHAI}>Trạng thái</TableHead>
      </TableRow></TableHeader>
      <TableBody>
        {gomBo(ds).map((b) => {
          const x = xauNhat(b.pha), soCan = b.pha.filter((p) => p.canXem || p.pdmHet || p.khongDat).length
          return (
            <Fragment key={b.key}>
              <TableRow className="bg-muted/40 hover:bg-muted/60 cursor-pointer" onClick={() => setDong({ ...dong, [b.key]: !dong[b.key] })}>
                <TableCell className={`pl-2 font-semibold ${DINH_TRAI} bg-muted`}>
                  <span className="flex items-center gap-1">{dong[b.key] ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}{b.ten} · bộ {b.pha.length} pha</span>
                </TableCell>
                <TableCell colSpan={COT_BO.length - 1} className="text-muted-foreground text-xs">{b.nhaMay} · {b.pha[0].tinhChat} · {b.pha[0].kieu} · {b.pha[0].tySo}</TableCell>
                <TableCell className={`${DINH_KQ} bg-muted`} /><TableCell className={`${DINH_PHAI} bg-muted`}><div className="flex flex-wrap gap-1"><NhanTrangThai tt={x.tt} />{soCan > 0 && <Badge className="bg-amber-100 text-amber-900">{soCan} pha cần xem</Badge>}</div></TableCell>
              </TableRow>
              {!dong[b.key] && b.pha.map((p) => (
                <TableRow key={p.id} className="group cursor-pointer" onClick={() => moChiTiet(p.id)}>
                  <TableCell className={`pl-8 ${DINH_TRAI} group-hover:bg-muted`}>{p.ten} · Pha {p.pha}</TableCell>
                  {boKQ(COT_BO).map(([h, f]) => <TableCell key={h} className="tabular-nums">{f(p) || "—"}</TableCell>)}
                  <TableCell className={`${DINH_KQ} group-hover:bg-muted`}><OKetQua d={p} /></TableCell>
                  <TableCell className={`${DINH_PHAI} group-hover:bg-muted`}><div className="flex items-center gap-1"><CacNhan d={p} /><MenuDong d={p} /></div></TableCell>
                </TableRow>
              ))}
            </Fragment>
          )
        })}
      </TableBody>
    </Table>
  )
}

function NhomA({ theoNhom }: { theoNhom: Record<Loai, Dong[]> }) {
  if (NHOM.every((n) => !theoNhom[n].length)) return <KhongCo />
  return (
    <div className="flex flex-col gap-4">
      {NHOM.filter((n) => theoNhom[n].length).map((n) => (
        <Card key={n} className="gap-2 pb-0">
          <CardHeader><CardTitle>{n} <Badge variant="secondary">{theoNhom[n].length}</Badge></CardTitle></CardHeader>
          {n === "Công tơ" ? <BangCongTo ds={theoNhom[n]} /> : <BangBo ds={theoNhom[n]} />}
        </Card>
      ))}
    </div>
  )
}

// ---------- B: thẻ theo nhóm, đủ thông tin ----------
const LuoiTT = ({ d, cot }: { d: Dong; cot: Cot[] }) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
    {cot.filter(([h]) => h !== "Hạn kiểm định").map(([h, f]) => (
      <Fragment key={h}><dt className="text-muted-foreground">{h}</dt><dd className="text-right tabular-nums">{f(d) || "—"}</dd></Fragment>
    ))}
  </dl>
)
function TheCongTo({ d }: { d: Dong }) {
  return (
    <Card size="sm" className="hover:bg-muted/40 cursor-pointer" onClick={() => moChiTiet(d.id)}>
      <CardHeader><CardTitle className="flex items-center gap-2">{d.ten} · {d.tinhChat}<span className="ml-auto"><MenuDong d={d} /></span></CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-2">
          <div><div className="text-2xl font-semibold tabular-nums">{fmt(d.han) || "—"}</div><Phu>Hạn kiểm định · {chuConLai(d.ngay)}</Phu></div>
          <CacNhan d={d} />
        </div>
        <LuoiTT d={d} cot={COT_CT.filter(([h]) => h !== "Tính chất")} />
      </CardContent>
    </Card>
  )
}
function TheBo({ b }: { b: Bo }) {
  const s = hanSom(b.pha)
  return (
    <Card size="sm">
      <CardHeader><CardTitle className="flex items-center gap-2">{b.ten}<span className="text-muted-foreground text-xs font-normal">{b.pha[0].tinhChat} · {b.nhaMay}</span><span className="ml-auto"><NhanTrangThai tt={xauNhat(b.pha).tt} /></span></CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div><div className="text-2xl font-semibold tabular-nums">{fmt(s?.han) || "—"}</div><Phu>Hạn sớm nhất · {chuConLai(s?.ngay)}</Phu></div>
        <Accordion type="single" collapsible>
          {b.pha.map((p) => (
            <AccordionItem key={p.id} value={p.id}>
              <AccordionTrigger className="py-2 text-xs"><span className="flex flex-1 items-center gap-2"><span className="w-10 font-medium">Pha {p.pha}</span><span className="text-muted-foreground mr-auto">{p.soCheTao}</span><CacNhan d={p} /></span></AccordionTrigger>
              <AccordionContent className="flex flex-col gap-2">
                <LuoiTT d={p} cot={COT_BO.filter(([h]) => h !== "Tính chất" && h !== "Nhà máy")} />
                <Button size="sm" variant="outline" onClick={() => moChiTiet(p.id)}>Xem chi tiết pha {p.pha}</Button>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  )
}
function NhomB({ theoNhom }: { theoNhom: Record<Loai, Dong[]> }) {
  const [nhom, setNhom] = useState<Loai>("Công tơ")
  const ds = theoNhom[nhom]
  return (
    <>
      <Tabs value={nhom} onValueChange={(v) => setNhom(v as Loai)}>
        <TabsList variant="line">{NHOM.map((n) => <TabsTrigger key={n} value={n}>{n} <Badge variant="secondary">{theoNhom[n].length}</Badge></TabsTrigger>)}</TabsList>
      </Tabs>
      {!ds.length ? <KhongCo /> : (
        <div className="grid gap-3 @3xl/main:grid-cols-2 @6xl/main:grid-cols-3">
          {nhom === "Công tơ" ? ds.map((d) => <TheCongTo key={d.id} d={d} />) : gomBo(ds).map((b) => <TheBo key={b.key} b={b} />)}
        </div>
      )}
    </>
  )
}

// ---------- C: cây bên trái, chi tiết bên phải ----------
function CayC({ theoNhom }: { theoNhom: Record<Loai, Dong[]> }) {
  const { chon } = useStore()
  const tatCa = useTatCa()
  const dong = NHOM.flatMap((n) => theoNhom[n])
  const dangXem = tatCa.find((d) => d.id === chon && dong.some((x) => x.id === d.id)) ?? dong[0]
  if (!dong.length) return <KhongCo />
  const muc = (d: Dong, phu: string) => (
    <Item key={d.id} size="sm" variant={d.id === dangXem.id ? "muted" : "default"} className="cursor-pointer py-1.5" onClick={() => setStore({ chon: d.id })}>
      <ItemContent><ItemTitle className="text-sm">{phu}</ItemTitle><ItemDescription className="text-xs">{d.soCheTao} · hạn {fmt(d.han)}{d.lichSu[0]?.ketLuan ? ` · ${d.lichSu[0].ketLuan}` : ""}</ItemDescription></ItemContent>
      <ItemActions><NhanTrangThai tt={d.tt} /></ItemActions>
    </Item>
  )
  return (
    <div className="grid items-start gap-4 @4xl/main:grid-cols-[320px_1fr]">
      <Card className="py-0">
        <ScrollArea className="h-[640px]">
          <Accordion type="multiple" defaultValue={["Công tơ"]} className="px-2">
            {NHOM.filter((n) => theoNhom[n].length).map((n) => (
              <AccordionItem key={n} value={n}>
                <AccordionTrigger className="px-2">{n} ({theoNhom[n].length})</AccordionTrigger>
                <AccordionContent className="flex flex-col gap-0.5">
                  {n === "Công tơ" ? theoNhom[n].map((d) => muc(d, `${d.ten} · ${d.tinhChat}`)) : gomBo(theoNhom[n]).map((b) => (
                    <div key={b.key} className="flex flex-col">
                      <div className="text-muted-foreground px-2 pt-2 text-xs font-medium">{b.ten} · {b.nhaMay}</div>
                      {b.pha.map((p) => muc(p, `Pha ${p.pha}`))}
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </ScrollArea>
      </Card>
      <ChiTiet key={dangXem.id} d={dangXem} />
    </div>
  )
}

export function DanhSach({ variant }: ScreenProps) {
  const [loc, setLoc] = useState<BoLoc>(boLocTrong)
  const { dong, dem, theoNhom } = useDanhSach(loc)

  if (variant.id === "b")
    return (
      <>
        <ThanhCongCu soDong={dong.length} />
        <div className="flex flex-wrap items-center gap-3">
          <ChonNhaMay loc={loc} setLoc={setLoc} />
          <Tabs value={loc.tt || "all"} onValueChange={(v) => setLoc({ ...loc, tt: v === "all" ? "" : (v as BoLoc["tt"]) })}>
            <TabsList>
              <TabsTrigger value="all">Mọi trạng thái</TabsTrigger>
              {TRANG_THAI.map((s) => <TabsTrigger key={s} value={s}>{s} <Badge variant="secondary">{dem[s]}</Badge></TabsTrigger>)}
            </TabsList>
          </Tabs>
        </div>
        <HangLoc loc={loc} setLoc={setLoc} />
        <NhomB theoNhom={theoNhom} />
      </>
    )

  if (variant.id === "c")
    return (
      <>
        <ThanhCongCu soDong={dong.length} />
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect value={loc.nhaMay} onChange={(e) => setLoc({ ...loc, nhaMay: e.target.value as "" | NhaMay })}>
            <NativeSelectOption value="Đồng Nai 3">NMTĐ Đồng Nai 3</NativeSelectOption>
            <NativeSelectOption value="Đồng Nai 4">NMTĐ Đồng Nai 4</NativeSelectOption>
            <NativeSelectOption value="">Tất cả nhà máy</NativeSelectOption>
          </NativeSelect>
          <HangLoc loc={loc} setLoc={setLoc} coLoai />
        </div>
        <ODem dem={dem} loc={loc} setLoc={setLoc} gon />
        <CayC theoNhom={theoNhom} />
      </>
    )

  return (
    <>
      <ThanhCongCu soDong={dong.length} />
      <ChonNhaMay loc={loc} setLoc={setLoc} />
      <ODem dem={dem} loc={loc} setLoc={setLoc} />
      <HangLoc loc={loc} setLoc={setLoc} coLoai />
      <NhomA theoNhom={theoNhom} />
    </>
  )
}

export function ChiTietTB() {
  const { chon } = useStore()
  const tatCa = useTatCa()
  const q = new URLSearchParams(location.search) // ?tb=…&the=… để mở sẵn (dùng khi xem thử)
  const d = tatCa.find((x) => x.id === (chon ?? q.get("tb"))) ?? tatCa.find((x) => x.id === "ct-4-231M")!
  return (
    <>
      <div><Button variant="ghost" onClick={() => go("thiet-bi")}>← Danh sách thiết bị</Button></div>
      <ChiTiet key={d.id} d={d} />
    </>
  )
}
