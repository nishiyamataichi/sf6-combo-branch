import { useOkiStore } from '@/stores/okiStore'
import { useSetupStore } from '@/stores/setupStore'

export type BranchKind = 'setup' | 'oki'

export function branchCopy(kind: BranchKind) {
  if (kind === 'oki') {
    return {
      title: '起き攻め',
      headingSuffix: 'の起き攻め',
      rootLabel: '起き攻め',
      notationPlaceholder: '起き攻めの内容。略称可',
      empty: 'この条件に合う起き攻めがありません。追加するか、条件チップを外してください。',
      editAria: '起き攻めを編集',
      deleteAria: '起き攻めを削除',
      createTitle: '起き攻めを追加',
      editTitle: '起き攻めを編集',
    }
  }

  return {
    title: 'セットアップ',
    headingSuffix: 'のセットアップ',
    rootLabel: 'セットアップ',
    notationPlaceholder: 'セットアップの内容。略称可',
    empty: 'この条件に合うセットアップがありません。追加するか、条件チップを外してください。',
    editAria: 'セットアップを編集',
    deleteAria: 'セットアップを削除',
    createTitle: 'セットアップを追加',
    editTitle: 'セットアップを編集',
  }
}

export function useBranchStore(kind: BranchKind) {
  return kind === 'oki' ? useOkiStore() : useSetupStore()
}
