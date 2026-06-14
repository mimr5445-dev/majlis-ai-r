'use client'

import { useRef } from 'react'

export default function ChatComposer({
  value,
  onChange,
  onSend,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  onSend: () => void
  disabled: boolean
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  function handleInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    onChange(e.target.value)
    const el = e.target
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && value.trim()) onSend()
    }
  }

  return (
    <div className="shrink-0 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 border-t border-white/10 bg-[#0b1020]/85 backdrop-blur-xl">
      <div className="flex items-end gap-2 rounded-2xl bg-white/[0.06] border border-white/10 px-3 py-2 focus-within:border-sky-400/50 transition-colors">
        <textarea
          ref={ref}
          rows={1}
          value={value}
          onChange={handleInput}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder="اكتب سؤالك للمجلس…"
          className="flex-1 resize-none bg-transparent outline-none text-[15px] leading-6 placeholder:text-slate-500 max-h-[120px]"
        />
        <button
          onClick={() => !disabled && value.trim() && onSend()}
          disabled={disabled || !value.trim()}
          aria-label="إرسال"
          className="grid place-items-center h-9 w-9 rounded-xl bg-gradient-to-br from-sky-500 to-violet-500 disabled:opacity-40 disabled:grayscale transition shrink-0 active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 2 11 13" />
            <path d="M22 2 15 22l-4-9-9-4 20-7z" />
          </svg>
        </button>
      </div>
      <p className="text-center text-[10px] text-slate-600 mt-1.5">مدعوم بـ Gemini · المفتاح محمي في السيرفر</p>
    </div>
  )
}
