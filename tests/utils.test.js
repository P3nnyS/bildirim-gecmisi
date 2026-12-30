import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractOtpCode,
  canonicalizeAppId,
  getChatDescriptor,
  cleanGroupTitle,
  detectMediaInfo,
  isSummaryNoise,
  compareSemver,
  safeCsvCell,
  isDuplicateSenderBody
} from '../js/utils.js';

test('extractOtpCode handles spaced/hyphenated codes and ignores card last-4, amounts and years', () => {
  assert.equal(
    extractOtpCode('1245 ile biten kartınız için tek kullanımlık doğrulama kodunuz: 482-913. Kimseyle paylaşmayın.'),
    '482913'
  );
  assert.equal(
    extractOtpCode('Your verification code is 739 204'),
    '739204'
  );
  assert.equal(
    extractOtpCode('1245 ile biten kartınızdan 285,00 TL harcama yapılmıştır.'),
    ''
  );
  assert.equal(
    extractOtpCode('2026 yılında giriş onay kodunuz: 991822.'),
    '991822'
  );
  assert.equal(
    extractOtpCode('Giriş şifreniz 5512 olarak belirlendi.'),
    '5512'
  );
});

test('canonicalizeAppId & getChatDescriptor handle expanded apps, group cleanup, Discord and Telefon dedup', () => {
  assert.equal(canonicalizeAppId('org.whispersystems.signal', ''), 'org.whispersystems.signal');
  assert.equal(canonicalizeAppId('', 'Slack'), 'com.tinyspeck.chatlyio');
  assert.equal(canonicalizeAppId('', 'BiP'), 'com.turkcell.bip');
  assert.equal(canonicalizeAppId('', 'WhatsApp Business'), 'net.whatsapp.whatsappbusiness');

  assert.equal(cleanGroupTitle('Aile Grubu (3 mesaj)'), 'Aile Grubu');
  assert.equal(cleanGroupTitle('Proje (2 yeni mesaj)'), 'Proje');

  const waGrp = getChatDescriptor({
    appId: 'net.whatsapp.WhatsApp',
    appName: '',
    title: 'Ahmet',
    subtitle: 'Aile Grubu (4 yeni mesaj)',
    body: 'Selam'
  });
  assert.equal(waGrp.isGroup, true);
  assert.equal(waGrp.chatTitle, 'Aile Grubu');
  assert.equal(waGrp.sender, 'Ahmet');

  const waColon = getChatDescriptor({
    appId: 'net.whatsapp.WhatsApp',
    appName: '',
    title: 'Ev Ekibi: Mehmet',
    subtitle: '',
    body: 'Geldim'
  });
  assert.equal(waColon.isGroup, true);
  assert.equal(waColon.chatTitle, 'Ev Ekibi');
  assert.equal(waColon.sender, 'Mehmet');

  const discord = getChatDescriptor({
    appId: 'com.hammerandchisel.discord',
    appName: '',
    title: '#genel (Yazılım)',
    subtitle: 'Kerem',
    body: 'PR hazır'
  });
  assert.equal(discord.isGroup, true);
  assert.equal(discord.chatTitle, '#genel (Yazılım)');
  assert.equal(discord.sender, 'Kerem');

  const tel = getChatDescriptor({
    appId: 'com.apple.mobilephone',
    appName: '',
    title: 'Annem',
    subtitle: '',
    body: 'Annem'
  });
  assert.equal(tel.isGroup, false);
  assert.equal(tel.chatTitle, 'Telefon');
  assert.equal(tel.sender, 'Annem');

  const igDirect = getChatDescriptor({
    appId: 'com.burbn.instagram',
    appName: '',
    title: 'Zeynep',
    subtitle: 'Direct',
    body: 'Merhaba'
  });
  assert.equal(igDirect.isGroup, false);
  assert.equal(igDirect.chatTitle, 'Zeynep');
});

test('detectMediaInfo, isSummaryNoise, compareSemver, safeCsvCell', () => {
  assert.equal(detectMediaInfo('Bir çıkartma gönderdi')?.kind, 'sticker');
  assert.equal(detectMediaInfo('Sesli mesaj (0:14)')?.kind, 'voice');
  assert.equal(detectMediaInfo('Cevapsız görüntülü arama')?.kind, 'call');
  assert.equal(detectMediaInfo('Normal metin'), null);

  assert.equal(isSummaryNoise({ body: '5 sohbetten yeni mesajlar' }), true);
  assert.equal(isSummaryNoise({ body: '3 new messages' }), true);
  assert.equal(isSummaryNoise({ body: 'Akşam 5 gibi oradayım' }), false);

  assert.equal(compareSemver('0.4.0', '0.3.2'), 1);
  assert.equal(compareSemver('v0.4.0', '0.4.0'), 0);
  assert.equal(compareSemver('0.3.9', '0.4.0'), -1);

  assert.equal(safeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(safeCsvCell('Merhaba "dunya"'), '"Merhaba ""dunya"""');
});

test('isDuplicateSenderBody ignores variation selectors, extra spaces and trailing punctuation', () => {
  assert.equal(isDuplicateSenderBody('Ahmet ☎️', 'Ahmet ☎'), true);
  assert.equal(isDuplicateSenderBody('Kişi Adı ', 'Kişi  Adı:'), true);
  assert.equal(isDuplicateSenderBody('Ahmet', 'Akşam görüşelim'), false);
  assert.equal(isDuplicateSenderBody('', 'Merhaba'), false);
});

