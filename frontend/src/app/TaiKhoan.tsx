import { useCallback, useEffect, useState } from "react"
import { KeyRound, Lock, LockOpen, Plus } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { layNguoiDung, suaNguoiDung, themNguoiDung, type Nguoi, type VaiTro } from "./data"
import { useStore } from "./store"

const VAI_TRO: [VaiTro, string][] = [["xem", "Chỉ xem"], ["ky_thuat", "Quản lý kỹ thuật"], ["quan_tri", "Quản trị"]]
const MO_TA: Record<VaiTro, string> = {
  xem: "Xem sổ, cảnh báo, lịch, xuất Excel và mở file gốc.",
  ky_thuat: "Như Chỉ xem, thêm: đẩy file, duyệt phiếu, hoàn tác, sửa thông số.",
  quan_tri: "Toàn quyền, gồm Cài đặt và quản lý tài khoản.",
}

function HopThoai({ mo, dong, tieuDe, moTa, children, xong, nhan }: { mo: boolean; dong: () => void; tieuDe: string; moTa?: string; children: React.ReactNode; xong: () => Promise<void>; nhan: string }) {
  const [ban, setBan] = useState(false)
  return (
    <Dialog open={mo} onOpenChange={(o) => !o && dong()}>
      <DialogContent>
        <form onSubmit={async (e) => { e.preventDefault(); setBan(true); try { await xong(); dong() } catch (x) { toast.error((x as Error).message) } finally { setBan(false) } }}>
          <DialogHeader><DialogTitle>{tieuDe}</DialogTitle>{moTa && <DialogDescription>{moTa}</DialogDescription>}</DialogHeader>
          <div className="py-4">{children}</div>
          <DialogFooter><Button type="button" variant="ghost" onClick={dong}>Hủy</Button><Button type="submit" disabled={ban}>{ban && <Spinner />} {nhan}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function TaiKhoan() {
  const { nguoi: toi } = useStore()
  const [ds, setDs] = useState<Nguoi[]>(), [loi, setLoi] = useState("")
  const [them, setThem] = useState(false), [datLai, setDatLai] = useState<Nguoi>()
  const [f, setF] = useState({ ten: "", hoTen: "", vaiTro: "xem" as VaiTro, mk: "" }), [mkMoi, setMkMoi] = useState("")
  const tai = useCallback(async () => { try { setDs(await layNguoiDung()); setLoi("") } catch (e) { setLoi((e as Error).message) } }, [])
  useEffect(() => { tai() }, [tai])
  const lam = async (id: number, v: Parameters<typeof suaNguoiDung>[1], ok: string) => {
    try { await suaNguoiDung(id, v); toast.success(ok); await tai() } catch (e) { toast.error((e as Error).message) }
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-muted-foreground mr-auto text-sm">Người mới và người vừa được đặt lại mật khẩu sẽ phải đổi mật khẩu ở lần đăng nhập đầu. Không xóa tài khoản, chỉ khóa để giữ lại lịch sử.</p>
        <Button onClick={() => { setF({ ten: "", hoTen: "", vaiTro: "xem", mk: "" }); setThem(true) }}><Plus /> Thêm người dùng</Button>
      </div>
      {loi && <p className="text-destructive text-sm">{loi}</p>}
      <Card className="gap-0 py-0">
        {!ds ? <div className="text-muted-foreground flex items-center gap-2 p-4 text-sm"><Spinner /> Đang tải…</div> : (
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">Tên đăng nhập</TableHead><TableHead>Họ tên</TableHead><TableHead>Vai trò</TableHead><TableHead>Tình trạng</TableHead><TableHead className="pr-4 text-right">Thao tác</TableHead></TableRow></TableHeader>
            <TableBody>{ds.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="pl-4 font-medium">{u.tenDangNhap}{u.id === toi?.id && <span className="text-muted-foreground font-normal"> (bạn)</span>}</TableCell>
                <TableCell>{u.hoTen}</TableCell>
                <TableCell>
                  <NativeSelect aria-label={`Vai trò của ${u.tenDangNhap}`} value={u.vaiTro} onChange={(e) => lam(u.id, { vaiTro: e.target.value as VaiTro }, "Đã đổi vai trò")}>
                    {VAI_TRO.map(([v, t]) => <NativeSelectOption key={v} value={v}>{t}</NativeSelectOption>)}
                  </NativeSelect>
                </TableCell>
                <TableCell>{u.khoa ? <Badge className="bg-red-100 text-red-800">Đã khóa</Badge> : u.phaiDoiMatKhau ? <Badge className="bg-amber-100 text-amber-900">Chờ đổi mật khẩu</Badge> : <Badge className="bg-green-100 text-green-800">Đang dùng</Badge>}</TableCell>
                <TableCell className="pr-4"><div className="flex justify-end gap-1">
                  <Button size="sm" variant="outline" onClick={() => { setMkMoi(""); setDatLai(u) }}><KeyRound /> Đặt lại mật khẩu</Button>
                  <Button size="sm" variant="outline" disabled={u.id === toi?.id} onClick={() => lam(u.id, { khoa: !u.khoa }, u.khoa ? "Đã mở khóa" : "Đã khóa tài khoản")}>{u.khoa ? <><LockOpen /> Mở khóa</> : <><Lock /> Khóa</>}</Button>
                </div></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        )}
      </Card>
      <HopThoai mo={them} dong={() => setThem(false)} tieuDe="Thêm người dùng" nhan="Thêm" xong={async () => { await themNguoiDung({ tenDangNhap: f.ten, hoTen: f.hoTen, vaiTro: f.vaiTro, matKhau: f.mk }); toast.success("Đã thêm người dùng"); await tai() }}>
        <FieldGroup>
          <Field><FieldLabel htmlFor="tk-ten">Tên đăng nhập</FieldLabel><Input id="tk-ten" required value={f.ten} onChange={(e) => setF({ ...f, ten: e.target.value })} /></Field>
          <Field><FieldLabel htmlFor="tk-ht">Họ tên</FieldLabel><Input id="tk-ht" value={f.hoTen} onChange={(e) => setF({ ...f, hoTen: e.target.value })} /></Field>
          <Field><FieldLabel>Vai trò</FieldLabel>
            <NativeSelect className="w-full" value={f.vaiTro} onChange={(e) => setF({ ...f, vaiTro: e.target.value as VaiTro })}>{VAI_TRO.map(([v, t]) => <NativeSelectOption key={v} value={v}>{t}</NativeSelectOption>)}</NativeSelect>
            <FieldDescription>{MO_TA[f.vaiTro]}</FieldDescription></Field>
          <Field><FieldLabel htmlFor="tk-mk">Mật khẩu tạm</FieldLabel><Input id="tk-mk" required minLength={8} value={f.mk} onChange={(e) => setF({ ...f, mk: e.target.value })} /><FieldDescription>Ít nhất 8 ký tự. Người dùng sẽ phải đổi ngay khi đăng nhập lần đầu.</FieldDescription></Field>
        </FieldGroup>
      </HopThoai>
      <HopThoai mo={!!datLai} dong={() => setDatLai(undefined)} tieuDe={`Đặt lại mật khẩu cho ${datLai?.tenDangNhap ?? ""}`} moTa="Người này sẽ bị đăng xuất và phải đổi mật khẩu ở lần đăng nhập sau." nhan="Đặt lại"
        xong={async () => { await suaNguoiDung(datLai!.id, { matKhauMoi: mkMoi }); toast.success("Đã đặt lại mật khẩu"); await tai() }}>
        <Field><FieldLabel htmlFor="dl-mk">Mật khẩu tạm mới</FieldLabel><Input id="dl-mk" required minLength={8} value={mkMoi} onChange={(e) => setMkMoi(e.target.value)} /></Field>
      </HopThoai>
    </>
  )
}
