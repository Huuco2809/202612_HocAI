import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { doiMatKhau } from "./data"

/** Hộp đổi mật khẩu của chính mình (mở từ menu người dùng) */
export function HopDoiMatKhau({ mo, dong }: { mo: boolean; dong: () => void }) {
  const [cu, setCu] = useState(""), [moi, setMoi] = useState(""), [lai, setLai] = useState(""), [ban, setBan] = useState(false)
  const gui = async (e: React.FormEvent) => {
    e.preventDefault()
    if (moi !== lai) return toast.error("Hai lần nhập mật khẩu mới chưa giống nhau.")
    setBan(true)
    try { await doiMatKhau(cu, moi); toast.success("Đã đổi mật khẩu"); setCu(""); setMoi(""); setLai(""); dong() } catch (x) { toast.error((x as Error).message) } finally { setBan(false) }
  }
  return (
    <Dialog open={mo} onOpenChange={(o) => !o && dong()}>
      <DialogContent>
        <form onSubmit={gui}>
          <DialogHeader><DialogTitle>Đổi mật khẩu</DialogTitle></DialogHeader>
          <FieldGroup className="py-4">
            <Field><FieldLabel htmlFor="hd-cu">Mật khẩu hiện tại</FieldLabel><Input id="hd-cu" type="password" autoComplete="current-password" required value={cu} onChange={(e) => setCu(e.target.value)} /></Field>
            <Field><FieldLabel htmlFor="hd-moi">Mật khẩu mới (ít nhất 8 ký tự)</FieldLabel><Input id="hd-moi" type="password" autoComplete="new-password" required minLength={8} value={moi} onChange={(e) => setMoi(e.target.value)} /></Field>
            <Field><FieldLabel htmlFor="hd-lai">Nhập lại mật khẩu mới</FieldLabel><Input id="hd-lai" type="password" autoComplete="new-password" required value={lai} onChange={(e) => setLai(e.target.value)} /></Field>
          </FieldGroup>
          <DialogFooter><Button type="button" variant="ghost" onClick={dong}>Hủy</Button><Button type="submit" disabled={ban}>{ban && <Spinner />} Đổi mật khẩu</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
