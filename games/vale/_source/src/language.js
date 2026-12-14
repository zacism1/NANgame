// Keep the arcade preference independent of the adventure and chess saves.
const key = 'nan-arcade-language'
function initialLanguage() {
  if (typeof window === 'undefined') return 'en'
  const requested = new URLSearchParams(location.search).get('lang')
  if (requested === 'th' || requested === 'en') return requested
  try {
    return localStorage.getItem(key) === 'th' ? 'th' : 'en'
  } catch {
    return 'en'
  }
}
let lang = initialLanguage()
export const text = (english, thai) => (lang === 'th' ? thai : english)

const words = {
  'Coral Cove': 'อ่าวปะการัง',
  'Tic-tac-toe': 'โอเอกซ์',
  'Lagoon 21': 'ไพ่ 21 ริมอ่าว',
  'Reef Pairs': 'จับคู่ไพ่ปะการัง',
  Chess: 'หมากรุกสากล',
  Rootwell: 'บ่อรากไม้',
  'Parrot Court': 'ลานนกแก้ว',
  'Tide Garden': 'สวนคลื่น',
  'Amber Spire': 'หออำพัน',
  'Cloud Market': 'ตลาดเมฆ',
  'Moon Archive': 'หอจันทรา',
  'The adventures of Zac': 'การผจญภัยของแซค',
  'The Council of Nans': 'สภาเหล่าแนน',
  'Enter the vale': 'เข้าสู่หุบเขา',
  Continue: 'เล่นต่อ',
  'How to play': 'วิธีเล่น',
  'Got it': 'เข้าใจแล้ว',
  'Rest by the fire': 'พักข้างกองไฟ',
  Resume: 'เล่นต่อ',
  'Sound off': 'เสียงปิดอยู่',
  'Sound on': 'เสียงเปิดอยู่',
  'Return to camp': 'กลับค่าย',
  'Title screen': 'หน้าหลัก',
  'Start over': 'เริ่มใหม่',
  'Start over?': 'เริ่มเกมใหม่ไหม?',
  'Keep playing': 'เล่นต่อ',
  'Clear and restart': 'ลบและเริ่มใหม่',
  'Zac’s journal': 'บันทึกของแซค',
  'Open map': 'เปิดแผนที่',
  'Cinder Hollow': 'หุบเถ้าถ่าน',
  'Orchid Falls': 'น้ำตกกล้วยไม้',
  'Sunbird Ridge': 'สันเขานกกินปลี',
  Mistwood: 'ป่าหมอก',
  'Jaguar Bluff': 'ผาจากัวร์',
  'Temple of Dawn': 'วิหารรุ่งอรุณ',
  'Guardian Nan': 'แนนผู้พิทักษ์',
  'Keeper Nan': 'แนนผู้พิทักษ์',
  'Ranger Nan': 'แนนเจ้าป่า',
  'Sage Nan': 'แนนนักปราชญ์',
  'Scout Nan': 'แนนนักสำรวจ',
  'Elder Nan': 'แนนผู้อาวุโส',
  'Nan the Bard': 'แนนนักเล่านิทาน',
  'Merchant Nan': 'แม่ค้าแนน',
  'Chess Nan': 'แนนเซียนหมากรุก',
  'Wild boar': 'หมูป่า',
  'Golden jaguar': 'เสือจากัวร์ทอง',
  'Scarlet macaw': 'นกมาคอว์แดง',
  'Jade shard': 'เศษหยก',
  'Sun vault': 'ห้องสมบัติสุริยัน',
  'Vault unlocked': 'เปิดห้องสมบัติแล้ว',
  'Jade shard · +8 gold': 'เศษหยก · +8 ทอง',
  'View journal': 'ดูบันทึก',
  'Buy boots · 45 gold': 'ซื้อรองเท้า · 45 ทอง',
  Leave: 'ออกจากร้าน',
  'Trail boots equipped': 'สวมรองเท้าเดินป่าแล้ว',
  'The gate is sealed': 'ประตูถูกผนึกไว้',
  'Find the camps': 'ตามหาค่าย',
  'Replay · 8 gold': 'เล่นอีกครั้ง · 8 ทอง',
  'Awaken the temple': 'ปลุกวิหาร',
  'Attempt trial · 20 gold': 'เริ่มบททดสอบ · 20 ทอง',
  'Keeper of the Vale': 'ผู้พิทักษ์หุบเขา',
  'Trial complete': 'ผ่านบททดสอบแล้ว',
  'Seal earned': 'ได้รับตราแล้ว',
  'Fast travel unlocked · +10 gold': 'ปลดล็อกการเดินทางด่วน · +10 ทอง',
  Unlock: 'ปลดล็อก',
  'Play chess': 'เล่นหมากรุก',
  Befriend: 'ผูกมิตร',
  Collect: 'เก็บ',
  Talk: 'คุย',
  Trade: 'ซื้อขาย',
  Listen: 'ฟัง',
  Interact: 'โต้ตอบ',
  Map: 'แผนที่',
  'World map': 'แผนที่โลก',
  Journal: 'บันทึก',
  Sprint: 'วิ่งเร็ว',
  Close: 'ปิด',
  Pause: 'พักเกม',
  'Toggle sound': 'เปิดหรือปิดเสียง',
  'Entering…': 'กำลังเข้าเกม…',
  'Approach Guardian Nan by the fire.': 'เดินไปหาแนนผู้พิทักษ์ข้างกองไฟ',
  'Saving unavailable on this device.': 'อุปกรณ์นี้บันทึกเกมไม่ได้',
  'Move closer to a Nan, animal or jade shard.': 'เดินเข้าไปใกล้แนน สัตว์ หรือเศษหยก',
  'Couldn’t enter the vale': 'เข้าหุบเขาไม่ได้',
  Retry: 'ลองอีกครั้ง',
  'The last flame': 'เปลวไฟสุดท้าย',
  'Nine embers': 'ไฟเก้ากอง',
  Reset: 'เริ่มใหม่',
  'New puzzle': 'เปลี่ยนปริศนา',
  'The last stone': 'หินก้อนสุดท้าย',
  Rematch: 'ขอแก้มือ',
  'Forest echoes': 'เสียงสะท้อนในป่า',
  Replay: 'ดูอีกครั้ง',
  'Mistwood crossing': 'ข้ามป่าหมอก',
  'Play again': 'เล่นอีกครั้ง',
  'Leave & save': 'บันทึกแล้วออก',
  Resign: 'ยอมแพ้',
  'Resign this game?': 'ยอมแพ้เกมนี้ไหม?',
}
export const tr = (label) => (lang === 'th' ? (words[label] ?? label) : label)

