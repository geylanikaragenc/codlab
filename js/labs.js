/* TryHackMe tarzı lablar. Her lab kendi sanal makinesinde (temiz HR veritabanı + ek tablolar) çalışır.
   Görev cevapları canlı veriden hesaplanır (ans: ilk hücresi cevap olan sorgu) ya da sabittir (answer). */
(function (G) {
  'use strict';
  const SQ = G.SQ = G.SQ || {};
  const q = (v) => v === null ? 'NULL' : (typeof v === 'number' ? v : "'" + String(v).replace(/'/g, "''") + "'");

  function payrollSQL() {
    const emps = SQ.buildEmployees(); const R = SQ.rng(4242);
    const rows = []; let id = 1;
    const months = ['2026-09', '2026-10', '2026-11'];
    const target = emps.find(e => e.job === 'IT_PROG' && e.id !== 103 && e.id > 130);
    emps.forEach(e => months.forEach(m => {
      let amt = Math.round(e.sal * (1 + (e.com || 0)));
      if (e === target && m !== '2026-09') amt += 18750;
      rows.push([id++, e.id, m, amt]);
    }));
    months.forEach(m => rows.push([id++, 999, m, 9400]));
    rows.sort(() => R() - 0.5).forEach((r, i) => { r[0] = 5000 + i; });
    return 'CREATE TABLE payroll (pay_id INTEGER PRIMARY KEY, employee_id INTEGER, pay_month TEXT, amount NUMERIC);\n' +
      rows.map(r => `INSERT INTO payroll VALUES (${r.map(q).join(',')});`).join('\n');
  }

  function accessSQL() {
    const emps = SQ.buildEmployees(); const R = SQ.rng(1337);
    const pick = (a) => a[Math.floor(R() * a.length)];
    const doors = ['MAIN_GATE', 'OFFICE_A', 'OFFICE_B', 'CAFETERIA', 'PARKING', 'ARCHIVE'];
    const rows = [];
    const insider = emps.filter(e => e.job === 'SH_CLERK')[7];
    const prober = emps.filter(e => e.job === 'CS_REP')[4];
    for (let i = 0; i < 900; i++) {
      const e = pick(emps); const day = 1 + Math.floor(R() * 28); const h = 8 + Math.floor(R() * 11);
      rows.push([e.id, R() < 0.06 ? 'SERVER_ROOM' : pick(doors), `2026-11-${String(day).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(Math.floor(R() * 60)).padStart(2, '0')}`, R() < 0.03 ? 'DENIED' : 'GRANTED', '10.0.' + (1 + Math.floor(R() * 4)) + '.' + (10 + Math.floor(R() * 200))]);
    }
    [['2026-11-13 02:13', 'GRANTED'], ['2026-11-13 02:41', 'GRANTED'], ['2026-11-20 03:07', 'GRANTED'], ['2026-11-20 03:55', 'GRANTED']].forEach(([t, r]) => rows.push([insider.id, 'SERVER_ROOM', t, r, '10.0.66.6']));
    for (let i = 0; i < 9; i++) rows.push([prober.id, i < 2 ? 'ARCHIVE' : 'SERVER_ROOM', `2026-11-0${1 + (i % 8)} 21:${String(10 + i * 5).padStart(2, '0')}`, 'DENIED', '10.0.2.' + (40 + i)]);
    rows.push([prober.id, 'ARCHIVE', '2026-11-01 20:58', 'DENIED', '10.0.2.39']);
    rows.sort((a, b) => a[2] < b[2] ? -1 : 1);
    return 'CREATE TABLE access_logs (log_id INTEGER PRIMARY KEY, employee_id INTEGER, door TEXT, access_time TEXT, result TEXT, ip_address TEXT);\n' +
      rows.map((r, i) => `INSERT INTO access_logs VALUES (${[i + 1].concat(r).map(q).join(',')});`).join('\n');
  }

  const SQLI_SQL = `
CREATE TABLE app_users (user_id INTEGER PRIMARY KEY, username TEXT, password TEXT, role TEXT);
INSERT INTO app_users VALUES (1,'admin','Xk9#vQ2!mZ7p','admin'),(2,'deniz','bahar2024','user'),(3,'kaan','kaan123','user'),(4,'selin','s3l1n!','user');
CREATE TABLE products (product_id INTEGER PRIMARY KEY, name TEXT, price NUMERIC);
INSERT INTO products VALUES (1,'Kablosuz Klavye',899),(2,'Oyuncu Faresi',649),(3,'USB Bellek 64GB',249),(4,'Webcam HD',1199),(5,'Kulaklik Pro',1799);
CREATE TABLE vault (id INTEGER PRIMARY KEY, secret TEXT);
INSERT INTO vault VALUES (1,'QSQL{un10n_s3l3ct_ac1ld1}');`;

  SQ.LABS = [
    {
      id: 'kesif', title: 'İlk Gün: Veritabanı Keşfi', level: 'Kolay', points: 50, icon: '🗺️', color: '#2ee59d',
      story: 'QuaTro Holding’de veri analisti olarak ilk günün. Yöneticin sana veritabanı erişimi verdi ve “önce etrafı tanı” dedi. Aşağıdaki terminalde istediğin sorguyu çalıştırabilirsin.',
      tasks: [
        { q: 'Veritabanında kaç tablo var? İpucu: Oracle’daki gibi <code>select * from user_tables</code>', ans: 'select count(*) from user_tables', hint: 'select count(*) from user_tables' },
        { q: 'Şirkette toplam kaç personel çalışıyor?', ans: 'select count(*) from employees', hint: 'count(*) satırları sayar.' },
        { q: 'Yöneticisi olmayan kişi (şirketin başkanı) kim? Soyadını yaz.', ans: 'select last_name from employees where manager_id is null', hint: 'where manager_id is null' },
        { q: 'Shipping departmanında kaç kişi çalışıyor?', ans: "select count(*) from employees e join departments d on e.department_id = d.department_id where d.department_name = 'Shipping'", hint: 'EMPLOYEES ile DEPARTMENTS tablosunu department_id üzerinden bağla.' },
        { q: 'Başkandan sonraki en yüksek maaş kaç dolar? Kaç kişi bu maaşı alıyor? Cevap olarak maaşı yaz.', ans: 'select max(salary) from employees where salary < (select max(salary) from employees)', hint: 'En yüksekten küçük olanların en yükseği: alt sorgu içinde max.' }
      ]
    },
    {
      id: 'kayip', title: 'Kayıp Departmanlar', level: 'Kolay', points: 60, icon: '🧭', color: '#4fc3f7',
      story: 'İK, organizasyon şemasında boşluklar olduğunu fark etti: bazı departmanların hiç çalışanı yok, bazı çalışanların ise departmanı yok. LEFT JOIN ile boşlukları bul.',
      tasks: [
        { q: 'Hiç çalışanı olmayan kaç departman var?', ans: 'select count(*) from departments d left join employees e on e.department_id = d.department_id where e.employee_id is null', hint: 'departments d LEFT JOIN employees e ... WHERE e.employee_id IS NULL' },
        { q: 'Departmanı olmayan çalışanlardan işe en son gireninin adı ne?', ans: 'select first_name from employees where department_id is null order by hire_date desc limit 1', hint: 'where department_id is null order by hire_date desc' },
        { q: 'En çok departmanın bulunduğu şehir hangisi?', ans: 'select l.city from departments d join locations l on d.location_id = l.location_id group by l.city order by count(*) desc limit 1', hint: 'GROUP BY l.city, ORDER BY count(*) DESC' },
        { q: 'Hiç ofisi (location) olmayan kaç ülke var?', ans: 'select count(*) from countries c left join locations l on l.country_id = c.country_id where l.location_id is null', hint: 'countries c LEFT JOIN locations l ON l.country_id = c.country_id' }
      ]
    },
    {
      id: 'adalet', title: 'Maaş Adaleti Raporu', level: 'Orta', points: 110, icon: 'scale', color: '#4fc3f7',
      story: 'Yönetim kurulu “maaşlarımız adil mi?” diye soruyor. İK direktörü senden GROUP BY, alt sorgu ve pencere fonksiyonlarıyla kısa bir rapor istiyor. Sadece EMPLOYEES, DEPARTMENTS ve JOBS tabloları yeterli.',
      tasks: [
        { q: 'Şirketin toplam aylık maaş gideri kaç dolar?', ans: 'select sum(salary) from employees', hint: 'select sum(salary) from employees' },
        { q: 'Executive hariç, ortalama maaşı en yüksek departman hangisi?', ans: "select d.department_name from employees e join departments d on e.department_id = d.department_id where d.department_name <> 'Executive' group by d.department_name order by avg(e.salary) desc limit 1", hint: "group by d.department_name order by avg(e.salary) desc, Executive'i WHERE ile çıkar" },
        { q: 'Kendi departmanının ortalamasının %20’den fazla altında (ortalamanın 0,8 katından az) maaş alan kaç kişi var?', ans: 'select count(*) from employees e where e.salary < 0.8 * (select avg(x.salary) from employees x where x.department_id = e.department_id)', hint: 'İlişkili alt sorgu: (select avg(x.salary) from employees x where x.department_id = e.department_id)' },
        { q: 'Shipping departmanında maaşı büyükten küçüğe 3. sıradaki maaş değeri kaç? (eşit maaşlar aynı sırayı alır)', ans: "select salary from (select e.salary, dense_rank() over (order by e.salary desc) r from employees e join departments d on e.department_id = d.department_id where d.department_name = 'Shipping') where r = 3 limit 1", hint: 'Pencere fonksiyonu: dense_rank() over (order by salary desc)' },
        { q: 'Komisyon dahil aylık geliri en yüksek satış çalışanının soyadı ne?', ans: "select last_name from employees where job_id like 'SA%' order by salary * (1 + nvl(commission_pct, 0)) desc limit 1", hint: 'salary * (1 + nvl(commission_pct, 0)) ile sırala' },
        { q: 'Maaşı, ünvanının maaş aralığının ortasından (min ile max ortalaması) yüksek olan en kalabalık ünvan hangisi?', ans: 'select j.job_title from employees e join jobs j on e.job_id = j.job_id where e.salary > (j.min_salary + j.max_salary) / 2 group by j.job_title order by count(*) desc limit 1', hint: 'where e.salary > (j.min_salary + j.max_salary) / 2 group by j.job_title' }
      ]
    },
    {
      id: 'bordro', title: 'Bordro Skandalı', level: 'Orta', points: 100, icon: '💸', color: '#ffd54f',
      extra: payrollSQL,
      story: 'Finans müdürü Nancy Greenberg alarmda: son üç ayın ödemeleri bütçeyi aşmış. Sana <b>PAYROLL</b> tablosu açıldı (pay_id, employee_id, pay_month, amount). Normalde herkes her ay maaşı (+ satışçılar komisyonu) kadar ödeme alır. Usulsüzlüğü bul.',
      tasks: [
        { q: 'PAYROLL tablosunda kaç ödeme kaydı var?', ans: 'select count(*) from payroll', hint: 'select count(*) from payroll' },
        { q: 'EMPLOYEES tablosunda olmayan, “hayalet” bir employee_id’ye ödeme yapılıyor. Bu id kaç?', ans: 'select distinct p.employee_id from payroll p left join employees e on p.employee_id = e.employee_id where e.employee_id is null', hint: 'payroll p LEFT JOIN employees e ... WHERE e.employee_id IS NULL' },
        { q: 'Hayalet hesaba toplam ne kadar ödendi?', ans: 'select sum(amount) from payroll where employee_id not in (select employee_id from employees)', hint: 'sum(amount) ... where employee_id not in (select employee_id from employees)' },
        { q: 'Bir çalışan bazı aylarda maaşından çok daha fazla almış. Soyadı ne?', ans: 'select e.last_name from payroll p join employees e on p.employee_id = e.employee_id where p.amount > e.salary * (1 + nvl(e.commission_pct,0)) + 1 group by e.last_name', hint: 'p.amount > e.salary * (1 + nvl(e.commission_pct, 0))' },
        { q: 'Bu kişinin yöneticisinin soyadı ne? (Belki o da işin içinde...)', ans: 'select m.last_name from payroll p join employees e on p.employee_id = e.employee_id join employees m on e.manager_id = m.employee_id where p.amount > e.salary * (1 + nvl(e.commission_pct,0)) + 1 group by m.last_name', hint: 'employees tablosunu yönetici için ikinci kez bağla: join employees m on e.manager_id = m.employee_id' },
        { q: 'Usulsüz fazla ödemenin (hayalet hariç) toplamı kaç dolar?', ans: 'select sum(p.amount - e.salary * (1 + nvl(e.commission_pct,0))) from payroll p join employees e on p.employee_id = e.employee_id where p.amount > e.salary * (1 + nvl(e.commission_pct,0)) + 1', hint: 'sum(p.amount - e.salary * (1 + nvl(e.commission_pct,0)))' }
      ]
    },
    {
      id: 'gece', title: 'Gece Yarısı Girişleri', level: 'Orta', points: 120, icon: '🚪', color: '#ba68c8',
      extra: accessSQL,
      story: 'Kasım ayında sunucu odasından veri sızdırıldığı düşünülüyor. Güvenlik ekibi kart okuyucu kayıtlarını <b>ACCESS_LOGS</b> tablosuna aktardı (employee_id, door, access_time, result, ip_address). Mesai 08:00–19:00. İçerideki kişiyi bul.',
      tasks: [
        { q: 'Kasımda toplam kaç kart okutma kaydı var?', ans: 'select count(*) from access_logs', hint: 'select count(*) from access_logs' },
        { q: 'Gece 00:00–05:59 arasında SERVER_ROOM kapısında kaç başarılı (GRANTED) giriş var? İpucu: <code>to_char(access_time,\'hh24\')</code>', ans: "select count(*) from access_logs where door = 'SERVER_ROOM' and result = 'GRANTED' and to_char(access_time,'hh24') between 0 and 5", hint: "door = 'SERVER_ROOM' and result = 'GRANTED' and to_char(access_time,'hh24') between 0 and 5" },
        { q: 'Gece girişlerini yapan kişinin soyadı ne?', ans: "select e.last_name from access_logs a join employees e on a.employee_id = e.employee_id where a.door = 'SERVER_ROOM' and to_char(a.access_time,'hh24') < 6 group by e.last_name", hint: 'access_logs ile employees tablosunu employee_id üzerinden bağla.' },
        { q: 'Bu kişinin ünvanı (job_title) ne? Sunucu odasına girmesi normal mi?', ans: "select j.job_title from access_logs a join employees e on a.employee_id = e.employee_id join jobs j on e.job_id = j.job_id where a.door = 'SERVER_ROOM' and to_char(a.access_time,'hh24') < 6 group by j.job_title", hint: 'Bir JOIN daha: jobs j on e.job_id = j.job_id' },
        { q: 'Gece girişlerinde kullanılan IP adresi ne?', ans: "select ip_address from access_logs where door = 'SERVER_ROOM' and to_char(access_time,'hh24') < 6 group by ip_address", hint: 'select ip_address ... group by ip_address' },
        { q: 'Başka biri de en çok reddedilen (DENIED) girişe sahip. Onun soyadı ne?', ans: "select e.last_name from access_logs a join employees e on a.employee_id = e.employee_id where a.result = 'DENIED' group by e.last_name order by count(*) desc limit 1", hint: "where result = 'DENIED' group by ... order by count(*) desc" },
        { q: 'Bu ikinci kişinin denediği İLK kapı hangisi?', ans: "select door from access_logs where employee_id = (select employee_id from access_logs where result = 'DENIED' group by employee_id order by count(*) desc limit 1) and result = 'DENIED' order by access_time limit 1", hint: 'O kişinin DENIED kayıtlarını access_time ile sırala, ilk satır.' }
      ]
    },
    {
      id: 'sqli', title: 'Giriş Kapısı: SQL Injection', level: 'Zor', points: 150, icon: '💉', color: '#f06292',
      extra: () => SQLI_SQL, webapp: true,
      story: 'QuaTro’nun eski personel portalı “QPortal” sızma testine açıldı (tamamen sanal, bu uygulamanın içinde). Geliştirici kullanıcı girdisini sorguya <b>doğrudan ekliyor</b>. Amacın: şifre bilmeden admin olarak girmek ve kasadaki (vault) gizli bayrağı okumak. Sonra açığın nasıl kapatılacağını öğren.',
      tasks: [
        { q: 'Portalda kullanıcı adı alanına ne yazarsan yaz, sorgu şöyle kuruluyor: <code>... WHERE username = \'GİRDİ\' AND password = \'...\'</code>. Admin olarak giriş yap; ekranda çıkan bayrağı yaz.', answer: 'QSQL{4dm1n_y3tk1s1_b3n1m}', hint: "Tırnağı kapat, kalan kısmı yorum satırı yap: admin' --", writeup: "Kullanıcı adı: admin' --  →  WHERE username = 'admin' --' AND password = '...'  (şifre kontrolü yorum oldu)" },
        { q: 'Ürün arama kutusu şu sorguyu kuruyor: <code>SELECT name, price FROM products WHERE name LIKE \'%GİRDİ%\'</code>. UNION ile VAULT tablosundaki secret değerini oku.', answer: 'QSQL{un10n_s3l3ct_ac1ld1}', hint: "İki sütun gerekir: x' UNION SELECT secret, 0 FROM vault --", writeup: "Arama: x' UNION SELECT secret, 0 FROM vault --" },
        { q: 'Bu açığı kalıcı olarak ne kapatır?', choices: ['Girdideki tırnakları silmek', 'Parametreli sorgu (prepared statement) kullanmak', 'Şifreyi uzatmak', 'Hata mesajlarını gizlemek'], answer: 'Parametreli sorgu (prepared statement) kullanmak', writeup: "db.prepare('SELECT * FROM app_users WHERE username = ? AND password = ?').bind([u, p])  — girdi asla sorgu metnine eklenmez." }
      ]
    }
  ];
  SQ.SQLI_ADMIN_FLAG = 'QSQL{4dm1n_y3tk1s1_b3n1m}';
})(typeof window !== 'undefined' ? window : globalThis);
