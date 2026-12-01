export const MAX_NICKNAME_LENGTH = 12

// firestore.rules repeats these lists; tests/nickname.test.mjs keeps both copies identical.
export const BLOCKED_NICKNAME_WORDS = [
  'admin', 'administrator', 'assault', 'blood', 'fuck', 'kill', 'killer', 'murder', 'nazi', 'porn',
  'rape', 'rapist', 'sex', 'sexy', 'shit', 'slut', 'suicide', 'terror', 'terrorist', 'violent', 'whore', 'bitch',
  'arsehole', 'asshole', 'bastard', 'dickhead', 'douchebag', 'dumbass', 'faggot', 'nigger', 'wetback',
  'blowjob', 'cumshot', 'handjob', 'molester', 'rimjob',
  '운영자', '관리자', '강간', '겁탈', '고문', '나치', '따먹', '살인', '섹스', '성교', '성폭행', '성희롱', '야동', '음란',
  '자살', '잔혹', '테러', '폭력', '학살', '협박', '시발', '씨발', '병신', '개새끼', '좆', 'ㅅㅂ', 'ㅂㅅ',
  '개자식', '개시키', '개쉐끼', '미친년', '미친놈', '쌍년', '쌍놈', '썅년', '씨팔', '씨빨',
  '시팔', '씹새', '씹년', '씹창', '지랄', '엠창', '호로새끼',
]

// Ordinary words that contain a blocked word. They are cut out before the blocked-word check,
// so "skill" passes while "skillkill" is still rejected.
export const ALLOWED_NICKNAME_WORDS = [
  'skill', 'wessex', 'essex', 'sussex', 'middlesex', 'unisex', 'sextet', 'sexton', 'sextant',
  'grape', 'drape', 'scrape', 'trapeze', 'parapet', 'therapist', 'badminton',
  '시발점', '시발역', '성교육', '땅따먹기',
]

const allowedWords = new RegExp(ALLOWED_NICKNAME_WORDS.join('|'), 'g')
const blockedWords = new RegExp(BLOCKED_NICKNAME_WORDS.join('|'))
const nicknameFormat = /^[가-힣a-zA-Z0-9 _-]+$/u
const defaultNickname = /^익명 루팡( \d{4})?$/u

/** The comparison form used for blocked words and per-day uniqueness. */
export function nicknameKey(value: string) {
  return value.trim().toLowerCase().replace(/[\s_-]/g, '')
}

export function normalizeNickname(value: string) {
  return value.trim().replace(/\s+/g, ' ')
}

/** Generated names are not claimed, so several people can share one. */
export function isDefaultNickname(value: string) {
  return defaultNickname.test(value)
}

export function createAnonymousNickname() {
  return `익명 루팡 ${Math.floor(1000 + Math.random() * 9000)}`
}

export function containsBlockedWord(value: string) {
  return blockedWords.test(nicknameKey(value).replace(allowedWords, '|'))
}

export function validateNickname(value: string) {
  const nickname = value.trim()
  if (nickname.length < 2) return '닉네임은 2자 이상이어야 합니다.'
  if (nickname.length > MAX_NICKNAME_LENGTH) return `닉네임은 ${MAX_NICKNAME_LENGTH}자 이하여야 합니다.`
  if (!nicknameFormat.test(nickname)) return '닉네임에는 한글, 영문, 숫자, 공백, -, _만 사용할 수 있습니다.'
  if (containsBlockedWord(nickname)) return '사용할 수 없는 닉네임입니다.'
  return ''
}

/** A stored nickname that the server would now reject is replaced so saving never stalls. */
export function restoreNickname(saved: unknown) {
  if (typeof saved !== 'string') return createAnonymousNickname()
  const nickname = normalizeNickname(saved)
  return validateNickname(nickname) ? createAnonymousNickname() : nickname
}
