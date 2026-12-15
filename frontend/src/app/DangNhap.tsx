import { useState } from "react"
import { LogIn, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import logo from "@/assets/logo-cong-ty.png"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { doiMatKhau } from "./data"
import { daDoiMatKhau, raKhoiHeThong, vaoHeThong } from "./store"
import { TEN_HE_THONG } from "./TopBar"

const KHUNG = "flex min-h-svh items-center justify-center bg-gradient-to-br from-[#06235f] via-[#0b4bb8] to-[#08308a] p-4"

/** Trang đăng nhập: hiện khi chưa đăng nhập hoặc phiên hết hạn */
export function TrangDangNhap() {
  const [ten, setTen] = useState(""), [mk, setMk] = useState(""), [ban, setBan] = useState(false), [loi, setLoi] = useState("")
  const gui = async (e: React.FormEvent) => {
    e.preventDefault()
    setBan(true); setLoi("")
    try { await vaoHeThong(ten, mk) } catch (x) { setLoi((x as Error).message) } finally { setBan(false) }
  }
  return (
    <div className={KHUNG}>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <img src={logo} alt="EVNGENCO1 - Công ty Thủy điện Đồng Nai" className="mb-2 h-12 w-auto" />
          <CardTitle className="text-base tracking-wide uppercase">{TEN_HE_THONG}</CardTitle>
          <CardDescription>Đăng nhập để tiếp tục</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={gui}>
            <FieldGroup>
              {loi && <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert>}
              <Field><FieldLabel htmlFor="dn-ten">Tên đăng nhập</FieldLabel>
                <Input id="dn-ten" autoFocus autoComplete="username" value={ten} onChange={(e) => setTen(e.target.value)} required /></Field>
              <Field><FieldLabel htmlFor="dn-mk">Mật khẩu</FieldLabel>
                <Input id="dn-mk" type="password" autoComplete="current-password" value={mk} onChange={(e) => setMk(e.target.value)} required /></Field>
              <Button type="submit" disabled={ban}>{ban ? <Spinner /> : <LogIn />} Đăng nhập</Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

/** Tài khoản mới hoặc vừa được đặt lại mật khẩu: bắt buộc đổi trước khi dùng */
export function TrangDoiMatKhauBatBuoc({ ten }: { ten: string }) {
  const [cu, setCu] = useState(""), [moi, setMoi] = useState(""), [lai, setLai] = useState(""), [ban, setBan] = useState(false), [loi, setLoi] = useState("")
  const gui = async (e: React.FormEvent) => {
    e.preventDefault()
    if (moi !== lai) return setLoi("Hai lần nhập mật khẩu mới chưa giống nhau.")
    setBan(true); setLoi("")
    try { const n = await doiMatKhau(cu, moi); toast.success("Đã đổi mật khẩu"); daDoiMatKhau(n) } catch (x) { setLoi((x as Error).message) } finally { setBan(false) }
  }
  return (
    <div className={KHUNG}>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <ShieldCheck className="text-primary size-8" />
          <CardTitle>Đổi mật khẩu lần đầu</CardTitle>
          <CardDescription>Xin chào {ten}. Hãy đặt mật khẩu riêng của bạn (ít nhất 8 ký tự) trước khi dùng tiếp.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={gui}>
            <FieldGroup>
              {loi && <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert>}
              <Field><FieldLabel htmlFor="dm-cu">Mật khẩu hiện tại</FieldLabel><Input id="dm-cu" type="password" autoComplete="current-password" value={cu} onChange={(e) => setCu(e.target.value)} required /></Field>
              <Field><FieldLabel htmlFor="dm-moi">Mật khẩu mới</FieldLabel><Input id="dm-moi" type="password" autoComplete="new-password" value={moi} onChange={(e) => setMoi(e.target.value)} required /></Field>
              <Field><FieldLabel htmlFor="dm-lai">Nhập lại mật khẩu mới</FieldLabel><Input id="dm-lai" type="password" autoComplete="new-password" value={lai} onChange={(e) => setLai(e.target.value)} required /></Field>
              <div className="flex gap-2">
                <Button type="submit" disabled={ban} className="flex-1">{ban && <Spinner />} Đổi mật khẩu</Button>
                <Button type="button" variant="ghost" onClick={raKhoiHeThong}>Đăng xuất</Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
