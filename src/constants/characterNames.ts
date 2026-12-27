export const CHARACTER_NAME_JA: Record<string, string> = {
  // 既存15キャラ
  alex: 'アレックス',
  arjun: 'アルジュン',
  'c.viper': 'C.ヴァイパー',
  cammy: 'キャミィ',
  ed: 'エド',
  elena: 'エレナ',
  gouki: '豪鬼',
  ingrid: 'イングリッド',
  mai: '舞',
  rashid: 'ラシード',
  sagat: 'サガット',
  terry: 'テリー',
  vega: 'ベガ',
  yasmine: 'ヤスミン',
  'a.k.i': 'A.K.I.',

  // 追加17キャラ
  blanka: 'ブランカ',
  'chun-li': '春麗',
  deejay: 'ディージェイ',
  dhalsim: 'ダルシム',
  'e.honda': 'エドモンド本田',
  guile: 'ガイル',
  jamie: 'ジェイミー',
  jp: 'JP',
  juri: 'ジュリ',
  ken: 'ケン',
  kimberly: 'キンバリー',
  lily: 'リリー',
  luke: 'ルーク',
  manon: 'マノン',
  marisa: 'マリーザ',
  ryu: 'リュウ',
  zangief: 'ザンギエフ',
}

export function characterDisplayName(slug: string): string {
  return CHARACTER_NAME_JA[slug] ?? CHARACTER_NAME_JA[slug.toLowerCase()] ?? slug
}
