import { create } from 'zustand'

interface Script { text: string; speed: number; size: number; flip: boolean }
interface State extends Script { win: Window | null; playing: boolean; restart: number; set: (p: Partial<Script>) => void }
const KEY = 'moru.script', first: Script = { text: '', speed: 0.5, size: 34, flip: false }
function load(): Script {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Script>
    return { text: typeof r.text === 'string' ? r.text : '', speed: Number(r.speed) || first.speed, size: Number(r.size) || first.size, flip: r.flip === true }
  } catch { return first }
}
export const usePrompter = create<State>((set, get) => ({
  ...load(), win: null, playing: false, restart: 0,
  set: (p) => { set(p); const { text, speed, size, flip } = get(); try { localStorage.setItem(KEY, JSON.stringify({ text, speed, size, flip })) } catch { /* 저장 공간이 없으면 이번에만 쓴다. */ } },
}))

type PiP = { requestWindow: (o: { width: number; height: number }) => Promise<Window> }
/** 대본은 방송 창에 찍히지 않도록 다른 창에 띄운다. 크롬에서는 항상 맨 위에 있는 작은 창을 쓴다. */
export async function openPrompter(): Promise<boolean> {
  const now = usePrompter.getState().win
  if (now && !now.closed) { now.focus(); return true }
  const pip = (window as unknown as { documentPictureInPicture?: PiP }).documentPictureInPicture
  const win = (await pip?.requestWindow({ width: 560, height: 360 }).catch(() => null)) ?? window.open('', 'moru-prompter', 'popup,width=560,height=360')
  if (!win) return false
  win.document.head.replaceChildren(...[...document.head.querySelectorAll('style, link[rel="stylesheet"]')].map((n) => win.document.importNode(n, true)))
  win.document.title = '모루 스튜디오 대본'; win.document.documentElement.lang = 'ko'; win.document.body.replaceChildren()
  win.addEventListener('pagehide', () => { if (usePrompter.getState().win === win) usePrompter.setState({ win: null, playing: false }) })
  usePrompter.setState({ win, playing: false })
  return true
}
export const closePrompter = () => { usePrompter.getState().win?.close(); usePrompter.setState({ win: null, playing: false }) }