export function initLanguage(isReturning, refreshSeals) {
  const selector = document.querySelector('.language')
  const play = document.querySelector('#play')
  function render() {
    document.documentElement.lang = lang
    selector.setAttribute('aria-label', text('Language', 'ภาษา'))
    for (const button of selector.children)
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang))
    document.querySelector('.eyebrow').textContent = tr('The adventures of Zac')
    document.querySelector('.sub').textContent = tr('The Council of Nans')
    document.querySelector('#help span').textContent = tr('How to play')
    document.querySelector('.tips').textContent = text(
      'WASD to move  •  Drag to look',
      'เดินด้วย WASD  •  ลากเพื่อมองรอบตัว',
    )
    document.querySelector('.painting').alt = text(
      'Zac and Nan at the Temple of Dawn',
      'แซคกับแนนที่วิหารรุ่งอรุณ',
    )
    document.querySelector('.stats strong').textContent = document.querySelector('.face img').alt = text(
      'Zac',
      'แซค',
    )
    for (const [id, label] of Object.entries({
      '.audio': 'Toggle sound',
      '#pause': 'Pause',
      '#mini': 'World map',
      '#map': 'Map',
      '#run': 'Sprint',
      '#journal': 'Journal',
    })) {
      document.querySelector(id).setAttribute('aria-label', tr(label))
    }
    play.textContent = tr(isReturning() ? 'Continue' : 'Enter the vale')
    let back = '../../?lang=' + lang
    try {
      if (localStorage.getItem(key) === lang) back = '../../'
    } catch {}
    document.querySelector('.back').href = back
    refreshSeals()
  }
  selector.addEventListener('click', (e) => {
    const choice = e.target.closest('button')?.dataset.lang
    if (!choice || choice === lang || play.disabled) return
    lang = choice
    try {
      localStorage.setItem(key, lang)
    } catch {}
    const url = new URL(location.href)
    url.searchParams.set('lang', lang)
    history.replaceState(null, '', url)
    render()
  })
  render()
}
