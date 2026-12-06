/* SQL Lab – 200 kişilik sanal HR veritabanı (Oracle HR şemasına benzer).
   Rastgelelik tohumlu: her cihazda aynı veri üretilir. */
(function (G) {
  'use strict';
  const SQ = G.SQ = G.SQ || {};

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  SQ.rng = rng;
  const q = (v) => v === null || v === undefined ? 'NULL' : (typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
  const ins = (t, rows) => rows.map(r => `INSERT INTO ${t} VALUES (${r.map(q).join(',')});`).join('\n');

  const REGIONS = [[1, 'Europe'], [2, 'Americas'], [3, 'Asia'], [4, 'Middle East and Africa']];
  const COUNTRIES = [
    ['AR', 'Argentina', 2], ['AU', 'Australia', 3], ['BE', 'Belgium', 1], ['BR', 'Brazil', 2],
    ['CA', 'Canada', 2], ['CH', 'Switzerland', 1], ['CN', 'China', 3], ['DE', 'Germany', 1],
    ['DK', 'Denmark', 1], ['EG', 'Egypt', 4], ['FR', 'France', 1], ['IL', 'Israel', 4],
    ['IN', 'India', 3], ['IT', 'Italy', 1], ['JP', 'Japan', 3], ['KW', 'Kuwait', 4],
    ['MX', 'Mexico', 2], ['NG', 'Nigeria', 4], ['NL', 'Netherlands', 1], ['SG', 'Singapore', 3],
    ['TR', 'Turkey', 1], ['UK', 'United Kingdom', 1], ['US', 'United States of America', 2],
    ['ZM', 'Zambia', 4], ['ZW', 'Zimbabwe', 4]
  ];
  const LOCATIONS = [
    [1000, '1297 Via Cola di Rie', '00989', 'Roma', null, 'IT'],
    [1100, '93091 Calle della Testa', '10934', 'Venice', null, 'IT'],
    [1200, '2017 Shinjuku-ku', '1689', 'Tokyo', 'Tokyo Prefecture', 'JP'],
    [1400, '2014 Jabberwocky Rd', '26192', 'Southlake', 'Texas', 'US'],
    [1500, '2011 Interiors Blvd', '99236', 'South San Francisco', 'California', 'US'],
    [1600, '2007 Zagora St', '50090', 'South Brunswick', 'New Jersey', 'US'],
    [1700, '2004 Charade Rd', '98199', 'Seattle', 'Washington', 'US'],
    [1800, '147 Spadina Ave', 'M5V 2L7', 'Toronto', 'Ontario', 'CA'],
    [2000, '40-5-12 Laogianggen', '190518', 'Beijing', null, 'CN'],
    [2100, '1298 Vileparle (E)', '490231', 'Bombay', 'Maharashtra', 'IN'],
    [2200, '12-98 Victoria Street', '2901', 'Sydney', 'New South Wales', 'AU'],
    [2300, '198 Clementi North', '540198', 'Singapore', null, 'SG'],
    [2400, '8204 Arthur St', null, 'London', null, 'UK'],
    [2500, 'Magdalen Centre, The Oxford Science Park', 'OX9 9ZB', 'Oxford', 'Oxford', 'UK'],
    [2700, 'Schwanthalerstr. 7031', '80925', 'Munich', 'Bavaria', 'DE'],
    [2800, 'Rua Frei Caneca 1360', '01307-002', 'Sao Paulo', 'Sao Paulo', 'BR'],
    [2900, '20 Rue des Corps-Saints', '1730', 'Geneva', 'Geneve', 'CH'],
    [3000, 'Murtenstrasse 921', '3095', 'Bern', 'BE', 'CH'],
    [3100, 'Pieter Breughelstraat 837', '3029SK', 'Utrecht', 'Utrecht', 'NL'],
    [3200, 'Mariano Escobedo 9991', '11932', 'Mexico City', 'Distrito Federal', 'MX'],
    [3300, 'Buyukdere Cad. 185', '34394', 'Istanbul', 'Istanbul', 'TR'],
    [3400, 'Ataturk Blv. 199', '06680', 'Ankara', 'Ankara', 'TR'],
    [3500, 'Kordonboyu 1453', '35220', 'Izmir', 'Izmir', 'TR']
  ];
  const JOBS = [
    ['AD_PRES', 'President', 20080, 40000], ['AD_VP', 'Administration Vice President', 15000, 30000],
    ['AD_ASST', 'Administration Assistant', 3000, 6000], ['FI_MGR', 'Finance Manager', 8200, 16000],
    ['FI_ACCOUNT', 'Accountant', 4200, 9000], ['AC_MGR', 'Accounting Manager', 8200, 16000],
    ['AC_ACCOUNT', 'Public Accountant', 4200, 9000], ['SA_MAN', 'Sales Manager', 10000, 20080],
    ['SA_REP', 'Sales Representative', 6000, 12008], ['PU_MAN', 'Purchasing Manager', 8000, 15000],
    ['PU_CLERK', 'Purchasing Clerk', 2500, 5500], ['ST_MAN', 'Stock Manager', 5500, 8500],
    ['ST_CLERK', 'Stock Clerk', 2008, 5000], ['SH_CLERK', 'Shipping Clerk', 2500, 5500],
    ['IT_PROG', 'Programmer', 4000, 10000], ['MK_MAN', 'Marketing Manager', 9000, 15000],
    ['MK_REP', 'Marketing Representative', 4000, 9000], ['HR_REP', 'Human Resources Representative', 4000, 9000],
    ['PR_REP', 'Public Relations Representative', 4500, 10500],
    ['SEC_MAN', 'Security Manager', 9000, 18000], ['IT_SEC', 'Security Analyst', 5000, 12000],
    ['CS_MAN', 'Support Manager', 7000, 12000], ['CS_REP', 'Customer Support Representative', 2500, 6000],
    ['DA_MAN', 'Analytics Manager', 9000, 17000], ['DA_ANL', 'Data Analyst', 5000, 11000],
    ['DB_ADMIN', 'Database Administrator', 6000, 13000]
  ];
  // id, ad, yönetici(çalışan), konum
  const DEPTS = [
    [10, 'Administration', 200, 1700], [20, 'Marketing', 201, 1800], [30, 'Purchasing', 114, 1700],
    [40, 'Human Resources', 203, 2400], [50, 'Shipping', 121, 1500], [60, 'IT', 103, 1400],
    [70, 'Public Relations', 204, 2700], [80, 'Sales', 145, 2500], [90, 'Executive', 100, 1700],
    [100, 'Finance', 108, 1700], [110, 'Accounting', 205, 1700], [120, 'Treasury', null, 1700],
    [130, 'Corporate Tax', null, 1700], [140, 'Control And Credit', null, 1700],
    [150, 'Shareholder Services', null, 1700], [160, 'Benefits', null, 1700],
    [170, 'Manufacturing', null, 1700], [180, 'Construction', null, 1700],
    [190, 'Contracting', null, 1700], [200, 'Operations', null, 1700],
    [210, 'IT Support', null, 1700], [220, 'NOC', null, 1700], [230, 'IT Helpdesk', null, 1700],
    [240, 'Government Sales', null, 1700], [250, 'Retail Sales', null, 1700],
    [260, 'Recruiting', null, 1700], [270, 'Payroll', null, 1700],
    [280, 'Cyber Security', 150, 3300], [290, 'Customer Support', 160, 3400], [300, 'Data Analytics', 170, 3500]
  ];
  // Sabit, tanıdık kişiler: id, ad, soyad, işe giriş, iş, maaş, komisyon, yönetici, departman
  const FIXED = [
    [100, 'Steven', 'King', '2003-06-17', 'AD_PRES', 24000, null, null, 90],
    [101, 'Neena', 'Kochhar', '2005-09-21', 'AD_VP', 17000, null, 100, 90],
    [102, 'Lex', 'De Haan', '2001-01-13', 'AD_VP', 17000, null, 100, 90],
    [103, 'Alexander', 'Hunold', '2006-01-03', 'IT_PROG', 9000, null, 102, 60],
    [108, 'Nancy', 'Greenberg', '2002-08-17', 'FI_MGR', 12008, null, 101, 100],
    [114, 'Den', 'Raphaely', '2002-12-07', 'PU_MAN', 11000, null, 100, 30],
    [121, 'Adam', 'Fripp', '2005-04-10', 'ST_MAN', 8200, null, 100, 50],
    [145, 'John', 'Russell', '2004-10-01', 'SA_MAN', 14000, 0.4, 100, 80],
    [150, 'Zeynep', 'Aksoy', '2012-03-19', 'SEC_MAN', 15500, null, 102, 280],
    [160, 'Murat', 'Yilmaz', '2014-09-08', 'CS_MAN', 10500, null, 101, 290],
    [170, 'Elif', 'Demir', '2016-05-23', 'DA_MAN', 14200, null, 101, 300],
    [200, 'Jennifer', 'Whalen', '2003-09-17', 'AD_ASST', 4400, null, 101, 10],
    [201, 'Michael', 'Hartstein', '2004-02-17', 'MK_MAN', 13000, null, 100, 20],
    [203, 'Susan', 'Mavris', '2002-06-07', 'HR_REP', 6500, null, 101, 40],
    [204, 'Hermann', 'Baer', '2002-06-07', 'PR_REP', 10000, null, 101, 70],
    [205, 'Shelley', 'Higgins', '2002-06-07', 'AC_MGR', 12008, null, 101, 110]
  ];
  // Kalan kadro planı: departman -> [[iş, adet], ...] (yöneticiler dahil değil)
  const PLAN = {
    10: [['AD_ASST', 1]], 20: [['MK_REP', 7]], 30: [['PU_CLERK', 10]], 40: [['HR_REP', 4]],
    50: [['ST_MAN', 4], ['ST_CLERK', 22], ['SH_CLERK', 23]],
    60: [['IT_PROG', 16], ['DB_ADMIN', 3]], 70: [['PR_REP', 2]],
    80: [['SA_MAN', 3], ['SA_REP', 40]], 100: [['FI_ACCOUNT', 7]], 110: [['AC_ACCOUNT', 3]],
    280: [['IT_SEC', 11]], 290: [['CS_REP', 13]], 300: [['DA_ANL', 12], ['DB_ADMIN', 1]]
  };
  const EN_F = ['James', 'John', 'Robert', 'Michael', 'David', 'William', 'Richard', 'Joseph', 'Thomas', 'Daniel',
    'Steven', 'Susan', 'Sarah', 'Sophia', 'Samuel', 'Sandra', 'Emma', 'Olivia', 'Lisa', 'Laura', 'Karen',
    'Nancy', 'Peter', 'Kevin', 'Alice', 'Adam', 'Diana', 'Julia', 'Mark', 'Paul', 'Linda', 'Nora', 'Oliver',
    'Ethan', 'Grace', 'Henry', 'Ivy', 'Jack', 'Kate', 'Leo', 'Mia', 'Noah', 'Ruby', 'Tom', 'Victor', 'Wendy',
    'Zoe', 'Edda', 'Ada', 'Simon', 'Stella', 'Sean'];
  const TR_F = ['Ahmet', 'Mehmet', 'Ayse', 'Fatma', 'Emre', 'Elif', 'Zeynep', 'Can', 'Cem', 'Deniz', 'Selin',
    'Serkan', 'Sinan', 'Seda', 'Burak', 'Murat', 'Kaan', 'Defne', 'Ece', 'Eda', 'Edip', 'Adem', 'Oguz',
    'Hakan', 'Merve', 'Irem', 'Kerem', 'Yusuf', 'Aylin', 'Mert', 'Selim', 'Sevda', 'Tolga', 'Umut', 'Nazli'];
  const EN_L = ['Smith', 'Johnson', 'Brown', 'Taylor', 'Wilson', 'Davies', 'Evans', 'Clark', 'Walker', 'Hall',
    'Allen', 'Young', 'Wright', 'Scott', 'Green', 'Baker', 'Adams', 'Nelson', 'Hill', 'Campbell', 'Mitchell',
    'Roberts', 'Carter', 'Phillips', 'Turner', 'Parker', 'Collins', 'Stewart', 'Morris', 'Rogers', 'Reed',
    'Cook', 'Bell', 'Murphy', 'Bailey', 'Cooper', 'Howard', 'Ward', 'Cox', 'Fisher'];
  const TR_L = ['Yilmaz', 'Kaya', 'Demir', 'Sahin', 'Celik', 'Yildiz', 'Aydin', 'Ozturk', 'Arslan', 'Dogan',
    'Kilic', 'Aslan', 'Cetin', 'Kara', 'Koc', 'Kurt', 'Ozdemir', 'Polat', 'Erdem', 'Tekin', 'Aksoy',
    'Korkmaz', 'Sen', 'Bulut'];
  const TR_DEPTS = { 280: 1, 290: 1, 300: 1 };

  function buildEmployees() {
    const R = rng(20261204);
    const pick = (a) => a[Math.floor(R() * a.length)];
    const jobMap = {}; JOBS.forEach(j => { jobMap[j[0]] = j; });
    const used = new Set(FIXED.map(f => f[0]));
    let nextId = 104;
    const nid = () => { while (used.has(nextId)) nextId++; used.add(nextId); return nextId; };
    const emps = FIXED.map(f => ({ id: f[0], fn: f[1], ln: f[2], hd: f[3], job: f[4], sal: f[5], com: f[6], mgr: f[7], dep: f[8] }));
    const names = new Set(emps.map(e => e.fn + ' ' + e.ln));
    const deptMgr = {}; DEPTS.forEach(d => { deptMgr[d[0]] = d[2]; });
    const date = (y0, y1) => {
      const y = y0 + Math.floor(R() * (y1 - y0 + 1));
      const m = 1 + Math.floor(R() * 12), d = 1 + Math.floor(R() * 28);
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    };
    Object.keys(PLAN).forEach(depStr => {
      const dep = +depStr;
      const subMgrs = [];
      PLAN[dep].forEach(([job, n]) => {
        const j = jobMap[job];
        for (let i = 0; i < n; i++) {
          const tr = TR_DEPTS[dep] ? R() < 0.85 : R() < 0.25;
          let fn, ln, guard = 0;
          do { fn = pick(tr ? TR_F : EN_F); ln = pick(tr ? TR_L : EN_L); } while (names.has(fn + ' ' + ln) && ++guard < 50);
          names.add(fn + ' ' + ln);
          const isMgr = /_MAN$/.test(job);
          let sal = j[2] + (j[3] - j[2]) * (0.15 + R() * 0.7);
          sal = Math.round(sal / 100) * 100;
          const com = /^SA_/.test(job) ? Math.round((0.1 + R() * 0.25) * 20) / 20 : null;
          const mgr = isMgr ? deptMgr[dep] : (subMgrs.length && R() < 0.75 ? pick(subMgrs) : deptMgr[dep]);
          const e = { id: nid(), fn, ln, hd: date(dep >= 280 ? 2010 : 2000, 2025), job, sal, com, mgr, dep };
          emps.push(e);
          if (isMgr) subMgrs.push(e.id);
        }
      });
    });
    // Departmanı olmayan iki kişi (LEFT JOIN dersleri için)
    emps.push({ id: nid(), fn: 'Kimberely', ln: 'Grant', hd: '2007-05-24', job: 'SA_REP', sal: 7000, com: 0.15, mgr: 145, dep: null });
    emps.push({ id: nid(), fn: 'Deniz', ln: 'Gezgin', hd: '2024-02-12', job: 'DA_ANL', sal: 6400, com: null, mgr: 170, dep: null });
    emps.sort((a, b) => a.id - b.id);
    return emps;
  }

  SQ.buildEmployees = buildEmployees;

  SQ.hrSQL = function () {
    const emps = buildEmployees();
    const email = (e) => (e.fn[0] + e.ln.replace(/\s/g, '')).toUpperCase();
    const R = rng(77);
    const phone = () => '515.' + (100 + Math.floor(R() * 900)) + '.' + (1000 + Math.floor(R() * 9000));
    const hist = [
      [102, '1995-01-13', '2000-07-24', 'IT_PROG', 60], [101, '1997-09-21', '2001-10-27', 'AC_ACCOUNT', 110],
      [101, '2001-10-28', '2005-03-15', 'AC_MGR', 110], [201, '2001-02-17', '2003-12-19', 'MK_REP', 20],
      [114, '1998-03-24', '2002-12-31', 'ST_CLERK', 50], [200, '1995-09-17', '2001-06-17', 'AD_ASST', 90],
      [176, '2006-03-24', '2006-12-31', 'SA_REP', 80], [150, '2008-04-01', '2012-03-18', 'IT_SEC', 280],
      [160, '2011-02-01', '2014-09-07', 'CS_REP', 290], [170, '2012-06-01', '2016-05-22', 'DA_ANL', 300]
    ];
    return `
CREATE TABLE regions (region_id INTEGER PRIMARY KEY, region_name TEXT);
CREATE TABLE countries (country_id TEXT PRIMARY KEY, country_name TEXT, region_id INTEGER REFERENCES regions(region_id));
CREATE TABLE locations (location_id INTEGER PRIMARY KEY, street_address TEXT, postal_code TEXT, city TEXT NOT NULL, state_province TEXT, country_id TEXT REFERENCES countries(country_id));
CREATE TABLE jobs (job_id TEXT PRIMARY KEY, job_title TEXT NOT NULL, min_salary INTEGER, max_salary INTEGER);
CREATE TABLE departments (department_id INTEGER PRIMARY KEY, department_name TEXT NOT NULL, manager_id INTEGER, location_id INTEGER REFERENCES locations(location_id));
CREATE TABLE employees (employee_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT NOT NULL, email TEXT NOT NULL, phone_number TEXT, hire_date DATE NOT NULL, job_id TEXT NOT NULL REFERENCES jobs(job_id), salary NUMERIC, commission_pct NUMERIC, manager_id INTEGER REFERENCES employees(employee_id), department_id INTEGER REFERENCES departments(department_id));
CREATE TABLE job_history (employee_id INTEGER NOT NULL REFERENCES employees(employee_id), start_date DATE NOT NULL, end_date DATE NOT NULL, job_id TEXT NOT NULL, department_id INTEGER, PRIMARY KEY (employee_id, start_date));
CREATE TABLE dual (dummy TEXT);
INSERT INTO dual VALUES ('X');
${ins('regions', REGIONS)}
${ins('countries', COUNTRIES)}
${ins('locations', LOCATIONS)}
${ins('jobs', JOBS)}
${ins('departments', DEPTS)}
${ins('employees', emps.map(e => [e.id, e.fn, e.ln, email(e) + (e.id % 7 === 0 ? e.id : ''), phone(), e.hd, e.job, e.sal, e.com, e.mgr, e.dep]))}
${ins('job_history', hist)}
CREATE VIEW user_tables AS SELECT upper(name) AS table_name FROM sqlite_master WHERE type = 'table' AND name <> 'dual';
CREATE VIEW emp_details_view AS SELECT e.employee_id, e.first_name, e.last_name, e.salary, j.job_title, d.department_name, l.city, c.country_name, r.region_name
  FROM employees e LEFT JOIN jobs j ON e.job_id = j.job_id LEFT JOIN departments d ON e.department_id = d.department_id
  LEFT JOIN locations l ON d.location_id = l.location_id LEFT JOIN countries c ON l.country_id = c.country_id
  LEFT JOIN regions r ON c.region_id = r.region_id;
`;
  };

  SQ.SCHEMA_INFO = {
    REGIONS: 'Bölgeler (Europe, Asia...)',
    COUNTRIES: 'Ülkeler → region_id ile REGIONS',
    LOCATIONS: 'Şehir/adres → country_id ile COUNTRIES',
    DEPARTMENTS: 'Departmanlar → location_id ile LOCATIONS, manager_id ile EMPLOYEES',
    JOBS: 'Ünvanlar ve maaş aralıkları',
    EMPLOYEES: '200 personel → job_id, department_id, manager_id',
    JOB_HISTORY: 'Eski görevler'
  };
})(typeof window !== 'undefined' ? window : globalThis);
