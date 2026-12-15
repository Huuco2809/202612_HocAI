import { SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem } from "@/components/ui/sidebar"
import type { Loai, NhaMay } from "./data"
import { setStore, useStore } from "./store"

const NHA_MAY: NhaMay[] = ["Đồng Nai 3", "Đồng Nai 4"]
const NHOM: [Loai, string][] = [["Công tơ", "Công tơ"], ["TU", "Biến điện áp (TU)"], ["TI", "Biến dòng điện (TI)"]]

/** Menu con của Danh mục thiết bị: mỗi nhà máy có Công tơ, TU, TI; bấm thì đặt bộ lọc trên cùng và hiện đúng nhóm đó */
export function MenuDanhMuc() {
  const { nhaMay, loai } = useStore()
  return (
    <>
      {NHA_MAY.map((nm) => (
        <div key={nm} className="mt-1">
          <div className="text-muted-foreground px-3 pt-2 pb-1 text-xs font-semibold uppercase">NMTĐ {nm}</div>
          <SidebarMenuSub>
            {NHOM.map(([l, ten]) => (
              <SidebarMenuSubItem key={l}>
                <SidebarMenuSubButton asChild isActive={nhaMay === nm && loai === l}>
                  <button type="button" onClick={() => { setStore({ nhaMay: nm, loai: l }); location.hash = "thiet-bi" }}>{ten}</button>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </div>
      ))}
    </>
  )
}
