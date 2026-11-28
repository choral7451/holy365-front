/**
 * 개인정보처리방침 · 이용약관 · 고객지원 문구 — 웹(한국어, /ko/…)과 iOS 앱(영어, /app/…)이 같이 쓴다.
 * 내용을 바꾸면 UPDATED 날짜도 바꾼다.
 */
export const LEGAL_UPDATED = '2026-11-28';
export const OPERATOR = 'artinfo';

export interface LegalSection {
  title: string;
  body: string[];
}

export interface LegalDoc {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}

type Lang = 'ko' | 'en';

export const PRIVACY: Record<Lang, LegalDoc> = {
  en: {
    title: 'Privacy Policy',
    updated: `Last updated ${LEGAL_UPDATED}`,
    intro: `This policy explains what HOLY365 (the iOS app and holy365 website, operated by ${OPERATOR}) collects, why, and how you can delete it. We do not sell your data, show ads, or track you across other apps or websites.`,
    sections: [
      {
        title: '1. What we collect',
        body: [
          'Account: when you sign in with Apple or Google we receive a user ID from that service and, if you allow it, your name, email address and profile photo. With Sign in with Apple you can hide your email.',
          'Your copying records: which verses you copied, how many times, the date and the time spent. These power your progress, streaks and the leaderboard.',
          'Display name: the name shown in the app and on the leaderboard. You can change it in Settings.',
          'Inquiries: the message, category, app version and (optional) email you send through Contact us.',
          'Technical logs: our servers keep standard request logs (IP address, time, error details) for security and troubleshooting.',
        ],
      },
      {
        title: '2. How we use it',
        body: [
          'To sign you in and keep your progress across devices.',
          'To show your statistics, streaks and your rank. The leaderboard shows your display name and verse count to other users.',
          'To answer your inquiries and fix problems.',
          'We do not use your data for advertising or profiling.',
        ],
      },
      {
        title: '3. Who processes it',
        body: [
          'Apple and Google, only to verify your sign-in.',
          'Our infrastructure providers, which store data on our behalf: Amazon Web Services (servers, file storage), Supabase (database) and Vercel (website hosting).',
          'We share data with others only when the law requires it.',
        ],
      },
      {
        title: '4. How long we keep it',
        body: [
          'Account and copying records are kept until you delete your account.',
          'When you delete your account, your profile and copying records are deleted immediately. Server logs are removed within 90 days. Inquiries are kept for up to 3 years to handle disputes, then deleted.',
        ],
      },
      {
        title: '5. Your choices',
        body: [
          'Delete your account any time in the app: Settings → Delete account. If you signed in with Apple, we also revoke the app’s access to your Apple ID.',
          'Change your display name in Settings.',
          'Ask us to access, correct or delete your data through Contact us.',
        ],
      },
      {
        title: '6. Children',
        body: ['HOLY365 is not directed to children under 13 and we do not knowingly collect their data. If you believe a child has given us data, contact us and we will delete it.'],
      },
      {
        title: '7. Security',
        body: ['Data is sent over HTTPS. Sign-in tokens are stored in the iOS Keychain. Access to our systems is limited to people who need it to run the service.'],
      },
      {
        title: '8. Changes',
        body: ['If this policy changes, we will update the date above and, for important changes, tell you in the app.'],
      },
      {
        title: '9. Contact',
        body: [`Operator: ${OPERATOR}. Contact us in the app (Settings → Contact us) or on the support page.`],
      },
    ],
  },
  ko: {
    title: '개인정보처리방침',
    updated: `최종 수정일 ${LEGAL_UPDATED}`,
    intro: `${OPERATOR}(이하 "운영자")는 홀리365 웹사이트와 iOS 앱(이하 "서비스")에서 어떤 정보를 왜 처리하고, 어떻게 지울 수 있는지 아래와 같이 알려 드립니다. 운영자는 개인정보를 판매하지 않으며, 광고나 다른 앱·사이트 추적에 쓰지 않습니다.`,
    sections: [
      {
        title: '1. 처리하는 개인정보',
        body: [
          '계정: 구글·카카오·네이버·애플로 로그인할 때 그 서비스의 회원 식별값과, 동의한 경우 이름·이메일·프로필 사진을 받습니다.',
          '필사 기록: 어떤 절을 몇 번, 언제, 얼마 동안 썼는지. 진행 현황·연속 기록·랭킹에 씁니다.',
          '표시 이름·프로필 사진·교회: 서비스와 랭킹·피드에 보이는 정보로, 설정에서 바꿀 수 있습니다.',
          '게시물·댓글: 피드에 올린 글, 사진, 성경 구절, 댓글, 좋아요.',
          '문의: 문의하기로 보낸 내용, 분류, 앱 버전, (선택) 이메일.',
          '접속 기록: 보안과 오류 확인을 위한 서버 접속 기록(IP, 시각, 오류 내용).',
        ],
      },
      {
        title: '2. 이용 목적',
        body: ['로그인과 기기 간 기록 유지', '진행 현황·연속 기록·랭킹 제공 (랭킹에는 표시 이름과 절 수가 다른 사용자에게 보입니다)', '피드·팔로우 등 커뮤니티 기능 제공', '문의 답변과 오류 해결'],
      },
      {
        title: '3. 처리 위탁',
        body: [
          'Amazon Web Services(서버·파일 저장), Supabase(데이터베이스), Vercel(웹사이트 호스팅)에 보관을 맡깁니다.',
          '로그인 확인을 위해 구글·카카오·네이버·애플과 정보를 주고받습니다.',
          '법령에 따른 요청이 있는 경우를 빼고 다른 곳에 제공하지 않습니다.',
        ],
      },
      {
        title: '4. 보유 기간',
        body: ['계정과 필사 기록은 탈퇴할 때까지 보관합니다.', '탈퇴하면 프로필·필사 기록·게시물을 바로 삭제합니다. 접속 기록은 90일 안에, 문의는 분쟁 처리를 위해 최대 3년 보관 후 삭제합니다.'],
      },
      {
        title: '5. 이용자의 권리',
        body: ['설정 → 회원 탈퇴로 언제든 계정을 삭제할 수 있습니다.', '표시 이름·프로필 사진·공개 설정은 설정에서 바꿀 수 있습니다.', '열람·정정·삭제·처리 정지는 문의하기로 요청할 수 있습니다.'],
      },
      {
        title: '6. 아동',
        body: ['서비스는 만 14세 미만 아동을 대상으로 하지 않으며, 그 정보를 알면서 수집하지 않습니다.'],
      },
      {
        title: '7. 안전성 확보',
        body: ['모든 통신은 HTTPS로 암호화하고, 시스템 접근은 서비스 운영에 필요한 사람으로 제한합니다.'],
      },
      {
        title: '8. 개인정보 보호책임자 및 문의',
        body: [`운영자: ${OPERATOR}. 고객지원 페이지 또는 앱의 설정 → 문의하기로 연락해 주세요.`],
      },
      {
        title: '9. 변경',
        body: ['내용이 바뀌면 위 수정일을 바꾸고, 중요한 변경은 서비스 안에서 알려 드립니다.'],
      },
    ],
  },
};

