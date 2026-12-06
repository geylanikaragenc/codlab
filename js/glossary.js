/* Sözlük: her dil yolu için temel terimler (tr / en / de). Terim adları koddaki gibi kalır. */
(function (G) {
  'use strict';
  const t = (term, tr, en, de) => ({ term, tr, en, de });
  G.GLOSSARY = {
    sql: [
      t('SELECT', 'Tablodan hangi sütunların getirileceğini seçer.', 'Chooses which columns to return from a table.', 'Wählt aus, welche Spalten einer Tabelle zurückgegeben werden.'),
      t('FROM', 'Verinin hangi tablodan okunacağını söyler.', 'Names the table the data is read from.', 'Gibt die Tabelle an, aus der gelesen wird.'),
      t('WHERE', 'Satırları bir koşula göre süzer; koşulu sağlamayanlar gelmez.', 'Filters rows by a condition; rows that fail it are left out.', 'Filtert Zeilen nach einer Bedingung; andere fallen weg.'),
      t('ORDER BY', 'Sonucu bir ya da daha çok sütuna göre sıralar (ASC artan, DESC azalan).', 'Sorts the result by one or more columns (ASC up, DESC down).', 'Sortiert das Ergebnis nach Spalten (ASC auf-, DESC absteigend).'),
      t('GROUP BY', 'Aynı değere sahip satırları gruplar; COUNT, SUM gibi işlevler her grup için hesaplanır.', 'Groups rows with the same value so COUNT, SUM and others run per group.', 'Gruppiert gleiche Werte, damit COUNT, SUM usw. je Gruppe rechnen.'),
      t('HAVING', 'GROUP BY’dan sonra grupları süzer; WHERE’in gruplar için olanıdır.', 'Filters groups after GROUP BY; WHERE for groups.', 'Filtert Gruppen nach GROUP BY; das WHERE für Gruppen.'),
      t('JOIN', 'İki tabloyu ortak bir sütun üzerinden birleştirir.', 'Combines two tables through a shared column.', 'Verbindet zwei Tabellen über eine gemeinsame Spalte.'),
      t('LEFT JOIN', 'Soldaki tablonun bütün satırlarını getirir; eşi yoksa sağ taraf NULL olur.', 'Keeps every row of the left table; missing matches become NULL.', 'Behält alle Zeilen der linken Tabelle; fehlende Treffer werden NULL.'),
      t('NULL', 'Değerin bilinmediğini ya da olmadığını gösterir; = ile değil IS NULL ile aranır.', 'Means a value is unknown or missing; test it with IS NULL, not =.', 'Bedeutet unbekannt oder leer; mit IS NULL prüfen, nicht mit =.'),
      t('PRIMARY KEY', 'Her satırı benzersiz biçimde tanımlayan sütun.', 'The column that uniquely identifies each row.', 'Die Spalte, die jede Zeile eindeutig kennzeichnet.'),
      t('FOREIGN KEY', 'Başka bir tablonun birincil anahtarını gösteren sütun; tabloları ilişkilendirir.', 'A column pointing to another table’s primary key; links tables.', 'Spalte, die auf den Primärschlüssel einer anderen Tabelle zeigt.'),
      t('Alt sorgu', 'Başka bir sorgunun içinde çalışan SELECT.', 'A SELECT running inside another query (subquery).', 'Ein SELECT innerhalb einer anderen Abfrage (Unterabfrage).')
    ],
    html: [
      t('Etiket (tag)', '<p> gibi açılı ayraçlarla yazılan, içeriğin ne olduğunu söyleyen işaret.', 'A marker in angle brackets, like <p>, that says what content is.', 'Eine Markierung in spitzen Klammern wie <p>, die Inhalt beschreibt.'),
      t('Öğe (element)', 'Açılış etiketi, içerik ve kapanış etiketinden oluşan bütün.', 'Opening tag, content and closing tag together.', 'Start-Tag, Inhalt und End-Tag zusammen.'),
      t('Nitelik (attribute)', 'Etikete ek bilgi verir: href, src, alt, class gibi.', 'Extra information on a tag: href, src, alt, class and so on.', 'Zusatzinfo an einem Tag: href, src, alt, class usw.'),
      t('<a>', 'Bağlantı; href niteliğindeki adrese götürür.', 'A link; goes to the address in href.', 'Ein Link; führt zur Adresse in href.'),
      t('<img>', 'Resim gösterir; alt metni görme engelliler için şarttır.', 'Shows an image; alt text is needed for screen readers.', 'Zeigt ein Bild; der alt-Text ist für Screenreader nötig.'),
      t('<ul> / <ol>', 'Madde imli ve numaralı liste; her madde <li> ile yazılır.', 'Bulleted and numbered lists; each item is an <li>.', 'Aufzählung und nummerierte Liste; jeder Punkt ist ein <li>.'),
      t('<form>', 'Kullanıcıdan veri alan alanları (input, button) bir arada tutar.', 'Groups fields that collect user input (input, button).', 'Fasst Eingabefelder (input, button) zusammen.'),
      t('<label>', 'Bir giriş alanının adını yazar; for niteliği alanın id’sine bağlanır.', 'Names an input; its for attribute points to the input’s id.', 'Beschriftet ein Feld; for zeigt auf die id des Feldes.'),
      t('Semantik HTML', 'header, nav, main, footer gibi anlamlı etiketler kullanmak.', 'Using meaningful tags such as header, nav, main and footer.', 'Bedeutungsvolle Tags wie header, nav, main und footer nutzen.'),
      t('id / class', 'id sayfada tektir; class birçok öğeye verilebilir.', 'An id is unique on the page; a class can be shared.', 'Eine id ist einmalig; eine class kann mehrfach vorkommen.')
    ],
    css: [
      t('Seçici (selector)', 'Kuralın hangi öğelere uygulanacağını seçer: p, .kart, #baslik.', 'Picks the elements a rule applies to: p, .card, #title.', 'Wählt die Elemente einer Regel: p, .karte, #titel.'),
      t('Özellik: değer', 'color: red; gibi bir biçim ayarı.', 'A style setting such as color: red;.', 'Eine Stileinstellung wie color: red;.'),
      t('Kutu modeli', 'Her öğe içerik, padding, border ve margin katmanlarından oluşur.', 'Every element has content, padding, border and margin.', 'Jedes Element hat Inhalt, padding, border und margin.'),
      t('padding / margin', 'padding kenarlığın içindeki, margin dışındaki boşluktur.', 'padding is space inside the border, margin outside it.', 'padding ist Abstand innen, margin außen am Rahmen.'),
      t('display: flex', 'Çocukları bir satır ya da sütunda dizer; hizalamayı kolaylaştırır.', 'Lays children out in a row or column and eases alignment.', 'Ordnet Kinder in Zeile oder Spalte und erleichtert Ausrichtung.'),
      t('justify-content', 'Flex öğelerini ana eksende hizalar.', 'Aligns flex items along the main axis.', 'Richtet Flex-Elemente auf der Hauptachse aus.'),
      t('align-items', 'Flex öğelerini çapraz eksende hizalar.', 'Aligns flex items along the cross axis.', 'Richtet Flex-Elemente auf der Querachse aus.'),
      t('display: grid', 'Satır ve sütunlardan oluşan bir ızgara kurar.', 'Builds a layout of rows and columns.', 'Baut ein Raster aus Zeilen und Spalten.'),
      t('Özgüllük (specificity)', 'Çakışan kurallarda hangisinin kazanacağını belirler: id > class > etiket.', 'Decides which conflicting rule wins: id > class > tag.', 'Entscheidet, welche Regel gewinnt: id > class > Tag.'),
      t('@media', 'Ekran genişliği gibi koşullara göre farklı kurallar uygular.', 'Applies rules depending on conditions such as screen width.', 'Wendet Regeln je nach Bedingung, etwa Bildschirmbreite, an.')
    ],
    javascript: [
      t('let / const', 'Değişken tanımlar; const yeniden atanamaz.', 'Declares a variable; const cannot be reassigned.', 'Deklariert eine Variable; const kann nicht neu zugewiesen werden.'),
      t('Fonksiyon', 'Bir işi yapan, adıyla çağrılabilen kod bloğu.', 'A named block of code you can call to do a job.', 'Ein benannter Codeblock, den man aufrufen kann.'),
      t('Ok fonksiyonu', '(a, b) => a + b gibi kısa fonksiyon yazımı.', 'A short function form like (a, b) => a + b.', 'Kurze Funktionsschreibweise wie (a, b) => a + b.'),
      t('Dizi (array)', 'Sıralı değer listesi: [1, 2, 3]. İlk öğenin sırası 0’dır.', 'An ordered list of values: [1, 2, 3]. The first index is 0.', 'Geordnete Werteliste: [1, 2, 3]. Der erste Index ist 0.'),
      t('Nesne (object)', 'Anahtar–değer çiftleri: { ad: "Ada", yas: 12 }.', 'Key–value pairs: { name: "Ada", age: 12 }.', 'Schlüssel-Wert-Paare: { name: "Ada", alter: 12 }.'),
      t('if / else', 'Koşul doğruysa bir bloğu, değilse diğerini çalıştırır.', 'Runs one block if a condition is true, another if not.', 'Führt je nach Bedingung den einen oder anderen Block aus.'),
      t('for / while', 'Bir bloğu tekrar tekrar çalıştıran döngüler.', 'Loops that run a block again and again.', 'Schleifen, die einen Block wiederholen.'),
      t('===', 'Hem değeri hem türü karşılaştırır; == türü dönüştürür.', 'Compares value and type; == converts types first.', 'Vergleicht Wert und Typ; == wandelt Typen um.'),
      t('map / filter', 'map her öğeyi dönüştürür, filter koşulu sağlayanları bırakır.', 'map transforms each item, filter keeps those that pass a test.', 'map wandelt jedes Element um, filter behält passende.'),
      t('console.log', 'Konsola değer yazdırır; hata ayıklamanın ilk aracı.', 'Prints a value to the console; the first debugging tool.', 'Gibt einen Wert in der Konsole aus; erstes Debug-Werkzeug.'),
      t('DOM', 'Sayfanın JavaScript’ten erişilen ağaç yapısı.', 'The page’s tree structure that JavaScript can reach.', 'Die Baumstruktur der Seite, die JavaScript bearbeitet.')
    ],
    python: [
      t('print()', 'Ekrana değer yazdırır.', 'Prints a value.', 'Gibt einen Wert aus.'),
      t('input()', 'Kullanıcıdan metin okur; sayı için int() ile çevrilir.', 'Reads text from the user; wrap with int() for numbers.', 'Liest Text ein; für Zahlen mit int() umwandeln.'),
      t('Değişken', 'Bir değere verilen ad: yas = 12.', 'A name for a value: age = 12.', 'Ein Name für einen Wert: alter = 12.'),
      t('Girinti', 'Python’da bloklar girintiyle belirlenir; aynı bloktaki satırlar aynı hizada olmalı.', 'Blocks are defined by indentation; lines in one block line up.', 'Blöcke entstehen durch Einrückung; Zeilen eines Blocks stehen bündig.'),
      t('if / elif / else', 'Koşullara göre farklı kodları çalıştırır.', 'Runs different code depending on conditions.', 'Führt je nach Bedingung anderen Code aus.'),
      t('for … in range()', 'Belirli sayıda ya da bir listenin her öğesi için tekrar eder.', 'Repeats a set number of times or for each list item.', 'Wiederholt n-mal oder für jedes Listenelement.'),
      t('Liste', 'Sıralı ve değiştirilebilir değerler: [3, 5, 8].', 'Ordered, changeable values: [3, 5, 8].', 'Geordnete, änderbare Werte: [3, 5, 8].'),
      t('Sözlük (dict)', 'Anahtar–değer çiftleri: {"ad": "Ada"}.', 'Key–value pairs: {"name": "Ada"}.', 'Schlüssel-Wert-Paare: {"name": "Ada"}.'),
      t('def', 'Fonksiyon tanımlar; return ile sonuç döndürür.', 'Defines a function; return sends back a result.', 'Definiert eine Funktion; return gibt ein Ergebnis zurück.'),
      t('f-string', 'f"Merhaba {ad}" gibi değerleri metne yerleştirir.', 'Puts values into text, like f"Hello {name}".', 'Setzt Werte in Text ein, etwa f"Hallo {name}".')
    ],
    csharp: [
      t('Console.WriteLine', 'Konsola bir satır yazar.', 'Writes a line to the console.', 'Schreibt eine Zeile in die Konsole.'),
      t('Console.ReadLine', 'Kullanıcıdan bir satır metin okur.', 'Reads a line of text from the user.', 'Liest eine Textzeile vom Benutzer.'),
      t('int / string / bool', 'Tam sayı, metin ve doğru/yanlış türleri.', 'Whole number, text and true/false types.', 'Ganzzahl-, Text- und Wahr/Falsch-Typen.'),
      t('var', 'Türü sağdaki değerden çıkarılan değişken.', 'A variable whose type is inferred from its value.', 'Variable, deren Typ aus dem Wert abgeleitet wird.'),
      t('Metot (method)', 'Bir sınıfın içindeki, çağrılabilen kod bloğu.', 'A callable block of code inside a class.', 'Aufrufbarer Codeblock in einer Klasse.'),
      t('Sınıf (class)', 'Veri ve davranışı bir arada tutan şablon.', 'A blueprint that bundles data and behaviour.', 'Bauplan, der Daten und Verhalten bündelt.'),
      t('Nesne (new)', 'new ile bir sınıftan oluşturulan örnek.', 'An instance created from a class with new.', 'Mit new aus einer Klasse erzeugte Instanz.'),
      t('List<T>', 'Büyüyüp küçülebilen, belirli türde öğeler listesi.', 'A resizable list of items of one type.', 'Größenveränderliche Liste eines Typs.'),
      t('foreach', 'Bir koleksiyonun her öğesi için döner.', 'Loops over each item of a collection.', 'Durchläuft jedes Element einer Sammlung.'),
      t('Noktalı virgül', 'C#’ta her komut ; ile biter.', 'Every statement in C# ends with ;.', 'Jede Anweisung in C# endet mit ;.')
    ]
  };
})(window);
