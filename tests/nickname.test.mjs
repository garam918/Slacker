import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ALLOWED_NICKNAME_WORDS, BLOCKED_NICKNAME_WORDS, containsBlockedWord, isDefaultNickname, nicknameKey, restoreNickname, validateNickname,
} from '../src/nickname.ts'

const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
const ruleWords = name => rules.match(new RegExp(`function ${name}\\(\\) \\{\\s*return '(?:\\.\\*\\()?([^')]+)\\)?(?:\\.\\*)?';`))[1].split('|')

test('the server rules use exactly the client word lists', () => {
  assert.deepEqual(ruleWords('blockedNicknameWords'), BLOCKED_NICKNAME_WORDS)
  assert.deepEqual(ruleWords('allowedNicknameWords'), ALLOWED_NICKNAME_WORDS)
})

test('ordinary words that contain a blocked word are accepted', () => {
  for (const name of ['skill', 'Skills', 'Essex', 'Sussex', 'unisex', 'grape', 'Drape', 'scraper', 'therapist', 'badminton', '시발점', '성교육', '땅따먹기']) {
    assert.equal(validateNickname(name), '', name)
  }
})

test('blocked words stay blocked, including inside allowed words and across separators', () => {
  for (const name of ['kill', 'killer', 'skillkill', 'Sex Pistols', 's-e-x', 'admin_1', 'fuck', '시발', '씨 발']) {
    assert.equal(validateNickname(name), '사용할 수 없는 닉네임입니다.', name)
  }
  // Lone consonants are already outside the allowed characters.
  assert.match(validateNickname('ㅅㅂ'), /한글, 영문/)
  assert.equal(containsBlockedWord('ki skill ll'), false)
})

test('new abusive expressions are blocked inside nicknames, including across separators', () => {
  for (const name of ['왕개자식', '미친-놈', '씨_빨', 'Dumb-Ass99', 'BLOW_JOB', 'WetBack7']) {
    assert.equal(validateNickname(name), '사용할 수 없는 닉네임입니다.', name)
  }
})

test('ordinary names with similar spellings still pass the filter', () => {
  for (const name of ['미친과학자', '팔등신', 'Dickens', 'Assassin', 'Scunthorpe']) {
    assert.equal(validateNickname(name), '', name)
  }
})

test('format and length rules match the input field', () => {
  assert.match(validateNickname('a'), /2자 이상/)
  assert.match(validateNickname('가'.repeat(13)), /12자 이하/)
  assert.match(validateNickname('a.b'), /한글, 영문/)
  assert.equal(validateNickname('  Garam_Kim  '), '')
})

test('case and spacing variants share one uniqueness key', () => {
  assert.equal(nicknameKey('Garam Kim'), nicknameKey('garam-kim'))
  assert.equal(nicknameKey('철 수'), '철수')
})

test('generated names are recognized and stored names that would be rejected are replaced', () => {
  assert.equal(isDefaultNickname('익명 루팡 1234'), true)
  assert.equal(isDefaultNickname('익명 루팡'), true)
  assert.equal(isDefaultNickname('익명 루팡 12'), false)
  assert.equal(restoreNickname('  철수  '), '철수')
  for (const saved of [null, 3, '[object Object]', 'killer', 'x']) assert.ok(isDefaultNickname(restoreNickname(saved)), String(saved))
})
