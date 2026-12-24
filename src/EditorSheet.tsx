import { useRef, useState, type ReactNode } from 'react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from 'poyraz-ui/molecules';
import { PencilLine, X } from 'lucide-react';

export function EditorSheet({ title, description = 'Bilgileri düzenle ve değişikliklerini kaydet.', close, children, busy = false, guardChanges = true, icon, showStatus = true }: {
  title: string; description?: string; close: () => void; children: ReactNode; busy?: boolean; guardChanges?: boolean; icon?: ReactNode; showStatus?: boolean;
}) {
  const [dirty, setDirty] = useState(false);
  const opener = useRef(document.activeElement as HTMLElement | null);
  const heading = useRef<HTMLHeadingElement>(null);
  const requestClose = () => {
    if (busy) return;
    if (!guardChanges || !dirty || window.confirm('Kaydedilmemiş değişiklikler var. Kaydetmeden kapatılsın mı?')) close();
  };
  return <Sheet open onOpenChange={open => { if (!open) requestClose(); }}>
    <SheetContent side="right" showClose={false} className="editor-sheet" overlayClassName="editor-overlay"
      onOpenAutoFocus={event => { event.preventDefault(); heading.current?.focus(); }}
      onCloseAutoFocus={event => { event.preventDefault(); if (opener.current?.isConnected) opener.current.focus(); }}>
      <header className="editor-heading"><div className="editor-symbol">{icon ?? <PencilLine size={19}/>}</div><div><SheetTitle ref={heading} tabIndex={-1}>{title}</SheetTitle><SheetDescription>{description}</SheetDescription></div><button type="button" className="editor-close" aria-label="Pencereyi kapat" disabled={busy} onClick={requestClose}><X size={19}/></button></header>
      <div className="editor-body" onChangeCapture={() => setDirty(true)}>{children}</div>
      {showStatus && <div className="editor-status"><span className={dirty?'unsaved-dot':'saved-dot'}/>{busy?'Kaydediliyor…':dirty?'Kaydedilmemiş değişiklikler':'Düzenlemeye hazır'}<span>Yayvio</span></div>}
    </SheetContent>
  </Sheet>;
}
