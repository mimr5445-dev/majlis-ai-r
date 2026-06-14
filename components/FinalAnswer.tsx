'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'

export default function FinalAnswer({
  text,
  streaming,
}: {
  text: string
  streaming: boolean
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className="grid place-items-center h-7 w-7 rounded-lg bg-gradient-to-br from-rose-500 to-pink-400 text-sm">
          ✍️
        </span>
        <span className="text-sm font-extrabold text-slate-100">الجواب النهائي</span>
        {streaming && (
          <span className="text-[10px] text-rose-300 animate-pulse">يكتب…</span>
        )}
      </div>
      <div className="answer text-[14px]">
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
          {text || ''}
        </ReactMarkdown>
        {streaming && (
          <span className="inline-block w-2 h-4 align-middle bg-rose-300/80 animate-pulse rounded-sm" />
        )}
      </div>
    </div>
  )
}
