// pdfjs-dist 类型补充声明
// 主入口未导出的内部类型，在此重新导出

import 'pdfjs-dist'

declare module 'pdfjs-dist' {
  // 文本内容项（原定义在 types/src/display/api.d.ts）
  export interface TextItem {
    str: string
    dir: string
    width: number
    height: number
    transform: number[]
    fontName: string
    hasEOL: boolean
  }

  // 文本标记内容
  export interface TextMarkedContent {
    type: 'beginMarkedContent' | 'beginMarkedContentProps' | 'endMarkedContent'
    id?: string
  }

  // 目录节点
  export interface OutlineNode {
    title: string
    bold: boolean
    italic: boolean
    color: Uint8ClampedArray
    dest: string | Array<unknown> | null
    url: string | null
    unsafeUrl: string | undefined
    newWindow: boolean | undefined
    count: number | undefined
    items: OutlineNode[]
  }
}
