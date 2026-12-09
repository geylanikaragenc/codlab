/* Ek veritabanları ("dünyalar"): okul, hastane, banka, otel, emlak.
   Tablo/sütun adları İngilizce (SQL geleneği), veriler Türkiye'den. Mekâna göre gerçekçi kişi sayıları. */
(function (G) {
  'use strict';
  const SQ = G.SQ = G.SQ || {};
  const q = (v) => v === null || v === undefined ? 'NULL' : (typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
  const ins = (t, rows) => { let s = ''; for (let i = 0; i < rows.length; i += 400) s += `INSERT INTO ${t} VALUES ${rows.slice(i, i + 400).map(r => '(' + r.map(q).join(',') + ')').join(',')};\n`; return s; };
  const FM = ['Ahmet', 'Mehmet', 'Mustafa', 'Ali', 'Hüseyin', 'Hasan', 'İbrahim', 'Emre', 'Can', 'Cem', 'Burak', 'Murat', 'Kaan', 'Kerem', 'Mert', 'Oğuz', 'Serkan', 'Sinan', 'Tolga', 'Umut', 'Yusuf', 'Ömer', 'Eren', 'Berk', 'Arda', 'Emir', 'Efe', 'Barış', 'Onur', 'Volkan', 'Deniz', 'Selim', 'Baran', 'Furkan', 'Alper'];
  const FF = ['Ayşe', 'Fatma', 'Zeynep', 'Elif', 'Merve', 'Büşra', 'Esra', 'Selin', 'Defne', 'Ece', 'Eda', 'İrem', 'Aylin', 'Seda', 'Sevda', 'Nazlı', 'Derya', 'Gizem', 'Melis', 'Ceren', 'Buse', 'Damla', 'Pınar', 'Hande', 'Ebru', 'Ezgi', 'Nil', 'Yasemin', 'Gamze', 'Tuğba', 'Lale', 'Ada', 'Asya', 'Duru', 'Beren'];
  const LN = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Şimşek', 'Polat', 'Erdem', 'Tekin', 'Aksoy', 'Korkmaz', 'Bulut', 'Güneş', 'Acar', 'Uçar', 'Ateş', 'Bozkurt', 'Keskin', 'Aktaş', 'Turan', 'Sarı', 'Ergin', 'Kaplan', 'Ünal', 'Duman', 'Tunç'];
  const CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Konya', 'Adana', 'Gaziantep', 'Kayseri', 'Eskişehir', 'Trabzon', 'Samsun', 'Mersin', 'Diyarbakır', 'Denizli'];
  function mk(seed) {
    const R = SQ.rng(seed);
    const pick = (a) => a[Math.floor(R() * a.length)];
    const int = (a, b) => a + Math.floor(R() * (b - a + 1));
    const p2 = (n) => String(n).padStart(2, '0');
    const date = (y0, y1) => `${int(y0, y1)}-${p2(int(1, 12))}-${p2(int(1, 28))}`;
    const person = () => { const f = R() < 0.5; return { fn: pick(f ? FF : FM), ln: pick(LN), g: f ? 'K' : 'E' }; };
    const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
    return { R, pick, int, p2, date, person, addDays };
  }

  /* ---------- OKUL: Kordon Koleji (İzmir) – 480 öğrenci, 34 öğretmen ---------- */
  function school() {
    const { R, pick, int, date, person } = mk(1101);
    const subjects = [[1, 'Matematik', 6], [2, 'Türk Dili ve Edebiyatı', 5], [3, 'Fizik', 3], [4, 'Kimya', 3], [5, 'Biyoloji', 3], [6, 'Tarih', 2], [7, 'Coğrafya', 2], [8, 'İngilizce', 4], [9, 'Bilişim Teknolojileri', 2], [10, 'Beden Eğitimi', 2]];
    const teachers = []; let tid = 1;
    const perSub = [6, 5, 3, 3, 3, 3, 2, 5, 2, 2];
    subjects.forEach((s, i) => { for (let k = 0; k < perSub[i]; k++) { const p = person(); teachers.push([tid++, p.fn, p.ln, s[0], int(38, 72) * 1000, date(2004, 2024)]); } });
    const classes = []; let cid = 1;
    [9, 10, 11, 12].forEach(gr => ['A', 'B', 'C', 'D'].forEach(sec => { classes.push([cid, `${gr}-${sec}`, gr, (cid * 2) % teachers.length + 1, 'D' + (100 + cid)]); cid++; }));
    const students = [];
    for (let i = 1; i <= 480; i++) { const p = person(); const c = classes[(i - 1) % 16]; students.push([i, p.fn, p.ln, p.g, date(2008 - (c[2] - 9), 2009 - (c[2] - 9)), c[0], R() < 0.8 ? 'İzmir' : pick(CITIES), `${2025 - (c[2] - 9)}-09-1${int(0, 5)}`]); }
    const grades = []; let gid = 1;
    students.forEach(s => {
      const talent = 40 + R() * 45;
      [1, 2, 3, 6, 8, 9].forEach(sub => [1, 2].forEach(ex => { const sc = Math.max(0, Math.min(100, Math.round(talent + (R() - 0.5) * 34))); grades.push([gid++, s[0], sub, '2025-1', ex, sc]); }));
    });
    const clubs = [[1, 'Robotik', 31], [2, 'Satranç', 5], [3, 'Tiyatro', 10], [4, 'Basketbol', 33], [5, 'Siber Güvenlik', 32], [6, 'Müzik', 14], [7, 'Münazara', 8]];
    const cm = []; students.forEach(s => { if (R() < 0.45) cm.push([pick(clubs)[0], s[0], `2025-10-${String(int(1, 28)).padStart(2, '0')}`]); });
    const cmU = []; const seen = new Set(); cm.forEach(r => { const k = r[0] + '-' + r[1]; if (!seen.has(k)) { seen.add(k); cmU.push(r); } });
    const abs = students.map(s => [s[0], '2025-1', Math.max(0, Math.round((R() ** 3) * 18))]);
    return `
CREATE TABLE subjects (subject_id INTEGER PRIMARY KEY, name TEXT NOT NULL, weekly_hours INTEGER);
CREATE TABLE teachers (teacher_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, subject_id INTEGER REFERENCES subjects(subject_id), salary INTEGER, hire_date DATE);
CREATE TABLE classes (class_id INTEGER PRIMARY KEY, name TEXT, grade INTEGER, homeroom_teacher_id INTEGER REFERENCES teachers(teacher_id), room TEXT);
CREATE TABLE students (student_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, gender TEXT, birth_date DATE, class_id INTEGER REFERENCES classes(class_id), city TEXT, enrolled_on DATE);
CREATE TABLE grades (grade_id INTEGER PRIMARY KEY, student_id INTEGER REFERENCES students(student_id), subject_id INTEGER REFERENCES subjects(subject_id), term TEXT, exam_no INTEGER, score INTEGER);
CREATE TABLE clubs (club_id INTEGER PRIMARY KEY, name TEXT, advisor_teacher_id INTEGER REFERENCES teachers(teacher_id));
CREATE TABLE club_members (club_id INTEGER REFERENCES clubs(club_id), student_id INTEGER REFERENCES students(student_id), joined_on DATE, PRIMARY KEY (club_id, student_id));
CREATE TABLE absences (student_id INTEGER REFERENCES students(student_id), term TEXT, days INTEGER);
${ins('subjects', subjects)}${ins('teachers', teachers)}${ins('classes', classes)}${ins('students', students)}${ins('grades', grades)}${ins('clubs', clubs)}${ins('club_members', cmU)}${ins('absences', abs)}`;
  }
  function schoolLab() {
    const { R, int } = mk(1102);
    const rows = []; let id = 1;
    for (let i = 0; i < 140; i++) { const g = int(1, 5760); const o = int(30, 90); rows.push([id++, g, o, Math.min(100, o + int(-5, 10)), int(1, 34), `2026-01-${String(int(5, 20)).padStart(2, '0')} ${String(int(9, 17)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`]); }
    // Şüpheli: 21 numaralı öğretmen gece 23:40 civarı 11-C sınıfından 4 öğrencinin matematik notunu yükseltiyor
    [[3, 41, 88], [4, 37, 85], [6, 44, 90], [9, 39, 86]].forEach(([k, o, n], j) => {
      rows.push([id++, null, o, n, 21, `2026-01-18 23:${40 + j * 3}`]);
      rows[rows.length - 1].push(k);
    });
    return { rows };
  }

  /* ---------- HASTANE: QuaTro Hastanesi – 48 doktor, 110 hemşire, 700 hasta ---------- */
  function hospital() {
    const { R, pick, int, date, person, addDays } = mk(2201);
    const depts = [[1, 'Acil Servis', 0], [2, 'Kardiyoloji', 3], [3, 'Nöroloji', 4], [4, 'Ortopedi', 2], [5, 'Pediatri', 5], [6, 'Dahiliye', 3], [7, 'Göz Hastalıkları', 1], [8, 'Dermatoloji', 1], [9, 'Kadın Doğum', 5], [10, 'Genel Cerrahi', 2]];
    const titles = [['Uzm. Dr.', 0.6], ['Doç. Dr.', 0.25], ['Prof. Dr.', 0.15]];
    const doctors = []; for (let i = 1; i <= 48; i++) { const p = person(); const r = R(); const t = r < .6 ? titles[0] : r < .85 ? titles[1] : titles[2]; const base = t[0] === 'Uzm. Dr.' ? 95 : t[0] === 'Doç. Dr.' ? 130 : 160; doctors.push([i, p.fn, p.ln, ((i - 1) % 10) + 1, t[0], (base + int(0, 40)) * 1000, date(2005, 2025)]); }
    const nurses = []; for (let i = 1; i <= 110; i++) { const p = person(); nurses.push([i, p.fn, p.ln, ((i - 1) % 10) + 1, pick(['Gündüz', 'Gece', 'Nöbet']), int(42, 68) * 1000]); }
    const blood = ['A Rh+', 'A Rh-', 'B Rh+', 'B Rh-', 'AB Rh+', '0 Rh+', '0 Rh-'];
    const patients = []; for (let i = 1; i <= 700; i++) { const p = person(); patients.push([i, p.fn, p.ln, p.g, date(1940, 2023), R() < .7 ? 'İstanbul' : pick(CITIES), pick(blood)]); }
    const appts = []; for (let i = 1; i <= 2200; i++) { const st = R(); appts.push([i, int(1, 700), int(1, 48), `2026-${String(int(1, 11)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')} ${String(int(8, 16)).padStart(2, '0')}:${pick(['00', '20', '40'])}`, st < .82 ? 'completed' : st < .92 ? 'cancelled' : 'no_show', pick([0, 0, 150, 250, 400])]); }
    const adm = []; for (let i = 1; i <= 260; i++) { const d = `2026-${String(int(1, 10)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`; adm.push([i, int(1, 700), int(1, 10), 100 + int(1, 80), d, R() < .93 ? addDays(d, int(1, 14)) : null]); }
    const drugs = ['Parasetamol', 'İbuprofen', 'Amoksisilin', 'Metformin', 'Atorvastatin', 'Omeprazol', 'Levotiroksin', 'Salbutamol', 'Setirizin', 'Pantoprazol'];
    const rx = []; let rid = 1;
    appts.forEach(a => { if (a[4] === 'completed' && R() < .6) rx.push([rid++, a[0], pick(drugs), int(3, 30)]); });
    return { sql: `
CREATE TABLE departments (dept_id INTEGER PRIMARY KEY, name TEXT, floor INTEGER);
CREATE TABLE doctors (doctor_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, dept_id INTEGER REFERENCES departments(dept_id), title TEXT, salary INTEGER, hire_date DATE);
CREATE TABLE nurses (nurse_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, dept_id INTEGER REFERENCES departments(dept_id), shift TEXT, salary INTEGER);
CREATE TABLE patients (patient_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, gender TEXT, birth_date DATE, city TEXT, blood_type TEXT);
CREATE TABLE appointments (appt_id INTEGER PRIMARY KEY, patient_id INTEGER REFERENCES patients(patient_id), doctor_id INTEGER REFERENCES doctors(doctor_id), appt_time TEXT, status TEXT, fee INTEGER);
CREATE TABLE admissions (admission_id INTEGER PRIMARY KEY, patient_id INTEGER REFERENCES patients(patient_id), dept_id INTEGER REFERENCES departments(dept_id), room_no INTEGER, admit_date DATE, discharge_date DATE);
CREATE TABLE prescriptions (rx_id INTEGER PRIMARY KEY, appt_id INTEGER REFERENCES appointments(appt_id), drug_name TEXT, days INTEGER);
${ins('departments', depts)}${ins('doctors', doctors)}${ins('nurses', nurses)}${ins('patients', patients)}${ins('appointments', appts)}${ins('admissions', adm)}${ins('prescriptions', rx)}`, nextRx: rid, appts };
  }

  /* ---------- BANKA: QuaTro Bank – 7 şube, 98 çalışan, 900 müşteri ---------- */
  function bank() {
    const { R, pick, int, date, person } = mk(3301);
    const branches = [[1, 'Kadıköy', 'İstanbul', '2009-03-02'], [2, 'Levent', 'İstanbul', '2011-06-15'], [3, 'Kızılay', 'Ankara', '2012-01-10'], [4, 'Alsancak', 'İzmir', '2013-09-01'], [5, 'Nilüfer', 'Bursa', '2016-04-18'], [6, 'Lara', 'Antalya', '2018-05-07'], [7, 'Selçuklu', 'Konya', '2020-11-23']];
    const emps = []; let eid = 1;
    branches.forEach(b => { const roles = ['Şube Müdürü'].concat(Array(4).fill('Gişe Yetkilisi'), Array(4).fill('Portföy Yöneticisi'), Array(3).fill('Kredi Uzmanı'), Array(2).fill('Operasyon')); roles.forEach(r => { const p = person(); const base = r === 'Şube Müdürü' ? 120 : r === 'Portföy Yöneticisi' ? 75 : r === 'Kredi Uzmanı' ? 70 : 52; emps.push([eid++, p.fn, p.ln, b[0], r, (base + int(0, 25)) * 1000, date(2009, 2025)]); }); });
    const custs = []; for (let i = 1; i <= 900; i++) { const p = person(); const b = branches[int(0, 6)]; custs.push([i, p.fn, p.ln, date(1950, 2006), R() < .75 ? b[2] : pick(CITIES), R() < .78 ? 'Bireysel' : R() < .7 ? 'Premium' : 'KOBİ', date(2009, 2026)]); }
    const accts = []; let aid = 100001;
    custs.forEach(c => { const n = R() < .55 ? 1 : R() < .8 ? 2 : 3; for (let k = 0; k < n; k++) { const t = k === 0 ? 'Vadesiz' : R() < .6 ? 'Vadeli' : 'Döviz'; const cur = t === 'Döviz' ? pick(['USD', 'EUR']) : 'TRY'; accts.push([aid++, c[0], int(1, 7), t, cur, Math.round((R() ** 2) * (c[5] === 'Premium' ? 900000 : c[5] === 'KOBİ' ? 600000 : 120000) * 100) / 100, c[6]]); } });
    const types = [['Kart', -1], ['ATM', -1], ['EFT', -1], ['Havale', 1], ['Maaş', 1], ['Fatura', -1]];
    const tx = []; let tid = 1;
    for (let i = 0; i < 6500; i++) { const a = accts[int(0, accts.length - 1)]; const t = pick(types); const amt = t[0] === 'Maaş' ? int(17000, 60000) : t[0] === 'Kart' ? int(50, 4000) : t[0] === 'ATM' ? int(2, 50) * 100 : int(200, 30000); tx.push([tid++, a[0], `2026-${String(int(1, 11)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')} ${String(int(0, 23)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`, t[1] * amt, t[0], t[0] === 'Kart' ? pick(['POS', 'İnternet']) : t[0] === 'ATM' ? 'ATM' : pick(['Mobil', 'İnternet', 'Şube'])]); }
    // Şirinleme (structuring): 30 farklı hesaptan tek hesaba 50.000 TL altı yatırımlar
    const target = accts[612]; const sources = []; for (let k = 0; k < 30; k++) sources.push(accts[(k * 37 + 11) % accts.length]);
    sources.forEach((s, k) => { const amt = int(45200, 49900); const tm = `2026-10-${String(3 + Math.floor(k / 4)).padStart(2, '0')} ${String(int(9, 21)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`; tx.push([tid++, s[0], tm, -amt, 'Havale', 'Mobil']); tx.push([tid++, target[0], tm, amt, 'Havale', 'Mobil']); });
    const loans = []; for (let i = 1; i <= 240; i++) { const c = custs[int(0, 899)]; loans.push([i, c[0], int(2, 80) * 5000, Math.round((2.4 + R() * 2.2) * 100) / 100, pick([12, 24, 36, 48, 60]), R() < .82 ? 'Aktif' : R() < .7 ? 'Kapandı' : 'Gecikmede', date(2023, 2026)]); }
    return `
CREATE TABLE branches (branch_id INTEGER PRIMARY KEY, name TEXT, city TEXT, opened DATE);
CREATE TABLE employees (emp_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, branch_id INTEGER REFERENCES branches(branch_id), role TEXT, salary INTEGER, hire_date DATE);
CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, birth_date DATE, city TEXT, segment TEXT, joined DATE);
CREATE TABLE accounts (account_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(customer_id), branch_id INTEGER REFERENCES branches(branch_id), type TEXT, currency TEXT, balance NUMERIC, opened DATE);
CREATE TABLE transactions (tx_id INTEGER PRIMARY KEY, account_id INTEGER REFERENCES accounts(account_id), tx_time TEXT, amount NUMERIC, type TEXT, channel TEXT);
CREATE TABLE loans (loan_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(customer_id), amount INTEGER, monthly_rate NUMERIC, months INTEGER, status TEXT, start_date DATE);
${ins('branches', branches)}${ins('employees', emps)}${ins('customers', custs)}${ins('accounts', accts)}${ins('transactions', tx)}${ins('loans', loans)}`;
  }

  /* ---------- OTEL: QuaTro Otel (Antalya) – 120 oda, 64 personel, 850 misafir ---------- */
  function hotel() {
    const { R, pick, int, date, person, addDays } = mk(4401);
    const types = [[1, 'Standart', 2, 2400], [2, 'Deluxe', 2, 3600], [3, 'Aile', 4, 4800], [4, 'Suit', 3, 7500], [5, 'Kral Dairesi', 4, 15000]];
    const rooms = []; for (let f = 1; f <= 6; f++) for (let k = 1; k <= 20; k++) { const no = f * 100 + k; const t = f === 6 ? (k <= 2 ? 5 : 4) : k <= 9 ? 1 : k <= 15 ? 2 : 3; rooms.push([no, t, f, k % 2 ? 'Deniz' : f > 3 ? 'Şehir' : 'Bahçe']); }
    const depts = [['Resepsiyon', 12], ['Kat Hizmetleri', 20], ['Mutfak', 14], ['Güvenlik', 8], ['Spa', 6], ['Yönetim', 4]];
    const staff = []; let sid = 1; depts.forEach(([d, n]) => { for (let k = 0; k < n; k++) { const p = person(); staff.push([sid++, p.fn, p.ln, d, pick(['Sabah', 'Akşam', 'Gece']), (d === 'Yönetim' ? 90 : d === 'Mutfak' ? 48 : 40) * 1000 + int(0, 15) * 1000]); } });
    const countries = ['Türkiye', 'Türkiye', 'Türkiye', 'Almanya', 'Rusya', 'Birleşik Krallık', 'Hollanda', 'Polonya', 'İran', 'Ukrayna'];
    const guests = []; for (let i = 1; i <= 850; i++) { const p = person(); guests.push([i, p.fn, p.ln, pick(countries), date(1950, 2006), R() < .06 ? 1 : 0]); }
    const res = []; const book = {}; let rid = 1;
    for (let i = 0; i < 1300 && rid <= 1200; i++) {
      const r = rooms[int(0, 119)]; const ci = `2026-${String(int(4, 10)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`; const n = int(1, 9); const co = addDays(ci, n);
      const list = book[r[0]] = book[r[0]] || []; if (list.some(([a, b]) => ci < b && co > a)) continue; list.push([ci, co]);
      const tp = types[r[1] - 1]; res.push([rid++, int(1, 850), r[0], ci, co, int(1, tp[2]), Math.round(tp[3] * n * (0.85 + R() * 0.3)), R() < .9 ? 'Tamamlandı' : 'İptal', pick(['Web', 'Web', 'Acente', 'Telefon'])]);
    }
    // Overbooking: 412 nolu odada çakışan iki rezervasyon (ikincisi Acente)
    res.push([rid++, 77, 412, '2026-12-04', '2026-12-09', 2, 24000, 'Tamamlandı', 'Web']);
    res.push([rid++, 503, 412, '2026-12-06', '2026-12-11', 3, 23500, 'Tamamlandı', 'Acente']);
    const svc = [['Oda servisi', 250, 1200], ['Spa', 900, 3000], ['Minibar', 80, 600], ['Çamaşır', 150, 500], ['Transfer', 600, 1500]];
    const orders = []; let oid = 1; res.forEach(r => { if (r[7] !== 'Tamamlandı') return; const k = int(0, 3); for (let j = 0; j < k && oid <= 1600; j++) { const s = pick(svc); orders.push([oid++, r[0], s[0], int(s[1], s[2]), `${r[3]} ${String(int(10, 23)).padStart(2, '0')}:00`]); } });
    const reviews = []; let vid = 1; res.forEach(r => { if (r[7] === 'Tamamlandı' && R() < .38 && vid <= 450) reviews.push([vid++, r[0], Math.max(1, Math.min(5, Math.round(3.9 + (R() - .5) * 3))), null]); });
    return `
CREATE TABLE room_types (type_id INTEGER PRIMARY KEY, name TEXT, capacity INTEGER, nightly_rate INTEGER);
CREATE TABLE rooms (room_no INTEGER PRIMARY KEY, type_id INTEGER REFERENCES room_types(type_id), floor INTEGER, view TEXT);
CREATE TABLE staff (staff_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, department TEXT, shift TEXT, salary INTEGER);
CREATE TABLE guests (guest_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, country TEXT, birth_date DATE, vip INTEGER);
CREATE TABLE reservations (res_id INTEGER PRIMARY KEY, guest_id INTEGER REFERENCES guests(guest_id), room_no INTEGER REFERENCES rooms(room_no), check_in DATE, check_out DATE, guests_count INTEGER, total_price INTEGER, status TEXT, channel TEXT);
CREATE TABLE service_orders (order_id INTEGER PRIMARY KEY, res_id INTEGER REFERENCES reservations(res_id), service TEXT, amount INTEGER, ordered_at TEXT);
CREATE TABLE reviews (review_id INTEGER PRIMARY KEY, res_id INTEGER REFERENCES reservations(res_id), rating INTEGER, comment TEXT);
${ins('room_types', types)}${ins('rooms', rooms)}${ins('staff', staff)}${ins('guests', guests)}${ins('reservations', res)}${ins('service_orders', orders)}${ins('reviews', reviews)}`;
  }

  /* ---------- EMLAK: QuaTro Emlak (İstanbul) – 5 ofis, 26 danışman, 450 portföy ---------- */
  function realty() {
    const { R, pick, int, date, person } = mk(5501);
    const offices = [[1, 'Kadıköy Ofisi', 'Kadıköy'], [2, 'Beşiktaş Ofisi', 'Beşiktaş'], [3, 'Ataşehir Ofisi', 'Ataşehir'], [4, 'Bakırköy Ofisi', 'Bakırköy'], [5, 'Sarıyer Ofisi', 'Sarıyer']];
    const agents = []; for (let i = 1; i <= 26; i++) { const p = person(); agents.push([i, p.fn, p.ln, ((i - 1) % 5) + 1, pick([1.5, 2, 2, 2.5, 3]), date(2012, 2025)]); }
    agents[11][2] = 'Kaptan';
    const districts = [['Kadıköy', 95], ['Beşiktaş', 120], ['Ataşehir', 70], ['Bakırköy', 80], ['Sarıyer', 140], ['Üsküdar', 75], ['Maltepe', 55], ['Şişli', 90]];
    const props = []; for (let i = 1; i <= 450; i++) {
      const d = pick(districts); const tp = R() < .78 ? 'Daire' : R() < .5 ? 'Villa' : R() < .6 ? 'Dükkan' : 'Arsa'; const m2 = tp === 'Villa' ? int(180, 420) : tp === 'Arsa' ? int(250, 1500) : tp === 'Dükkan' ? int(40, 220) : int(55, 210);
      const rent = tp !== 'Arsa' && R() < .35; const ppm = d[1] * 1000 * (tp === 'Villa' ? 1.6 : tp === 'Arsa' ? .45 : 1) * (0.8 + R() * .4);
      const price = rent ? Math.round(m2 * ppm / 240 / 500) * 500 : Math.round(m2 * ppm / 10000) * 10000;
      props.push([i, d[0], tp, tp === 'Daire' ? pick(['1+1', '2+1', '2+1', '3+1', '3+1', '4+1']) : tp === 'Villa' ? pick(['4+1', '5+2', '6+2']) : null, m2, tp === 'Daire' ? int(0, 14) : null, int(1975, 2025), rent ? 'Kiralık' : 'Satılık', price, 'Aktif', int(1, 26), date(2025, 2026)]);
    }
    const clients = []; for (let i = 1; i <= 380; i++) { const p = person(); clients.push([i, p.fn, p.ln, R() < .7 ? 'Satılık' : 'Kiralık', int(2, 60) * 250000]); }
    clients[200][2] = 'Kaptan'; clients[200][1] = 'Oğuz';
    const views = []; for (let i = 1; i <= 1100; i++) { const pr = props[int(0, 449)]; views.push([i, pr[0], int(1, 380), pr[10], date(2025, 2026)]); }
    const deals = []; let did = 1; const used = new Set();
    for (let i = 0; i < 400 && did <= 165; i++) { const pr = props[int(0, 449)]; if (used.has(pr[0])) continue; used.add(pr[0]); pr[9] = pr[7] === 'Satılık' ? 'Satıldı' : 'Kiralandı'; deals.push([did++, pr[0], int(1, 380), pr[10], date(2025, 2026), Math.round(pr[8] * (0.9 + R() * 0.08) / 1000) * 1000]); }
    // Usulsüzlük: 12 numaralı danışman (Kaptan) 3 villayı akrabasına (müşteri 201, Kaptan) piyasanın çok altında satıyor
    let k = 0; for (const pr of props) { if (k >= 3) break; if (pr[2] === 'Villa' && pr[7] === 'Satılık' && !used.has(pr[0])) { used.add(pr[0]); pr[9] = 'Satıldı'; pr[10] = 12; deals.push([did++, pr[0], 201, 12, `2026-0${3 + k}-1${k}`, Math.round(pr[8] * 0.55 / 1000) * 1000]); k++; } }
    return `
CREATE TABLE offices (office_id INTEGER PRIMARY KEY, name TEXT, district TEXT);
CREATE TABLE agents (agent_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, office_id INTEGER REFERENCES offices(office_id), commission_pct NUMERIC, hire_date DATE);
CREATE TABLE properties (property_id INTEGER PRIMARY KEY, district TEXT, type TEXT, rooms TEXT, m2 INTEGER, floor INTEGER, build_year INTEGER, listing_type TEXT, price INTEGER, status TEXT, agent_id INTEGER REFERENCES agents(agent_id), listed_on DATE);
CREATE TABLE clients (client_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, looking_for TEXT, budget INTEGER);
CREATE TABLE viewings (viewing_id INTEGER PRIMARY KEY, property_id INTEGER REFERENCES properties(property_id), client_id INTEGER REFERENCES clients(client_id), agent_id INTEGER REFERENCES agents(agent_id), viewed_on DATE);
CREATE TABLE deals (deal_id INTEGER PRIMARY KEY, property_id INTEGER REFERENCES properties(property_id), client_id INTEGER REFERENCES clients(client_id), agent_id INTEGER REFERENCES agents(agent_id), deal_date DATE, final_price INTEGER);
${ins('offices', offices)}${ins('agents', agents)}${ins('properties', props)}${ins('clients', clients)}${ins('viewings', views)}${ins('deals', deals)}`;
  }

  // Okul labı için not değişiklik günlüğü (grade_id'ler gerçek tablodan bağlanır)
  function schoolAuditSQL() {
    const { rows } = schoolLab();
    const out = rows.map(r => {
      if (r.length === 7) return `INSERT INTO grade_audit VALUES (${r[0]}, (SELECT grade_id FROM grades WHERE student_id = (SELECT student_id FROM students WHERE class_id = 11 ORDER BY student_id LIMIT 1 OFFSET ${r[6]}) AND subject_id = 1 AND exam_no = 2), ${r[2]}, ${r[3]}, ${r[4]}, '${r[5]}');`;
      return `INSERT INTO grade_audit VALUES (${r.map(q).join(',')});`;
    }).join('\n');
    return `CREATE TABLE grade_audit (audit_id INTEGER PRIMARY KEY, grade_id INTEGER REFERENCES grades(grade_id), old_score INTEGER, new_score INTEGER, changed_by INTEGER REFERENCES teachers(teacher_id), changed_at TEXT);\n${out}`;
  }
  function hospitalLabSQL() {
    const h = hospital(); const { R, int } = mk(2202);
    // 31 numaralı doktor (Dermatoloji) "Morfin" yazıyor; bir kısmı hastanın gelmediği randevulara
    const mine = h.appts.filter(a => a[2] === 38);
    const lines = []; let id = 50000;
    mine.slice(0, 14).forEach((a, i) => lines.push(`INSERT INTO prescriptions VALUES (${id++}, ${a[0]}, 'Morfin', ${int(5, 20)});`));
    h.appts.filter(a => a[2] !== 38 && (a[2] % 10 === 1 || a[2] % 10 === 0) && a[4] === 'completed').slice(0, 9).forEach(a => lines.push(`INSERT INTO prescriptions VALUES (${id++}, ${a[0]}, 'Morfin', ${int(2, 5)});`));
    return lines.join('\n');
  }

  SQ.WORLDS = [
    { id: 'hr', title: { tr: 'QuaTro Holding (İK)', en: 'QuaTro Holding (HR)' }, place: { tr: 'Çok uluslu şirket', en: 'Multinational company' }, color: '#2ee59d', host: 'Quatro', people: { tr: '200 personel, 30 departman', en: '200 employees, 30 departments' }, tables: ['employees', 'departments', 'jobs', 'locations', 'countries', 'regions', 'job_history'], sample: 'select first_name, last_name, salary from employees order by salary desc' },
    { id: 'school', title: { tr: 'Kordon Koleji', en: 'Kordon College' }, place: { tr: 'Lise · İzmir', en: 'High school · İzmir' }, color: '#ffc940', host: { name: 'Selin Hoca', avatar: { v: 4, bg: 3, body: 'round', head: 'dome', face: 'smile', faceC: 1, ant: 'twin', arms: 'hand', move: 'legs', c1: 5, c2: 7, deco: 'heart', hat: 'grad', extra: 'none' } }, people: { tr: '480 öğrenci, 34 öğretmen, 16 sınıf', en: '480 students, 34 teachers, 16 classes' }, build: school, tables: ['students', 'teachers', 'classes', 'subjects', 'grades', 'clubs', 'club_members', 'absences'], sample: 'select c.name, round(avg(g.score),1) as ortalama\nfrom grades g\njoin students s on g.student_id = s.student_id\njoin classes c on s.class_id = c.class_id\ngroup by c.name\norder by ortalama desc' },
    { id: 'hospital', title: { tr: 'QuaTro Hastanesi', en: 'QuaTro Hospital' }, place: { tr: 'Hastane · İstanbul', en: 'Hospital · İstanbul' }, color: '#4fc3f7', host: { name: 'Dr. Deniz', avatar: { v: 4, bg: 1, body: 'capsule', head: 'screen', face: 'wink', faceC: 0, ant: 'bulb', arms: 'claw', move: 'hover', c1: 7, c2: 9, deco: 'none', hat: 'none', extra: 'headset' } }, people: { tr: '48 doktor, 110 hemşire, 700 hasta', en: '48 doctors, 110 nurses, 700 patients' }, build: () => hospital().sql, tables: ['departments', 'doctors', 'nurses', 'patients', 'appointments', 'admissions', 'prescriptions'], sample: "select d.name, count(*) as randevu\nfrom appointments a\njoin doctors dr on a.doctor_id = dr.doctor_id\njoin departments d on dr.dept_id = d.dept_id\nwhere a.status = 'completed'\ngroup by d.name\norder by randevu desc" },
    { id: 'bank', title: { tr: 'QuaTro Bank', en: 'QuaTro Bank' }, place: { tr: 'Banka · 7 şube', en: 'Bank · 7 branches' }, color: '#a78bfa', host: { name: 'Bora Bey', avatar: { v: 4, bg: 2, body: 'box', head: 'tv', face: 'cool', faceC: 2, ant: 'dish', arms: 'tool', move: 'treads', c1: 8, c2: 10, deco: 'none', hat: 'none', extra: 'bowtie' } }, people: { tr: '98 çalışan, 900 müşteri, 6.500 işlem', en: '98 staff, 900 customers, 6,500 transactions' }, build: bank, tables: ['branches', 'employees', 'customers', 'accounts', 'transactions', 'loans'], sample: "select b.city, count(*) as hesap, round(sum(a.balance)) as toplam\nfrom accounts a\njoin branches b on a.branch_id = b.branch_id\nwhere a.currency = 'TRY'\ngroup by b.city\norder by toplam desc" },
    { id: 'hotel', title: { tr: 'QuaTro Otel', en: 'QuaTro Hotel' }, place: { tr: 'Otel · Antalya', en: 'Hotel · Antalya' }, color: '#ff8a65', host: { name: 'Lale Hanım', avatar: { v: 4, bg: 4, body: 'slim', head: 'visor', face: 'grin', faceC: 3, ant: 'spring', arms: 'hand', move: 'wheels', c1: 2, c2: 3, deco: 'star', hat: 'none', extra: 'scarf' } }, people: { tr: '120 oda, 64 personel, 850 misafir', en: '120 rooms, 64 staff, 850 guests' }, build: hotel, tables: ['rooms', 'room_types', 'staff', 'guests', 'reservations', 'service_orders', 'reviews'], sample: "select g.country, count(*) as konaklama\nfrom reservations r\njoin guests g on r.guest_id = g.guest_id\ngroup by g.country\norder by konaklama desc" },
    { id: 'realty', title: { tr: 'QuaTro Emlak', en: 'QuaTro Realty' }, place: { tr: 'Emlak ofisi · İstanbul', en: 'Real estate agency · İstanbul' }, color: '#f472b6', host: { name: 'Kerem Bey', avatar: { v: 4, bg: 5, body: 'tank', head: 'cube', face: 'heart', faceC: 4, ant: 'horns', arms: 'claw', move: 'treads', c1: 6, c2: 4, deco: 'gear', hat: 'cap', extra: 'none' } }, people: { tr: '5 ofis, 26 danışman, 450 portföy', en: '5 offices, 26 agents, 450 listings' }, build: realty, tables: ['offices', 'agents', 'properties', 'clients', 'viewings', 'deals'], sample: "select district, count(*) as ilan, round(avg(price)) as ort_fiyat\nfrom properties\nwhere listing_type = 'Satılık' and type = 'Daire'\ngroup by district\norder by ort_fiyat desc" }
  ];
  SQ.worldById = (id) => SQ.WORLDS.find(w => w.id === id) || SQ.WORLDS[0];

  // Dünya labları (labs.js içindeki SQ.LABS listesine eklenir)
  SQ.WORLD_LABS = [
    {
      id: 'not', world: 'school', title: { tr: 'Gece Yarısı Not Değişikliği', en: 'Midnight Grade Change' }, level: 'Orta', points: 110, color: '#ffc940', extra: schoolAuditSQL,
      story: { tr: 'Kordon Koleji’nde dönem sonu yaklaşırken müdür yardımcısı, not sisteminde garip değişiklikler fark etti. Sana <b>GRADE_AUDIT</b> günlüğü açıldı (grade_id, old_score, new_score, changed_by, changed_at). Mesai 08:00–18:00. Kim, kimin notunu değiştirdi?', en: 'With the term ending at Kordon College, the vice principal noticed odd changes in the grading system. You now have the <b>GRADE_AUDIT</b> log (grade_id, old_score, new_score, changed_by, changed_at). Office hours are 08:00–18:00. Who changed whose grades?' },
      tasks: [
        { q: { tr: 'Günlükte kaç değişiklik kaydı var?', en: 'How many change records are in the log?' }, ans: 'select count(*) from grade_audit', hint: 'select count(*) from grade_audit' },
        { q: { tr: 'Mesai dışında (saat 18:00’den sonra) yapılan kaç değişiklik var?', en: 'How many changes were made after hours (after 18:00)?' }, ans: "select count(*) from grade_audit where to_char(changed_at,'hh24') >= 18", hint: "to_char(changed_at,'hh24') >= 18" },
        { q: { tr: 'Bu değişiklikleri yapan öğretmenin soyadı ne?', en: 'What is the surname of the teacher who made them?' }, ans: "select t.last_name from grade_audit a join teachers t on a.changed_by = t.teacher_id where to_char(a.changed_at,'hh24') >= 18 group by t.last_name", hint: 'grade_audit ile teachers tablosunu changed_by = teacher_id ile bağla.' },
        { q: { tr: 'Notu değiştirilen öğrenciler hangi sınıfta?', en: 'Which class are the affected students in?' }, ans: "select c.name from grade_audit a join grades g on a.grade_id = g.grade_id join students s on g.student_id = s.student_id join classes c on s.class_id = c.class_id where to_char(a.changed_at,'hh24') >= 18 group by c.name", hint: 'grade_audit → grades → students → classes zinciri' },
        { q: { tr: 'Gece değişikliklerinde notlar ortalama kaç puan yükseltilmiş?', en: 'On average, by how many points were grades raised in the night changes?' }, ans: "select round(avg(new_score - old_score)) from grade_audit where to_char(changed_at,'hh24') >= 18", hint: 'avg(new_score - old_score)' }
      ]
    },
    {
      id: 'morfin', world: 'hospital', title: { tr: 'Kayıp Morfinler', en: 'The Missing Morphine' }, level: 'Orta', points: 120, color: '#4fc3f7', extra: hospitalLabSQL,
      story: { tr: 'QuaTro Hastanesi eczanesinde morfin stoku hızla azalıyor. Başhekim, reçete kayıtlarını incelemeni istedi. Morfin normalde acil servis ve cerrahide yazılır.', en: 'Morphine stock at QuaTro Hospital’s pharmacy is dropping fast. The chief physician asked you to review prescription records. Morphine is normally prescribed in the emergency department and surgery.' },
      tasks: [
        { q: { tr: 'Toplam kaç morfin reçetesi var?', en: 'How many morphine prescriptions are there in total?' }, ans: "select count(*) from prescriptions where drug_name = 'Morfin'", hint: "where drug_name = 'Morfin'" },
        { q: { tr: 'En çok morfin yazan doktorun soyadı ne?', en: 'What is the surname of the doctor who prescribed the most morphine?' }, ans: "select d.last_name from prescriptions p join appointments a on p.appt_id = a.appt_id join doctors d on a.doctor_id = d.doctor_id where p.drug_name = 'Morfin' group by d.doctor_id, d.last_name order by count(*) desc limit 1", hint: 'prescriptions → appointments → doctors; group by doktor, order by count(*) desc' },
        { q: { tr: 'Bu doktor hangi bölümde çalışıyor?', en: 'Which department does this doctor work in?' }, ans: "select dp.name from doctors d join departments dp on d.dept_id = dp.dept_id where d.doctor_id = (select a.doctor_id from prescriptions p join appointments a on p.appt_id = a.appt_id where p.drug_name = 'Morfin' group by a.doctor_id order by count(*) desc limit 1)", hint: 'doctors ile departments tablosunu dept_id ile bağla.' },
        { q: { tr: 'Bu doktorun morfin yazdığı randevulardan kaçında hasta hiç gelmemiş (no_show) ya da randevu iptal edilmiş?', en: 'In how many of this doctor’s morphine appointments did the patient not show up (no_show) or was the appointment cancelled?' }, ans: "select count(*) from prescriptions p join appointments a on p.appt_id = a.appt_id where p.drug_name = 'Morfin' and a.status <> 'completed' and a.doctor_id = (select a2.doctor_id from prescriptions p2 join appointments a2 on p2.appt_id = a2.appt_id where p2.drug_name = 'Morfin' group by a2.doctor_id order by count(*) desc limit 1)", hint: "a.status <> 'completed'" }
      ]
    },
    {
      id: 'sirinleme', world: 'bank', title: { tr: 'Şirinleme Operasyonu', en: 'Operation Smurfing' }, level: 'Zor', points: 140, color: '#a78bfa',
      story: { tr: 'MASAK bildirimi: 50.000 TL üzerindeki işlemler otomatik raporlanıyor. Biri bunu atlatmak için parayı küçük parçalara bölüyor olabilir (şirinleme). <b>TRANSACTIONS</b> tablosunda Ekim ayına bak.', en: 'Compliance alert: transfers above 50,000 TRY are reported automatically. Someone may be splitting money into smaller chunks to avoid it (“smurfing”). Look at October in the <b>TRANSACTIONS</b> table.' },
      tasks: [
        { q: { tr: 'Ekim 2026’da tutarı 45.000 ile 49.999 TL arasında olan kaç gelen havale (amount > 0) var?', en: 'How many incoming transfers (amount > 0) in October 2026 are between 45,000 and 49,999 TRY?' }, ans: "select count(*) from transactions where type = 'Havale' and amount between 45000 and 49999 and tx_time like '2026-10%'", hint: "type = 'Havale' and amount between 45000 and 49999 and tx_time like '2026-10%'" },
        { q: { tr: 'Bu havalelerin toplandığı hesap numarası ne?', en: 'Which account number collects these transfers?' }, ans: "select account_id from transactions where type = 'Havale' and amount between 45000 and 49999 and tx_time like '2026-10%' group by account_id order by count(*) desc limit 1", hint: 'group by account_id order by count(*) desc' },
        { q: { tr: 'Hesap sahibinin soyadı ne?', en: 'What is the account holder’s surname?' }, ans: "select c.last_name from accounts a join customers c on a.customer_id = c.customer_id where a.account_id = (select account_id from transactions where type = 'Havale' and amount between 45000 and 49999 and tx_time like '2026-10%' group by account_id order by count(*) desc limit 1)", hint: 'accounts ile customers tablosunu bağla.' },
        { q: { tr: 'Bu hesaba bu yolla toplam kaç TL geldi?', en: 'How much TRY in total came into this account this way?' }, ans: "select sum(amount) from transactions where type = 'Havale' and amount between 45000 and 49999 and tx_time like '2026-10%' and account_id = (select account_id from transactions where type = 'Havale' and amount between 45000 and 49999 and tx_time like '2026-10%' group by account_id order by count(*) desc limit 1)", hint: 'sum(amount) ... and account_id = (...)' },
        { q: { tr: 'Para kaç farklı hesaptan gönderildi?', en: 'From how many different accounts was the money sent?' }, ans: "select count(distinct account_id) from transactions where type = 'Havale' and amount between -49999 and -45000 and tx_time like '2026-10%'", hint: 'Giden tarafta tutarlar eksi: amount between -49999 and -45000, count(distinct account_id)' }
      ]
    },
    {
      id: 'overbook', world: 'hotel', title: { tr: 'Aynı Odada İki Aile', en: 'Two Families, One Room' }, level: 'Orta', points: 110, color: '#ff8a65',
      story: { tr: 'Aralık başında resepsiyonda kriz çıktı: iki aile aynı odanın anahtarını istedi. Sistemde aynı odaya tarihleri çakışan iki rezervasyon olmalı. Bir tabloyu kendisiyle birleştirerek (self join) bul.', en: 'In early December a crisis broke out at reception: two families asked for the same room key. There must be two overlapping reservations for the same room. Find them by joining the table to itself (self join).' },
      tasks: [
        { q: { tr: 'Toplam kaç rezervasyon var?', en: 'How many reservations are there in total?' }, ans: 'select count(*) from reservations', hint: 'select count(*) from reservations' },
        { q: { tr: 'Tarihleri çakışan rezervasyonların oda numarası ne?', en: 'What is the room number of the overlapping reservations?' }, ans: "select a.room_no from reservations a join reservations b on a.room_no = b.room_no and a.res_id < b.res_id where a.check_in < b.check_out and b.check_in < a.check_out and a.status <> 'İptal' and b.status <> 'İptal' limit 1", hint: 'reservations a join reservations b on a.room_no = b.room_no and a.res_id < b.res_id where a.check_in < b.check_out and b.check_in < a.check_out' },
        { q: { tr: 'Çakışan ikinci rezervasyon hangi kanaldan yapılmış?', en: 'Through which channel was the second overlapping booking made?' }, ans: "select b.channel from reservations a join reservations b on a.room_no = b.room_no and a.res_id < b.res_id where a.check_in < b.check_out and b.check_in < a.check_out and a.status <> 'İptal' and b.status <> 'İptal' limit 1", hint: 'Aynı self join, b.channel' },
        { q: { tr: 'Otelin toplam minibar geliri kaç TL?', en: 'What is the hotel’s total minibar revenue in TRY?' }, ans: "select sum(amount) from service_orders where service = 'Minibar'", hint: "where service = 'Minibar'" },
        { q: { tr: 'Ortalama puanı en yüksek oda tipi hangisi? (yorumlar → rezervasyon → oda → tip)', en: 'Which room type has the highest average rating? (reviews → reservation → room → type)' }, ans: 'select t.name from reviews v join reservations r on v.res_id = r.res_id join rooms o on r.room_no = o.room_no join room_types t on o.type_id = t.type_id group by t.name order by avg(v.rating) desc limit 1', hint: 'Dört tablo zinciri ve group by t.name order by avg(v.rating) desc' }
      ]
    },
    {
      id: 'villa', world: 'realty', title: { tr: 'Ucuza Giden Villalar', en: 'Villas Sold Cheap' }, level: 'Orta', points: 110, color: '#f472b6',
      story: { tr: 'QuaTro Emlak’ın sahibi bazı satışların piyasanın çok altında kapandığını düşünüyor. <b>DEALS</b> (final_price) ile <b>PROPERTIES</b> (price) tablolarını karşılaştır.', en: 'The owner of QuaTro Realty suspects some sales closed far below market value. Compare <b>DEALS</b> (final_price) with <b>PROPERTIES</b> (price).' },
      tasks: [
        { q: { tr: 'Liste fiyatının %70’inden düşüğe kapanan kaç satış var?', en: 'How many deals closed below 70% of the list price?' }, ans: 'select count(*) from deals d join properties p on d.property_id = p.property_id where d.final_price < 0.7 * p.price', hint: 'd.final_price < 0.7 * p.price' },
        { q: { tr: 'Bu satışları yapan danışmanın soyadı ne?', en: 'What is the surname of the agent who made these deals?' }, ans: 'select a.last_name from deals d join properties p on d.property_id = p.property_id join agents a on d.agent_id = a.agent_id where d.final_price < 0.7 * p.price group by a.last_name', hint: 'agents tablosunu ekle.' },
        { q: { tr: 'Alıcı müşterinin adı ve soyadı ne? Danışmanla bir bağı olabilir mi?', en: 'What is the buyer’s full name? Could they be related to the agent?' }, ans: "select c.first_name || ' ' || c.last_name from deals d join properties p on d.property_id = p.property_id join clients c on d.client_id = c.client_id where d.final_price < 0.7 * p.price group by c.client_id", hint: "c.first_name || ' ' || c.last_name" },
        { q: { tr: 'Şirketin bu satışlardaki toplam kaybı (liste fiyatı − satış fiyatı) kaç TL?', en: 'What is the company’s total loss on these deals (list price − sale price) in TRY?' }, ans: 'select sum(p.price - d.final_price) from deals d join properties p on d.property_id = p.property_id where d.final_price < 0.7 * p.price', hint: 'sum(p.price - d.final_price)' }
      ]
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
