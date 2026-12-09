/* Robotik kodlama kursu (önizleme sürümü, içerik Türkçe).
   Konu sırası ilkokul ve ortaokul robotik kodlama programlarındaki ortak sıraya dayanır:
   robot ve algoritma → yön komutları ve hata ayıklama → döngüler → ışık ve ses çıkışları → sensörlerle karar
   (engel, çizgi, ışık) → değişken ve fonksiyon → 5×5 LED ekran → labirent algoritması → güvenlik ve etik.
   Alıştırma türleri: info, mc, fill, order (mevcut) + robot (robot.js: haritada çalıştırılıp hedefle doğrulanır).
   robot alıştırması: { t:'robot', q, world | worlds:[...], starter, sol, goal:{...}, has:[...], maxLines } */
(function (G) {
  'use strict';
  const CODE = G.CODE = G.CODE || {};
  const USE = (re, tr) => ({ re: new RegExp(re), msg: tr });
  const FOR = USE('for\\s+\\w+\\s+in\\s+range', 'Bu görevde bir for döngüsü kullan.');
  const WHILE = USE('while\\s', 'Bu görevde bir while döngüsü kullan.');
  const IF = USE('\\bif\\s', 'Bu görevde if ile karar ver.');
  const LINE_FOLLOW = 'while not hedefte():\n    if cizgi("on"):\n        ileri()\n    elif cizgi("sag"):\n        saga_don()\n    elif cizgi("sol"):\n        sola_don()';

  const robotik = {
    id: 'robotik', lang: 'robot', name: 'Robotik', color: '#34d399', icon: 'robot',
    title: 'Robotik kodlama',
    tagline: 'Quatro’yu kodla: hareket, döngü, sensör ve karar.',
    story: 'Quatro’nun tekerlekleri, sensörleri ve ışıkları hazır; ne yapacağını ise sen yazacaksın.',
    units: [
      /* ================= 1. BAŞLANGIÇ: Robot ve algoritma ================= */
      {
        id: 'r1', color: '#34d399', title: 'Robot ve algoritma', desc: 'Robotun parçaları, adım adım komutlar, yönler ve hata ayıklama',
        lessons: [
          {
            id: 'r1l1', title: 'Quatro ile tanış', story: 'Quatro ilk adımını atmaya hazır. Ona ne yapacağını sen söyleyeceksin.',
            ex: [
              { t: 'info', title: 'Robot nedir?', body: 'Bir robotun üç temel parçası vardır:<br>• <b>Sensörler</b> çevreyi algılar (göz ve kulak gibi).<br>• <b>Beyin</b>, yani senin yazdığın kod, karar verir.<br>• <b>Motorlar</b> ve ışıklar iş yapar.<br>Sensörden gelen bilgiye <b>girdi</b>, motora ya da ışığa giden komuta <b>çıktı</b> denir.' },
              { t: 'mc', q: 'Hangisi bir <b>sensördür</b>?', opts: ['Mesafe sensörü', 'Tekerlek motoru', 'LED ışık', 'Hoparlör'], a: 0, why: 'Mesafe sensörü çevreden bilgi toplar, yani girdidir. Motor, LED ve hoparlör çıktıdır.' },
              { t: 'info', title: 'Algoritma', body: '<b>Algoritma</b>, bir işi bitirmek için sırayla yapılan adımlardır. Robot adımları tam yazıldığı sırayla uygular.<br><code>ileri()</code> Quatro’yu bir kare ileri götürür, <code>ileri(3)</code> üç kare. Örneği çalıştırıp izle.', code: 'ileri()\nileri(3)', world: { map: ['R...G'], dir: 'E' } },
              { t: 'robot', q: 'Quatro’yu bayrağa götür.', world: { map: ['R.....G'], dir: 'E' }, starter: '', sol: 'ileri(6)', goal: { at: true } },
              { t: 'mc', q: 'Bu kod çalışınca Quatro hangi harfin üstünde durur?', code: 'ileri(2)', world: { map: ['RABCD'], dir: 'E' }, opts: ['A', 'B', 'C', 'D'], a: 1, why: '<code>ileri(2)</code> iki kare ilerletir: önce A, sonra B.' },
              { t: 'robot', q: 'Bu kez Quatro <b>aşağı</b> bakıyor. Bayrağa götür.', world: { map: ['R', '.', '.', '.', 'G'], dir: 'S' }, starter: '', sol: 'ileri(4)', goal: { at: true } }
            ]
          },
          {
            id: 'r1l2', title: 'Dön ve ilerle', story: 'Yollar her zaman düz değil. Quatro’ya dönmeyi öğret.',
            ex: [
              { t: 'info', title: 'Dönüşler', body: '<code>sola_don()</code> ve <code>saga_don()</code> Quatro’yu olduğu yerde 90° döndürür; yerini değiştirmez.<br>Sol ve sağ, <b>Quatro’nun baktığı yöne göre</b> belirlenir. Burnundaki üçgen baktığı yönü gösterir.', code: 'ileri(2)\nsaga_don()\nileri(2)', world: { map: ['R..', '##.', '##G'], dir: 'E' } },
              { t: 'order', q: 'Quatro’yu bayrağa götüren komutları sırala.', lines: ['ileri(2)', 'sola_don()', 'ileri()'], world: { map: ['###', '##G', 'R..'], dir: 'E' } },
              { t: 'robot', q: 'Köşeyi dön ve bayrağa ulaş.', world: { map: ['R...#', '###.#', '###.#', '###G#'], dir: 'E' }, starter: '', sol: 'ileri(3)\nsaga_don()\nileri(3)', goal: { at: true } },
              { t: 'mc', q: 'Quatro sağa (doğuya) bakıyor. <code>sola_don()</code> iki kez çalışırsa hangi yöne bakar?', opts: ['Sola (batıya)', 'Yukarı (kuzeye)', 'Aşağı (güneye)', 'Yine sağa'], a: 0, why: 'İki kez 90° dönmek 180° demektir: Quatro arkasını döner.' },
              { t: 'robot', q: 'Merdiveni in: sağa, aşağı, sağa, aşağı… Bayrağa kadar.', world: { map: ['R.###', '#..##', '##..#', '###.G'], dir: 'E' }, starter: 'ileri()\nsaga_don()\n', sol: 'ileri()\nsaga_don()\nileri()\nsola_don()\nileri()\nsaga_don()\nileri()\nsola_don()\nileri()\nsaga_don()\nileri()\nsola_don()\nileri()', goal: { at: true } }
            ]
          },
          {
            id: 'r1l3', title: 'Hata ayıkla', story: 'Quatro duvara tosladı! Kodda bir hata var.',
            ex: [
              { t: 'info', title: 'Hata ayıklama', body: 'Programdaki yanlışa <b>hata</b> (bug), onu bulup düzeltmeye <b>hata ayıklama</b> (debugging) denir.<br>Yöntem: 1) Çalıştır. 2) Quatro’nun nerede yanlış gittiğini izle. 3) O satırı düzelt. 4) Tekrar dene.<br>Not: haritanın kenarı da duvar sayılır.' },
              { t: 'robot', q: 'Bu kod Quatro’yu duvara çarptırıyor. Önce <b>Çalıştır</b>’a bas, hatayı bul ve düzelt.', world: { map: ['##G#', '##.#', 'R..#'], dir: 'E' }, starter: 'ileri(2)\nsaga_don()\nileri(2)', sol: 'ileri(2)\nsola_don()\nileri(2)', goal: { at: true } },
              { t: 'mc', q: 'Quatro dümdüz 4 kare ötedeki bayrağa gitmeli. Hangi satır hatalı?', code: 'ileri(2)\nsaga_don()\nileri(2)', world: { map: ['R...G'], dir: 'E' }, opts: ['ileri(2)', 'saga_don()', 'Hiçbiri, kod doğru'], a: 1, why: 'Yol düz; dönmeye gerek yok. <code>saga_don()</code> satırını silince Quatro bayrağa varır.' },
              { t: 'robot', q: 'Quatro bir kare fazla gidiyor. Düzelt.', world: { map: ['R...#', '###.#', '###G#'], dir: 'E' }, starter: 'ileri(4)\nsaga_don()\nileri(2)', sol: 'ileri(3)\nsaga_don()\nileri(2)', goal: { at: true } },
              { t: 'fill', q: 'Quatro’yu sola döndüren komutu tamamla.', code: '___()', opts: ['sola_don', 'saga_don', 'sol', 'don_sol'], a: 0 }
            ]
          }
        ],
        project: {
          id: 'rp1', title: 'Proje: Labirent kuryesi', story: 'Quatro’nun paketi labirentin öbür ucunda bekleniyor.',
          ex: [
            { t: 'robot', q: 'Labirentin içinden bayrağa ulaş. Önce yolu kafanda adım adım planla.', world: { map: ['R.#....', '#.#.##.', '#...#G.'], dir: 'E' }, starter: '', sol: 'ileri()\nsaga_don()\nileri(2)\nsola_don()\nileri(2)\nsola_don()\nileri(2)\nsaga_don()\nileri(3)\nsaga_don()\nileri(2)\nsaga_don()\nileri()', goal: { at: true } },
            { t: 'robot', q: 'Dönüş yolu: bu kez bayrak başladığın köşenin tam karşısında.', world: { map: ['.....G', '.####.', '.#....', 'R#.###'], dir: 'N' }, starter: '', sol: 'ileri(3)\nsaga_don()\nileri(5)', goal: { at: true } }
          ]
        }
      },
      /* ================= 2. KOLAY: Döngüler, ışık ve ses ================= */
      {
        id: 'r2', color: '#22d3ee', title: 'Döngüler, ışık ve ses', desc: 'for döngüsü, LED ışık, nota çalma ve dans eden robot',
        lessons: [
          {
            id: 'r2l1', title: 'Tekrar et', story: 'Aynı komutu tekrar tekrar yazmak yorucu. Quatro’ya tekrar etmeyi öğret.',
            ex: [
              { t: 'info', title: 'for döngüsü', body: 'Aynı komutları tekrar tekrar yazmak yerine <b>döngü</b> kullanırız.<br><code>for i in range(4):</code> altındaki <b>girintili</b> (4 boşluk içerde) satırları 4 kez çalıştırır.', code: 'for i in range(4):\n    ileri(2)\n    saga_don()', world: { map: ['R..', '.#.', '...'], dir: 'E' } },
              { t: 'mc', q: 'Bu kodda <code>ileri()</code> toplam kaç kez çalışır?', code: 'for i in range(3):\n    ileri()\n    saga_don()\nileri()', opts: ['3', '4', '6', '1'], a: 1, why: 'Döngünün içinde 3 kez, döngüden sonra 1 kez daha: toplam 4.' },
              { t: 'robot', q: 'Kenarı 3 kare olan bir kare çiz ve başladığın yere dön. <b>for</b> döngüsü kullan.', world: { map: ['R...', '.##.', '.##.', '....'], dir: 'E' }, starter: '', sol: 'for i in range(4):\n    ileri(3)\n    saga_don()', goal: { home: true, visit: [[3, 0], [3, 3], [0, 3]] }, has: [FOR] },
              { t: 'robot', q: 'Merdiveni hatırla! Bu kez döngüyle en fazla 6 satırda in.', world: { map: ['R.###', '#..##', '##..#', '###.G'], dir: 'E' }, starter: 'for i in range(3):\n    \n', sol: 'for i in range(3):\n    ileri()\n    saga_don()\n    ileri()\n    sola_don()\nileri()', goal: { at: true }, has: [FOR], maxLines: 6 },
              { t: 'fill', q: 'Quatro’yu 5 kez ileri götüren döngüyü tamamla.', code: 'for i in ___(5):\n    ileri()', opts: ['range', 'repeat', 'loop', 'times'], a: 0 },
              { t: 'order', q: 'Kare çizen programı sırala.', lines: ['for i in range(4):', '    ileri(3)', '    saga_don()'] }
            ]
          },
          {
            id: 'r2l2', title: 'Işık ve ses', story: 'Quatro’nun tepesinde renkli bir LED, içinde de küçük bir hoparlör var.',
            ex: [
              { t: 'info', title: 'Çıktılar: ışık ve ses', body: '<code>isik("yesil")</code> tepedeki LED’i yakar. Renkler: <b>kirmizi, yesil, mavi, sari, beyaz, mor</b>. Söndürmek için <code>isik("kapali")</code>.<br><code>ses("do")</code> bir nota çalar: do, re, mi, fa, sol, la, si.<br><code>bekle(1)</code> 1 saniye bekler.', code: 'isik("kirmizi")\nbekle(1)\nisik("sari")\nbekle(1)\nisik("yesil")\nses("do")', world: { map: ['R'], dir: 'S' } },
              { t: 'robot', q: 'Trafik ışığı: sırayla <b>kırmızı</b>, <b>sarı</b>, <b>yeşil</b> yak; aralarda 1 saniye bekle. Sonra bayrağa git.', world: { map: ['R..G'], dir: 'E' }, starter: '', sol: 'isik("kirmizi")\nbekle(1)\nisik("sari")\nbekle(1)\nisik("yesil")\nileri(3)', goal: { at: true, lights: ['kirmizi', 'sari', 'yesil'] } },
              { t: 'robot', q: 'Melodi: <b>do, re, mi, do</b> notalarını sırayla çal.', world: { map: ['R'], dir: 'S' }, starter: '', sol: 'ses("do")\nses("re")\nses("mi")\nses("do")', goal: { notes: ['do', 're', 'mi', 'do'] } },
              { t: 'robot', q: 'Dans eden robot: <b>4 kez</b> tekrarla → sağa dön, mor yak, sola dön, mavi yak.', world: { map: ['...', '.R.', '...'], dir: 'S' }, starter: '', sol: 'for i in range(4):\n    saga_don()\n    isik("mor")\n    sola_don()\n    isik("mavi")', goal: { turns: 8, lights: ['mor', 'mavi', 'mor', 'mavi', 'mor', 'mavi', 'mor', 'mavi'] }, has: [FOR] },
              { t: 'mc', q: 'Bu kod kaç nota çalar?', code: 'for i in range(3):\n    ses("la")', opts: ['1', '3', '4', 'Hiç'], a: 1, why: 'Döngü 3 kez döner; her seferinde bir <code>la</code> çalınır.' }
            ]
          }
        ],
        project: {
          id: 'rp2', title: 'Proje: Işık gösterisi', story: 'Okulun bilim şenliğinde Quatro sahneye çıkıyor.',
          ex: [
            { t: 'robot', q: 'Kenarı 3 kare olan kare çiz. Her köşeye varınca <b>sarı</b> ışık yak ve <b>do</b> çal. Başladığın yere dön.', world: { map: ['R...', '.##.', '.##.', '....'], dir: 'E' }, starter: '', sol: 'for i in range(4):\n    ileri(3)\n    isik("sari")\n    ses("do")\n    saga_don()', goal: { home: true, visit: [[3, 0], [3, 3], [0, 3]], lights: ['sari', 'sari', 'sari', 'sari'], notes: ['do', 'do', 'do', 'do'] }, has: [FOR] },
            { t: 'robot', q: 'Devriye arabası: <b>3 kez</b> → kırmızı yak, mavi yak, bir kare ilerle.', world: { map: ['R..G'], dir: 'E' }, starter: '', sol: 'for i in range(3):\n    isik("kirmizi")\n    isik("mavi")\n    ileri()', goal: { at: true, lights: ['kirmizi', 'mavi', 'kirmizi', 'mavi', 'kirmizi', 'mavi'] }, has: [FOR] }
          ]
        }
      },
      /* ================= 3. ORTA: Sensörler ve kararlar ================= */
      {
        id: 'r3', color: '#ffd43b', title: 'Sensörler ve kararlar', desc: 'Engel sensörü, while ve if, çizgi izleyen robot, ışık sensörü',
        lessons: [
          {
            id: 'r3l1', title: 'Engel sensörü', story: 'Quatro’nun önündeki mesafe sensörü engelleri görür. Artık harita bilmeden de yol bulabilir.',
            ex: [
              { t: 'info', title: 'Sensörle karar ver', body: '<code>engel_var()</code> Quatro’nun hemen önünde engel varsa <code>True</code>, yoksa <code>False</code> döndürür.<br><code>if</code> bir koşula göre karar verir: koşul doğruysa altındaki satırlar çalışır, değilse <code>else</code> kısmı.', code: 'if engel_var():\n    saga_don()\nelse:\n    ileri()', world: { map: ['R#', '..'], dir: 'E' } },
              { t: 'info', title: 'while döngüsü', body: '<code>while</code>, koşul doğru olduğu <b>sürece</b> tekrarlar. Kaç kez döneceğini bilmediğimizde kullanırız.<br><code>while not engel_var():</code> → önünde engel olmadığı sürece.', code: 'while not engel_var():\n    ileri()', world: { map: ['R....#'], dir: 'E' } },
              { t: 'robot', q: 'Duvara kadar git ve dur. Yolun kaç kare olduğunu bilmiyorsun: kodun <b>üç farklı haritada</b> da çalışmalı.', worlds: [{ map: ['R..#'], dir: 'E' }, { map: ['R......#'], dir: 'E' }, { map: ['R....#'], dir: 'E' }], starter: '', sol: 'while not engel_var():\n    ileri()', goal: { stopAtWall: true }, has: [WHILE] },
              { t: 'mc', q: '<code>engel_var()</code> hangi tür değer döndürür?', opts: ['True ya da False', 'Bir sayı', 'Bir renk', 'Hiçbir şey'], a: 0, why: 'Evet/hayır sorusunun cevabı mantıksal bir değerdir: True ya da False.' },
              { t: 'robot', q: 'Koridorun sonunda duvar varsa <b>sağa dön</b>, yoksa ilerle. <code>hedefte()</code> Quatro bayraktayken True olur. İki haritada da çalışsın.', worlds: [{ map: ['R...#', '###.#', '###G#'], dir: 'E' }, { map: ['R.#', '#.#', '#.#', '#G#'], dir: 'E' }], starter: 'while not hedefte():\n    ', sol: 'while not hedefte():\n    if engel_var():\n        saga_don()\n    else:\n        ileri()', goal: { at: true }, has: [WHILE, IF] },
              { t: 'robot', q: 'Park et: <code>mesafe()</code> önündeki boş kare sayısını verir. Duvarla arada <b>tam 1 kare</b> kalınca dur.', worlds: [{ map: ['R.....#'], dir: 'E' }, { map: ['R...#'], dir: 'E' }], starter: '', sol: 'while mesafe() > 1:\n    ileri()', goal: { gap: 1 }, has: [WHILE] }
            ]
          },
          {
            id: 'r3l2', title: 'Çizgi izleyen robot', story: 'Depolarda robotlar yerdeki siyah bandı izleyerek yük taşır. Quatro da öğrenebilir.',
            ex: [
              { t: 'info', title: 'Çizgi sensörü', body: 'Quatro’nun altında çizgi sensörleri var:<br>• <code>cizgi("on")</code> önündeki karede çizgi var mı?<br>• <code>cizgi("sol")</code>, <code>cizgi("sag")</code> sol ve sağ taraftaki karede?<br>• <code>cizgi("alt")</code> tam altında?<br><code>elif</code>, “değilse ve şu doğruysa” demektir.', code: LINE_FOLLOW, world: { map: ['S---..', '...-..', '...---', '.....F'], dir: 'E' } },
              { t: 'robot', q: 'Çizgiyi izle: önde çizgi varsa ilerle; yoksa sağda varsa sağa, solda varsa sola dön. Bayrağa varınca dur. <b>Üç haritada</b> da çalışmalı.', worlds: [{ map: ['S---..', '...-..', '...---', '.....F'], dir: 'E' }, { map: ['......', 'S--...', '..-...', '..---F'], dir: 'E' }, { map: ['...--F', '...-..', 'S---..'], dir: 'E' }], starter: 'while not hedefte():\n    if cizgi("on"):\n        ileri()\n', sol: LINE_FOLLOW, goal: { at: true }, has: [WHILE] },
              { t: 'mc', q: 'Çizgi izleyen robotta neden döngü kullanırız?', opts: ['Robot çizgiyi her adımda yeniden kontrol etmeli', 'Kod daha renkli görünsün diye', 'Döngü motoru hızlandırır', 'Gerek yok, bir kez bakmak yeter'], a: 0, why: 'Yol kıvrılır; robot her adımda sensöre yeniden bakıp karar vermelidir.' },
              { t: 'robot', q: 'Teslimat bitti sinyali: çizgiyi izleyip bayrağa var, sonra <b>yeşil</b> ışık yak ve <b>sol</b> notasını çal.', worlds: [{ map: ['......', 'S--...', '..-...', '..---F'], dir: 'E' }, { map: ['...--F', '...-..', 'S---..'], dir: 'E' }], starter: '', sol: LINE_FOLLOW + '\nisik("yesil")\nses("sol")', goal: { at: true, lights: ['yesil'], notes: ['sol'] }, has: [WHILE] }
            ]
          },
          {
            id: 'r3l3', title: 'Karanlık tünel', story: 'Önde karanlık bir tünel var. Quatro’nun farını kendi kendine yakması gerek.',
            ex: [
              { t: 'info', title: 'Işık sensörü', body: '<code>isik_seviyesi()</code> ortamın ne kadar aydınlık olduğunu 0 ile 100 arasında ölçer. Koyu renkli (karanlık) karelerde 10, aydınlıkta 80 okur.<br>Gece lambaları ve otomobil farları bu tür bir sensörle kendiliğinden yanar.' },
              { t: 'mc', q: '<code>isik_seviyesi()</code> 80 okursa hangi komut çalışır?', code: 'if isik_seviyesi() < 30:\n    isik("beyaz")\nelse:\n    isik("kapali")', opts: ['isik("beyaz")', 'isik("kapali")', 'İkisi de', 'Hiçbiri'], a: 1, why: '80, 30’dan küçük değil; koşul yanlış olduğu için <code>else</code> çalışır.' },
              { t: 'robot', q: 'Tünelden geç: her adımdan sonra ışığı ölç; <b>30’dan azsa</b> farı (beyaz) yak, değilse söndür. Bayrağa kadar git.', worlds: [{ map: ['R.~~~..G'], dir: 'E' }, { map: ['R~~.~~.G'], dir: 'E' }], starter: 'while not hedefte():\n    ileri()\n', sol: 'while not hedefte():\n    ileri()\n    if isik_seviyesi() < 30:\n        isik("beyaz")\n    else:\n        isik("kapali")', goal: { at: true, headlight: true }, has: [WHILE, IF] }
            ]
          }
        ],
        project: {
          id: 'rp3', title: 'Proje: Park sensörü', story: 'Arabalardaki park sensörü gibi: duvara yaklaştıkça ışık değişsin.',
          ex: [
            { t: 'robot', q: 'Duvara kadar ilerle. Her adımdan önce: <code>mesafe()</code> 2’den büyükse <b>yeşil</b>, değilse <b>sarı</b> yak. Duvarın önünde durunca <b>kırmızı</b> yak ve <b>la</b> çal.', worlds: [{ map: ['R......#'], dir: 'E' }, { map: ['R....#'], dir: 'E' }], starter: '', sol: 'while not engel_var():\n    if mesafe() > 2:\n        isik("yesil")\n    else:\n        isik("sari")\n    ileri()\nisik("kirmizi")\nses("la")', goal: { stopAtWall: true, lastLight: 'kirmizi', hasLights: ['yesil', 'sari'], notes: ['la'] }, has: [WHILE, IF] }
          ]
        }
      },
      /* ================= 4. ZOR: Değişkenler, fonksiyonlar ve LED ekran ================= */
      {
        id: 'r4', color: '#ff7a45', title: 'Değişken, fonksiyon, LED ekran', desc: 'Sayaç değişkeni, kendi komutunu yazmak ve 5×5 LED ekran',
        lessons: [
          {
            id: 'r4l1', title: 'Pil topla ve say', story: 'Yerde piller var. Quatro hem toplasın hem de kaç tane aldığını unutmasın.',
            ex: [
              { t: 'info', title: 'Sayaç değişkeni', body: '<b>Değişken</b> bir bilgiyi saklar. Quatro kaç pil topladığını bir değişkende sayabilir:<br><code>pil = 0</code> → başta sıfır, her pilde <code>pil = pil + 1</code>.<br><code>pil_var()</code> bulunduğun karede pil varsa True döndürür, <code>pil_al()</code> pili alır.' },
              { t: 'robot', q: 'Koridordaki <b>bütün pilleri</b> topla ve bayrağa var. Her karede pil var mı diye bak.', worlds: [{ map: ['R*.*.*G'], dir: 'E' }, { map: ['R.**..*G'], dir: 'E' }], starter: 'while not hedefte():\n    ileri()\n', sol: 'while not hedefte():\n    ileri()\n    if pil_var():\n        pil_al()', goal: { at: true, items: true }, has: [WHILE, IF] },
              { t: 'robot', q: 'Aynı görev, ama sonunda topladığın pil sayısını <code>print()</code> ile yazdır.', worlds: [{ map: ['R*.*.*G'], dir: 'E' }, { map: ['R.**..*.*G'], dir: 'E' }], starter: 'pil = 0\n', sol: 'pil = 0\nwhile not hedefte():\n    ileri()\n    if pil_var():\n        pil_al()\n        pil = pil + 1\nprint(pil)', goal: { at: true, items: true, out: 'items' }, has: [WHILE] },
              { t: 'mc', q: '<code>pil = pil + 1</code> ne yapar?', opts: ['pil değişkenini 1 artırır', 'Bir pil toplar', 'pil değişkenini 1 yapar', 'Hata verir'], a: 0, why: 'Sağ taraf önce hesaplanır (eski değer + 1), sonuç yine pil değişkenine yazılır.' },
              { t: 'robot', q: 'Bu kez sayıyı Quatro’nun <b>yüz ekranında</b> göster: <code>ekran(pil)</code>.', worlds: [{ map: ['R**..*G'], dir: 'E' }, { map: ['R.*.G'], dir: 'E' }], starter: 'pil = 0\n', sol: 'pil = 0\nwhile not hedefte():\n    ileri()\n    if pil_var():\n        pil_al()\n        pil = pil + 1\nekran(pil)', goal: { at: true, items: true, screen: 'items' }, has: [WHILE] }
            ]
          },
          {
            id: 'r4l2', title: 'Kendi komutunu yaz', story: 'Quatro yeni hareketler öğrenmek istiyor. Ona yeni komutlar tanımla.',
            ex: [
              { t: 'info', title: 'Fonksiyon: def', body: 'Sık kullandığın komut dizisine bir ad verip <b>yeni bir komut</b> yapabilirsin. Buna <b>fonksiyon</b> denir:<br><code>def geri_don():</code> satırının altına girintili komutları yaz. Sonra <code>geri_don()</code> yazman yeter.<br>Fonksiyon <b>parametre</b> de alabilir: <code>def kare(n):</code>', code: 'def geri_don():\n    saga_don()\n    saga_don()\n\nileri(3)\ngeri_don()\nileri(3)', world: { map: ['R..G'], dir: 'E' } },
              { t: 'robot', q: '<code>geri_don()</code> adında bir fonksiyon yaz (iki kez sağa dön). Bayrağa git, geri dön ve başladığın kareye gel.', world: { map: ['R...G'], dir: 'E' }, starter: 'def geri_don():\n    \n', sol: 'def geri_don():\n    saga_don()\n    saga_don()\n\nileri(4)\ngeri_don()\nileri(4)', goal: { home: true, visit: [[4, 0]] }, has: [USE('def\\s+geri_don\\s*\\(', 'geri_don adında bir fonksiyon tanımla.')] },
              { t: 'robot', q: '<code>kare(n)</code> fonksiyonu yaz: kenarı n kare olan bir kare çizsin. Önce <code>kare(2)</code>, sonra <code>kare(3)</code> çağır.', world: { map: ['....', '....', '....', '....'].map((r, i) => i === 0 ? 'R...' : r), dir: 'E' }, starter: 'def kare(n):\n    \n', sol: 'def kare(n):\n    for i in range(4):\n        ileri(n)\n        saga_don()\n\nkare(2)\nkare(3)', goal: { home: true, visit: [[2, 0], [2, 2], [0, 2], [3, 0], [3, 3], [0, 3]] }, has: [USE('def\\s+kare\\s*\\(\\s*\\w+\\s*\\)', 'kare adında, bir parametre alan fonksiyon tanımla.')] },
              { t: 'fill', q: 'Fonksiyon tanımlayan anahtar kelimeyi seç.', code: '___ zipla():\n    ileri(2)', opts: ['def', 'function', 'func', 'komut'], a: 0 },
              { t: 'mc', q: 'Fonksiyon kullanmanın en büyük faydası nedir?', opts: ['Aynı kodu tekrar tekrar yazmazsın', 'Robot daha hızlı gider', 'Sensörler daha iyi görür', 'Pil daha az harcanır'], a: 0, why: 'Bir kez yazıp istediğin kadar çağırırsın; kod kısalır ve hatayı tek yerde düzeltirsin.' }
            ]
          }
        ],
        project: {
          id: 'rp4', title: 'Proje: LED ekranda desen', story: 'Quatro’nun göğsündeki 5×5 LED ekran ile resim çiz.',
          ex: [
            { t: 'info', title: '5×5 LED ekran', body: 'Quatro’nun göğsünde 25 LED’lik bir ekran var. <code>led(x, y)</code>, x. sütundaki ve y. satırdaki LED’i yakar. Sayım 0’dan başlar: sol üst köşe <code>led(0, 0)</code>, sağ alt <code>led(4, 4)</code>. <code>led_temizle()</code> hepsini söndürür.', code: 'led(0, 0)\nled(4, 0)\nled(2, 2)', world: { map: ['R'], dir: 'S', matrix: true } },
            { t: 'robot', q: 'Ortadaki satırı (y = 2) baştan sona yak. Döngü kullan.', world: { map: ['R'], dir: 'S', matrix: true }, starter: '', sol: 'for x in range(5):\n    led(x, 2)', goal: { led: ['00000', '00000', '11111', '00000', '00000'] }, has: [FOR] },
            { t: 'robot', q: 'Çapraz çizgi çiz: sol üstten (0, 0) sağ alta (4, 4).', world: { map: ['R'], dir: 'S', matrix: true }, starter: '', sol: 'for i in range(5):\n    led(i, i)', goal: { led: ['10000', '01000', '00100', '00010', '00001'] }, has: [FOR] },
            { t: 'robot', q: 'Gülen yüz: gözler (1, 1) ve (3, 1); ağız (0, 3), (4, 3) ve alt satırda 1’den 3’e.', world: { map: ['R'], dir: 'S', matrix: true }, starter: 'led(1, 1)\nled(3, 1)\n', sol: 'led(1, 1)\nled(3, 1)\nled(0, 3)\nled(4, 3)\nfor x in range(1, 4):\n    led(x, 4)', goal: { led: ['00000', '01010', '00000', '10001', '01110'] } }
          ]
        }
      },
      /* ================= 5. UZMAN: Akıllı robotlar ================= */
      {
        id: 'r5', color: '#a179dc', title: 'Akıllı robotlar', desc: 'Labirent algoritması, güvenlik, yapay zekâ ve teslimat projesi',
        lessons: [
          {
            id: 'r5l1', title: 'Labirentten çık', story: 'Haritasını bilmediğin bir labirent. Ama bir sır var: sağ el kuralı.',
            ex: [
              { t: 'info', title: 'Sağ el kuralı', body: 'Sağ elini duvara koyup hiç kaldırmadan yürürsen çoğu labirentten çıkarsın. Kod olarak:<br>1) Önce sağa dön.<br>2) Önün kapalıysa açık yön bulana kadar sola dön.<br>3) Bir adım at. 4) Bayrağa kadar tekrarla.', code: 'while not hedefte():\n    saga_don()\n    while engel_var():\n        sola_don()\n    ileri()', world: { map: ['R.#..', '#.#.#', '#...G'], dir: 'E' } },
              { t: 'robot', q: 'Sağ el kuralıyla iki farklı labirentten de çık.', worlds: [{ map: ['R.#....', '#.#.##.', '#...#G.'], dir: 'E' }, { map: ['R...#.G', '###.#.#', '#...#.#', '#.###.#', '#.....#'], dir: 'E' }], starter: 'while not hedefte():\n    \n', sol: 'while not hedefte():\n    saga_don()\n    while engel_var():\n        sola_don()\n    ileri()', goal: { at: true }, has: [WHILE] },
              { t: 'mc', q: 'Sağ el kuralı hangi durumda işe yaramayabilir?', opts: ['Bayrak, dış duvarlara bağlı olmayan bir duvar adacığının yanındaysa', 'Labirent çok küçükse', 'Duvarlar sarıysa', 'Bayrak sağ taraftaysa'], a: 0, why: 'Robot hep aynı duvarı izler; bayrak o duvara hiç değmiyorsa robot sonsuza dek döner.' }
            ]
          },
          {
            id: 'r5l2', title: 'Güvenlik ve etik', story: 'Gerçek robotlar insanların yanında çalışır. Kodu yazan kişi kuralları da yazar.',
            ex: [
              { t: 'info', title: 'Robot güvenliği', body: 'İnsanlarla çalışan robotlarda: engel algılanınca <b>durma</b>, bir <b>acil durdurma</b> düğmesi ve hız sınırı bulunur. Bunların hepsi kodla yazılır. Güvenlik, robotun asıl işinden önce gelir.' },
              { t: 'mc', q: 'Fabrikadaki robot kolunun önüne bir çalışan girdi. Kod ne yapmalı?', opts: ['Hemen durmalı', 'Hızlanıp işini bitirmeli', 'Işığını yakıp devam etmeli', 'Hiçbir şey'], a: 0, why: 'İnsan güvenliği her zaman önce gelir: robot durur, tehlike geçince devam eder.' },
              { t: 'robot', q: 'Acil durdurma: Quatro bayrağa giderken önü kapanırsa <b>hemen dursun</b>, <b>kırmızı</b> yaksın ve <b>la</b> çalsın (<code>break</code> döngüden çıkar). Yol açıksa bayrağa varsın.', worlds: [{ map: ['R..#..G'], dir: 'E', goal: { stopAtWall: true, lights: ['kirmizi'], notes: ['la'] } }, { map: ['R.....G'], dir: 'E', goal: { at: true, lights: [], notes: [] } }], starter: 'while not hedefte():\n    if engel_var():\n        \n    ileri()', sol: 'while not hedefte():\n    if engel_var():\n        isik("kirmizi")\n        ses("la")\n        break\n    ileri()', goal: {}, has: [USE('\\bbreak\\b', 'Durmak için break kullan.')] },
              { t: 'info', title: 'Yapay zekâ ve robotlar', body: 'Bazı robotlar kameradan gelen görüntüyü <b>yapay zekâ</b> ile tanır: insan, kedi, trafik işareti… Yapay zekâ yanılabilir; bu yüzden kritik kararlarda sensör verisi ve güvenlik kuralları birlikte kullanılır.<br>Robotun kaydettiği görüntü ve ses <b>kişisel veridir</b>; izinsiz saklanmamalı ve paylaşılmamalıdır.' },
              { t: 'mc', q: 'Ev süpürgesi robotu kamerasıyla odanı görüntülüyor. Hangisi doğru?', opts: ['Görüntüler kişisel veridir; izin ve güvenli saklama gerekir', 'Robot olduğu için sorun değil', 'Görüntüler herkesle paylaşılabilir', 'Yalnızca gece önemlidir'], a: 0, why: 'Evin içi özel alandır. Veri yalnızca izinle toplanmalı ve korunmalıdır.' }
            ]
          }
        ],
        project: {
          id: 'rp5', title: 'Proje: Akıllı teslimat robotu', story: 'Depoda çizgiyi izleyen Quatro, yol üstündeki paketleri toplayıp sayacak.',
          ex: [
            { t: 'robot', q: 'Çizgiyi izle ve yol üstündeki <b>bütün paketleri (pilleri)</b> topla. Bayrağa varınca <b>yeşil</b> yak ve topladığın paket sayısını <code>print()</code> ile yazdır. İki depoda da çalışmalı.', worlds: [{ map: ['So-o..', '...-..', '...oo-', '.....F'], dir: 'E' }, { map: ['......', 'S-o...', '..o...', '..-o-F'], dir: 'E' }], starter: 'paket = 0\n', sol: 'paket = 0\nwhile not hedefte():\n    if pil_var():\n        pil_al()\n        paket = paket + 1\n    if cizgi("on"):\n        ileri()\n    elif cizgi("sag"):\n        saga_don()\n    elif cizgi("sol"):\n        sola_don()\nisik("yesil")\nprint(paket)', goal: { at: true, items: true, lastLight: 'yesil', out: 'items' }, has: [WHILE, IF] }
          ]
        }
      }
    ]
  };

  /* Ortamlar: haritanın içeriğine göre sahne seçilir (karanlık → maden, çizgi → fabrika, pil → bahçe, çok duvar → labirent bahçesi);
     kalanlar ünitenin ortamını alır: 1 şehir, 2 atölye, 3 fabrika, 4 bahçe, 5 Mars. */
  const UNIT_THEME = ['city', 'workshop', 'factory', 'garden', 'mars'];
  robotik.units.forEach((u, ui) => u.lessons.concat(u.project ? [u.project] : []).forEach(l => l.ex.forEach(e => [].concat(e.world || [], e.worlds || []).forEach(w => {
    if (w.matrix || w.theme || !w.map) return; const m = w.map.join(''), walls = (m.match(/#/g) || []).length;
    w.theme = /~/.test(m) ? 'mine' : /[-SFo]/.test(m) ? 'factory' : /\*/.test(m) ? 'garden' : walls > m.length * .3 ? 'garden' : UNIT_THEME[ui] || 'workshop';
  }))));

  CODE.TRACKS = CODE.TRACKS || {};
  CODE.TRACKS.robotik = robotik;
})(typeof window !== 'undefined' ? window : globalThis);
