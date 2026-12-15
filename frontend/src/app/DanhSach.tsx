import { Fragment, useState } from "react"
import { ChevronDown, ChevronRight, Ellipsis, Inbox, RotateCw, Upload } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { go } from "@/shell/types"
import { fmt, homNay, NHOM, type Loai } from "./data"
import { boLocTrong, OKetQua, CacNhan, ChiTiet, chuConLai, gomBo, HangLoc, moChiTiet, NhanTrangThai, NutCaiDat, NutXuat, ODem, useDanhSach, useTatCa, xauNhat, type BoLoc, type Dong } from "./parts"
import { layTtMo, taiDanhSach, useQuyen, useStore } from "./store"

const KhongCo = () => (
  <Empty className="border">
    <EmptyHeader><EmptyMedia variant="icon"><Inbox /></EmptyMedia><EmptyTitle>Không có thiết bị nào</EmptyTitle><EmptyDescription>Thử đổi nhà máy, bộ lọc hoặc từ khóa.</EmptyDescription></EmptyHeader>
  </Empty>
)

/** Đang tải, báo lỗi, sổ trống: trả về khung thay thế; còn lại trả undefined */
function TrangThaiTai() {
  const { dangTai, loi, danhSach } = useStore()
  if (dangTai && !danhSach.length)
    return <div className="text-muted-foreground flex items-center gap-2 py-10"><Spinner /> Đang tải sổ thiết bị…</div>
  if (loi)
    return (
      <Alert variant="destructive">
        <AlertTitle>Không tải được sổ thiết bị</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={taiDanhSach}><RotateCw /> Thử lại</Button></AlertDescription>
      </Alert>
    )
  if (!danhSach.length)
    return (
      <Empty className="border">
        <EmptyHeader><EmptyMedia variant="icon"><Inbox /></EmptyMedia><EmptyTitle>Sổ thiết bị còn trống</EmptyTitle>
          <EmptyDescription>Chưa nạp được bảng theo dõi "Bangtheodoithietbidodem.pdf". Đặt file này vào thư mục samples rồi khởi động lại ứng dụng.</EmptyDescription></EmptyHeader>
      </Empty>
    )
  return undefined
}

const MenuDong = ({ d }: { d: Dong }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Thao tác" onClick={(e) => e.stopPropagation()}><Ellipsis /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
      <DropdownMenuItem onClick={() => moChiTiet(d.id)}>Xem chi tiết</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
)

const Phu = ({ children }: { children: React.ReactNode }) => <div className="text-muted-foreground text-xs">{children}</div>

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

export function DanhSach() {
  // Từ Tổng quan bấm vào một ô đếm thì mở sẵn đúng trạng thái đó
  const [loc, setLoc] = useState<BoLoc>(() => ({ ...boLocTrong, tt: layTtMo() }))
  const { dem, theoNhom, dong } = useDanhSach(loc)
  const { capNhat } = useQuyen()
  const thay = TrangThaiTai()
  if (thay) return thay
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-muted-foreground mr-auto text-xs">Hôm nay: {homNay().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}. Bấm một dòng để xem chi tiết và sửa.</p>
        <NutCaiDat />
        <NutXuat ids={dong.map((d) => d.id)} />
        {capNhat && <Button onClick={() => go("tai-len")}><Upload /> Đẩy file lên</Button>}
      </div>
      <ODem dem={dem} loc={loc} setLoc={setLoc} />
      <HangLoc loc={loc} setLoc={setLoc} />
      <NhomA theoNhom={theoNhom} />
    </>
  )
}

export function ChiTietTB() {
  const { chon } = useStore()
  const tatCa = useTatCa()
  const thay = TrangThaiTai()
  if (thay) return thay
  // Tải lại trang vẫn giữ thiết bị đang xem; ?tb=<mã> để mở thẳng một vị trí
  const id = chon ?? new URLSearchParams(location.search).get("tb") ?? sessionStorage.getItem("chon")
  const d = tatCa.find((x) => x.id === id)
  return (
    <>
      <div><Button variant="ghost" onClick={() => go("thiet-bi")}>← Danh sách thiết bị</Button></div>
      {d ? <ChiTiet key={d.id} d={d} /> : <p className="text-muted-foreground text-sm">Chưa chọn thiết bị. Quay lại danh sách và bấm vào một dòng.</p>}
    </>
  )
}