export const TERMS: Record<Lang, LegalDoc> = {
  en: {
    title: 'Terms of Use',
    updated: `Last updated ${LEGAL_UPDATED}`,
    intro: `These terms apply to the HOLY365 iOS app and website, operated by ${OPERATOR}. By creating an account or using HOLY365 you agree to them.`,
    sections: [
      {
        title: '1. The service',
        body: ['HOLY365 lets you copy the Bible verse by verse, track your progress and compare verse counts on a leaderboard. The King James Version text is in the public domain.'],
      },
      {
        title: '2. Your account',
        body: ['You sign in with Apple or Google. Keep your device secure; activity under your account is your responsibility. You must be at least 13 years old to use HOLY365.'],
      },
      {
        title: '3. Acceptable use',
        body: [
          'Your display name is visible to other users. Do not use names that are offensive, hateful, sexual, impersonate someone, or infringe others’ rights.',
          'Do not try to manipulate the leaderboard with scripts or automation, attack the service, or access other people’s data.',
          'You can report a name on the leaderboard, and block a user so you no longer see them. We review reports within 24 hours and may rename or remove content, or suspend accounts that break these rules.',
        ],
      },
      {
        title: '4. Paid features',
        body: [
          'If HOLY365 offers subscriptions, they are sold through the App Store. Payment is charged to your Apple ID at confirmation of purchase. Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period, and can be managed or cancelled in your Apple ID account settings. Any unused part of a free trial is forfeited when you buy a subscription.',
        ],
      },
      {
        title: '5. Ending your use',
        body: ['You can delete your account at any time in Settings. We may suspend or end access for serious or repeated violations of these terms.'],
      },
      {
        title: '6. Disclaimer',
        body: ['HOLY365 is provided “as is”. We work to keep it available and your records safe, but we cannot guarantee uninterrupted service. To the extent the law allows, we are not liable for indirect damages.'],
      },
      {
        title: '7. Changes and law',
        body: ['We may update these terms and will change the date above. These terms are governed by the laws of the Republic of Korea.'],
      },
      {
        title: '8. Contact',
        body: ['Questions? Use Contact us in the app (Settings → Contact us) or the support page.'],
      },
    ],
  },
  ko: {
    title: '이용약관',
    updated: `최종 수정일 ${LEGAL_UPDATED}`,
    intro: `이 약관은 ${OPERATOR}가 운영하는 홀리365 웹사이트와 iOS 앱 이용에 적용됩니다. 가입하거나 서비스를 이용하면 이 약관에 동의한 것으로 봅니다.`,
    sections: [
      {
        title: '1. 서비스',
        body: ['홀리365는 성경을 한 절씩 따라 쓰고 진행 현황을 확인하며, 랭킹·피드로 함께 필사할 수 있는 서비스입니다.', '성경전서 개역개정판의 저작권은 대한성서공회에 있으며, 서비스는 허가 범위 안에서 본문을 제공합니다. King James Version은 퍼블릭 도메인입니다.'],
      },
      {
        title: '2. 계정',
        body: ['소셜 계정으로 가입·로그인합니다. 계정에서 일어난 활동은 이용자에게 책임이 있습니다.'],
      },
      {
        title: '3. 이용 규칙',
        body: [
          '표시 이름·게시물·댓글에 욕설, 혐오, 음란, 타인 사칭, 권리 침해 내용을 올리지 마세요.',
          '자동화 도구로 랭킹을 조작하거나 서비스를 공격하거나 다른 사람의 정보에 접근하지 마세요.',
          '부적절한 게시물·댓글·이름은 신고할 수 있고, 사용자를 차단할 수 있습니다. 운영자는 신고를 24시간 안에 검토하며, 규칙을 어긴 내용을 삭제하거나 계정을 정지할 수 있습니다.',
        ],
      },
      {
        title: '4. 유료 기능',
        body: ['유료 구독은 App Store를 통해 판매되며, 결제·자동 갱신·해지는 Apple ID 계정 설정에서 관리합니다. 현재 기간이 끝나기 24시간 전까지 해지하지 않으면 자동으로 갱신됩니다.'],
      },
      {
        title: '5. 탈퇴와 이용 제한',
        body: ['설정에서 언제든 탈퇴할 수 있습니다. 약관을 심각하게 또는 반복해서 어기면 이용을 제한할 수 있습니다.'],
      },
      {
        title: '6. 책임의 한계',
        body: ['운영자는 안정적인 서비스와 기록 보관을 위해 노력하지만, 중단 없는 서비스를 보장하지는 않으며 법이 허용하는 범위에서 간접 손해에 책임지지 않습니다.'],
      },
      {
        title: '7. 약관 변경과 준거법',
        body: ['약관을 바꾸면 위 수정일을 바꾸고 서비스 안에서 알려 드립니다. 이 약관은 대한민국 법을 따릅니다.'],
      },
      {
        title: '8. 문의',
        body: ['고객지원 페이지 또는 앱의 설정 → 문의하기로 연락해 주세요.'],
      },
    ],
  },
};

export const SUPPORT = {
  en: {
    title: 'Support',
    lead: 'Send us a question, a bug report or an idea. We usually reply within 2 business days.',
    faq: [
      ['How does copying work?', 'Open a chapter and type the verse shown. Letters turn blue when they match. When the whole verse matches it is saved and the next verse opens.'],
      ['How do I delete my account?', 'In the app, go to Settings → Delete account. Your profile and copying records are deleted right away.'],
      ['I can’t sign in.', 'Check your connection and try again. If you used Apple before, choose Apple again; Google and Apple create separate accounts.'],
    ] as [string, string][],
    form: { category: 'Topic', message: 'Message', email: 'Email for our reply (optional)', send: 'Send', sending: 'Sending…', sent: 'Thanks — we received your message.', error: 'Could not send. Please try again.' },
    categories: { question: 'Question', bug: 'Something is broken', account: 'Account', suggestion: 'Suggestion', other: 'Other' },
    links: { privacy: 'Privacy Policy', terms: 'Terms of Use' },
  },
  ko: {
    title: '고객지원',
    lead: '궁금한 점, 오류, 제안을 보내 주세요. 보통 영업일 2일 안에 답변드립니다.',
    faq: [
      ['필사는 어떻게 하나요?', '장을 열고 보이는 절을 따라 입력하세요. 맞은 글자는 파랗게 바뀌고, 한 절이 모두 맞으면 저장된 뒤 다음 절로 넘어갑니다.'],
      ['탈퇴는 어떻게 하나요?', '설정 → 회원 탈퇴에서 할 수 있습니다. 프로필과 필사 기록은 바로 삭제됩니다.'],
      ['로그인이 안 돼요.', '인터넷 연결을 확인하고 다시 시도해 주세요. 처음 가입한 소셜 계정으로 로그인해야 같은 기록이 보입니다.'],
    ] as [string, string][],
    form: { category: '분류', message: '내용', email: '답장 받을 이메일 (선택)', send: '보내기', sending: '보내는 중…', sent: '문의를 받았습니다. 확인 후 답변드릴게요.', error: '보내지 못했어요. 다시 시도해 주세요.' },
    categories: { question: '질문', bug: '오류 신고', account: '계정', suggestion: '제안', other: '기타' },
    links: { privacy: '개인정보처리방침', terms: '이용약관' },
  },
};
