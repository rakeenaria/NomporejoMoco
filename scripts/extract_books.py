"""
Ekstraktor Data Buku Perpustakaan Desa Nomporejo (Nomporejo Moco)
Membaca 1.000 judul asli dari `assets/daftar buku bantuan perpusnas.xlsx`
dan menghasilkan:
  1. `src/data/books.json` (dataset lokal & Demo Mode)
  2. `supabase/seed.sql` (seed siap pakai untuk Supabase PostgreSQL)
"""

import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXCEL_PATH = ROOT / "assets" / "daftar buku bantuan perpusnas.xlsx"
JSON_OUT = ROOT / "src" / "data" / "books.json"
ENRICHED_PATH = ROOT / "src" / "data" / "enriched_books.json"
SEED_SQL_OUT = ROOT / "supabase" / "seed.sql"

REAL_COVERS_BY_ID = {
    3: "/images/buku1.jpeg",  # Ada Jejak di Kaki Ciremai
    4: "/images/buku3.jpeg",  # Adik Kecil dan Kucing
    5: "/images/buku2.jpeg",  # Aduh, Beru Berulah Lagi
}

CATEGORY_RULES = [
    (
        "Fabel & Satwa",
        [
            "kucing", "kelinci", "anjing", "burung", "ayam", "ikan", "gajah",
            "harimau", "singa", "kura", "kupu", "laba", "semut", "katak",
            "kodok", "bebek", "itik", "kambing", "sapi", "kerbau", "kuda",
            "monyet", "kera", "orangutan", "beruang", "rubah", "serigala",
            "tikus", "tupai", "rusa", "kancil", "buaya", "ular", "cacing",
            "lebah", "kepik", "jangkrik", "belalang", "capung", "nyamuk",
            "lalat", "siput", "keong", "kepiting", "penyu", "paus", "lumba",
            "hiu", "gurita", "kutu", "badak", "komodo", "anoa", "maleo",
            "rangkok", "elang", "gagak", "merpati", "panda", "zebra", "jerapah",
            "domba", "babi", "landak", "musang", "kelelawar", "cicak", "tokek",
            "hewan", "binatang", "satwa", "pelikan", "penguin", "angsa", "koala",
            "kanguru", "unta", "beru", "dino", "naga",
        ],
    ),
    (
        "Budaya & Nusantara",
        [
            "batik", "tari", "tarian", "legenda", "nusantara", "indonesia",
            "ibu pertiwi", "bambu", "wayang", "gamelan", "angklung", "sasando",
            "tenun", "songket", "adat", "tradisi", "desa", "kampung", "ciremai",
            "tobati", "matalawa", "papua", "bali", "jawa", "sunda", "minang",
            "sumatra", "kalimantan", "sulawesi", "maluku", "flores", "lombok",
            "toraja", "dayak", "aceh", "betawi", "madura", "borobudur", "candi",
            "keraton", "raja", "ratu", "putri", "pangeran", "istana", "kerajaan",
            "pahlawan", "kemerdekaan", "merah putih", "bendera", "sumpah",
            "sepur", "pasar", "becak", "delman", "perahu", "pinisi", "ketupat",
            "lebaran", "ramadan", "puasa", "mudik", "sawah", "ladang", "panen",
            "besesandingon", "keraduduk", "jamu", "tempe", "rendang", "soto",
            "nasi", "garam", "kopi", "teh", "rempah", "cengkeh", "pala",
        ],
    ),
    (
        "Sains & Alam",
        [
            "hutan", "laut", "pantai", "gunung", "sungai", "danau", "kolam",
            "matahari", "bulan", "bintang", "langit", "awan", "hujan", "pelangi",
            "angin", "badai", "gempa", "banjir", "api", "air", "tanah", "batu",
            "pohon", "bunga", "daun", "akar", "buah", "sayur", "kebun", "taman",
            "tanam", "benih", "biji", "sampah", "daur ulang", "lingkungan",
            "bumi", "planet", "roket", "angkasa", "luar angkasa", "astronot",
            "sains", "eksperimen", "pancaindra", "indera", "tubuh", "tulang",
            "gigi", "mata", "telinga", "hidung", "suara", "bunyi", "cahaya",
            "bayangan", "warna", "bentuk", "angka", "berhitung", "hitung",
            "matematika", "jam", "waktu", "musim", "cuaca", "es", "salju",
            "listrik", "magnet", "mesin", "robot", "kereta", "pesawat", "kapal",
            "benda", "kehidupan", "siklus", "alam", "energi", "udara", "kuman",
            "virus", "sehat", "sakit", "dokter", "obat", "gizi", "makanan",
            "stroberi", "apel", "labu", "mawar", "mangga", "pisang", "jagung",
        ],
    ),
    (
        "Keluarga & Keseharian",
        [
            "ibu", "mama", "bunda", "emak", "ayah", "papa", "bapak", "kakak",
            "adik", "nenek", "kakek", "opa", "oma", "paman", "bibi", "tante",
            "om", "keluarga", "anak", "bayi", "rumah", "kamar", "dapur",
            "sekolah", "kelas", "guru", "teman", "kawan", "sahabat", "tetangga",
            "bekal", "sarapan", "makan", "minum", "masak", "kue", "roti",
            "es krim", "es krm", "mandi", "tidur", "bangun", "baju", "sepatu",
            "sandal", "topi", "tas", "sepeda", "main", "bermain", "mainan",
            "boneka", "bola", "layang", "ulang tahun", "hadiah", "kado",
            "liburan", "piknik", "pagi", "siang", "sore", "malam", "hari ini",
            "sayang", "rindu", "peluk", "kelahiran", "tengah",
        ],
    ),
    (
        "Petualangan & Imajinasi",
        [
            "petualangan", "jelajah", "penjelajah", "bajak laut", "monster",
            "raksasa", "ajaib", "sihir", "peri", "hantu", "misteri", "rahasia",
            "jejak", "peta", "harta", "pulau", "gua", "goa", "jembatan",
            "menara", "kota", "negeri", "dunia", "kereta", "terbang", "melayang",
            "berangkat", "pergi", "berpergian", "lari", "mengejar", "mencari",
            "temukan", "menemukan", "hilang", "tersesat", "selamat", "penyelamat",
            "pahlawan", "super", "kalahkan", "melawan", "berani", "mimpi",
            "khayal", "imajinasi", "kantong", "pintu", "kunci", "kotak",
        ],
    ),
    (
        "Edukasi & Karakter",
        [
            "membaca", "baca", "buku", "tulis", "menulis", "belajar", "ajari",
            "tahu", "mengenal", "mengapa", "bagaimana", "apa itu", "apakah",
            "teka teki", "teka-teki", "bisa", "hebat", "pintar", "cerdik",
            "cerdas", "jujur", "baik hati", "sabar", "rajin", "disiplin",
            "tolong", "terima kasih", "maaf", "berbagi", "kerja sama", "gotong",
            "bersama", "senyum", "tersenyum", "bahagia", "senang", "marah",
            "sedih", "takut", "ketakutan", "malu", "suka", "tidak suka",
            "mau", "ingin", "coba", "mencoba", "uang", "menabung", "hemat",
            "kalah", "menang", "adil", "sopan", "santun", "janji", "tanggung",
            "istimewa", "spesial", "besar", "kecil", "berbeda", "sama",
            "jabat tangan", "berjabat", "cita-cita", "profesi", "tukang",
            "petani", "nelayan", "polisi", "pemadam", "pilot",
        ],
    ),
]

CATEGORY_DESCRIPTIONS = {
    "Fabel & Satwa": "Kisah fabel dan cerita dunia satwa yang menghibur serta sarat nilai persahabatan dan empati untuk pembaca anak-anak dan keluarga.",
    "Budaya & Nusantara": "Bacaan bertema kekayaan budaya, kearifan lokal, dan kisah Nusantara dari program Bahan Bacaan Bermutu Perpustakaan Nasional RI.",
    "Sains & Alam": "Buku pengetahuan populer dan pengenalan alam sekitar untuk menumbuhkan rasa ingin tahu dan literasi sains sejak dini.",
    "Keluarga & Keseharian": "Cerita hangat seputar kehidupan keluarga, pertemanan, dan keseharian anak yang dekat dengan keseharian warga Desa Nomporejo.",
    "Petualangan & Imajinasi": "Kisah petualangan seru yang merangsang daya imajinasi, keberanian, dan kreativitas pembaca muda.",
    "Edukasi & Karakter": "Bacaan edukatif penguatan literasi dasar, budi pekerti, dan pembentukan karakter positif anak.",
    "Cerita Anak": "Koleksi bacaan cerita anak bermutu bantuan Perpustakaan Nasional RI Tahun 2024 untuk meningkatkan minat baca masyarakat Desa Nomporejo.",
}

# Realistic sample borrowers from Desa Nomporejo (Kapanewon Galur, Kulon Progo / pedesaan Jawa)
SAMPLE_BORROWINGS = [
    {"book_id": 5, "borrower_name": "Siti Rahmawati", "borrower_dusun": "Dusun Nomporejo RT 02 / RW 01", "borrower_phone": "0812-2745-8810", "days_ago": 3, "loan_days": 7, "status": "borrowed", "notes": "Dipinjam untuk kegiatan mendongeng PAUD"},
    {"book_id": 6, "borrower_name": "Budi Santoso", "borrower_dusun": "Dusun Karanganyar RT 04 / RW 02", "borrower_phone": "0857-4312-0921", "days_ago": 5, "loan_days": 7, "status": "borrowed", "notes": "Bacaan anak kelas 2 SD"},
    {"book_id": 10, "borrower_name": "Anisa Putri Lestari", "borrower_dusun": "Dusun Brosot Kidul RT 01 / RW 03", "borrower_phone": "0821-3890-1124", "days_ago": 9, "loan_days": 7, "status": "borrowed", "notes": "Melewati batas waktu — perlu pengingat WA"},
    {"book_id": 25, "borrower_name": "Rizky Pratama", "borrower_dusun": "Dusun Nomporejo RT 05 / RW 01", "borrower_phone": "0813-9102-4451", "days_ago": 2, "loan_days": 7, "status": "borrowed", "notes": "Tugas kliping budaya sekolah"},
    {"book_id": 108, "borrower_name": "Dewi Wulandari", "borrower_dusun": "Dusun Tegalrejo RT 03 / RW 02", "borrower_phone": "0856-2910-7732", "days_ago": 1, "loan_days": 7, "status": "borrowed", "notes": ""},
    {"book_id": 215, "borrower_name": "Hendra Wijaya", "borrower_dusun": "Dusun Nomporejo RT 01 / RW 01", "borrower_phone": "0819-0421-6530", "days_ago": 11, "loan_days": 7, "status": "borrowed", "notes": "Perlu konfirmasi pengembalian"},
    {"book_id": 507, "borrower_name": "Nadia Kusuma", "borrower_dusun": "Dusun Karanganyar RT 02 / RW 02", "borrower_phone": "0822-4150-9823", "days_ago": 4, "loan_days": 7, "status": "borrowed", "notes": "Koleksi fabel favorit"},
    {"book_id": 514, "borrower_name": "Fajar Nugroho", "borrower_dusun": "Dusun Sidomulyo RT 06 / RW 03", "borrower_phone": "0852-9214-3011", "days_ago": 2, "loan_days": 7, "status": "borrowed", "notes": ""},
    {"book_id": 742, "borrower_name": "Rina Oktaviani", "borrower_dusun": "Dusun Nomporejo RT 03 / RW 01", "borrower_phone": "0878-3911-2204", "days_ago": 6, "loan_days": 7, "status": "borrowed", "notes": "Untuk pojok baca rumah"},
    {"book_id": 758, "borrower_name": "Dian Permatasari", "borrower_dusun": "Dusun Tegalrejo RT 01 / RW 02", "borrower_phone": "0812-1560-8891", "days_ago": 1, "loan_days": 7, "status": "borrowed", "notes": "Materi belajar IPA dasar"},
    {"book_id": 7, "borrower_name": "Agus Setiawan", "borrower_dusun": "Dusun Nomporejo RT 04 / RW 01", "borrower_phone": "0815-7821-3340", "days_ago": 14, "loan_days": 7, "returned_days_ago": 8, "status": "returned", "notes": "Dikembalikan dalam kondisi baik"},
    {"book_id": 8, "borrower_name": "Lestari Handayani", "borrower_dusun": "Dusun Sidomulyo RT 02 / RW 03", "borrower_phone": "0857-2501-9912", "days_ago": 18, "loan_days": 7, "returned_days_ago": 12, "status": "returned", "notes": "Dikembalikan tepat waktu"},
    {"book_id": 19, "borrower_name": "Muhammad Ilham", "borrower_dusun": "Dusun Karanganyar RT 01 / RW 02", "borrower_phone": "0821-3309-7120", "days_ago": 12, "loan_days": 7, "returned_days_ago": 6, "status": "returned", "notes": ""},
    {"book_id": 501, "borrower_name": "Putri Amelia", "borrower_dusun": "Dusun Nomporejo RT 02 / RW 01", "borrower_phone": "0813-2845-1109", "days_ago": 10, "loan_days": 7, "returned_days_ago": 4, "status": "returned", "notes": "Digunakan untuk kegiatan literasi sore"},
]


def clean_title(raw: str) -> str:
    text = re.sub(r"\s+", " ", raw).strip()
    text = re.sub(r"\s+([?!.,])", r"\1", text)
    return text


def classify_category(title: str) -> str:
    lower = title.lower()
    for category, keywords in CATEGORY_RULES:
        for kw in keywords:
            if re.search(rf"(?<![a-z]){re.escape(kw)}(?![a-z])", lower):
                return category
    return "Cerita Anak"


def load_enriched() -> dict:
    if not ENRICHED_PATH.exists():
        return {}
    return json.loads(ENRICHED_PATH.read_text(encoding="utf-8"))


def parse_excel():
    enriched = load_enriched()
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(EXCEL_PATH) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall("m:si", ns):
                shared.append("".join(t.text or "" for t in si.findall(".//m:t", ns)))
        sheet = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
        rows = sheet.findall(".//m:sheetData/m:row", ns)

    books = []
    current_box = "Kardus 1–5"
    current_shelf = "Rak A"

    for r in rows:
        vals = []
        for c in r.findall("m:c", ns):
            t = c.attrib.get("t")
            v = c.find("m:v", ns)
            if v is None:
                vals.append("")
            elif t == "s":
                vals.append(shared[int(v.text)].strip())
            else:
                vals.append(v.text.strip())

        joined = " ".join(vals).upper()
        if "LIST ISI KARDUS" in joined:
            if "1 - 5" in joined or "1-5" in joined:
                current_box = "Kardus 1–5"
                current_shelf = "Rak A"
            elif "NO. 6" in joined:
                current_box = "Kardus 6"
                current_shelf = "Rak B"
            elif "NO. 7" in joined:
                current_box = "Kardus 7"
                current_shelf = "Rak C"
            continue

        if vals and vals[0].isdigit() and len(vals) >= 2 and vals[1]:
            num = int(vals[0])
            title = clean_title(vals[1])
            qty = int(vals[2]) if len(vals) >= 3 and vals[2].isdigit() else 1
            category = classify_category(title)
            meta = enriched.get(str(num), {}) if isinstance(enriched, dict) else {}
            author = meta.get("author") or "Tim Penulis Perpusnas"
            publisher = meta.get("publisher") or "Perpustakaan Nasional RI"
            published_year = int(meta["published_year"]) if meta.get("published_year") is not None else 2024
            cover_url = meta.get("cover_url") or REAL_COVERS_BY_ID.get(num)
            shelf_letter = current_shelf.split()[-1]
            inventory_no = f"{num:04d}/{shelf_letter}-PN/2024"

            borrowed_ids = {
                b["book_id"] for b in SAMPLE_BORROWINGS if b["status"] == "borrowed"
            }

            books.append(
                {
                    "id": num,
                    "inventory_no": inventory_no,
                    "title": title,
                    "author": author,
                    "publisher": publisher,
                    "published_year": published_year,
                    "category": category,
                    "box_group": current_box,
                    "shelf_code": current_shelf,
                    "quantity": qty,
                    "status": "borrowed" if num in borrowed_ids else "available",
                    "cover_url": cover_url,
                    "description": CATEGORY_DESCRIPTIONS[category],
                    "source": "Bantuan Bahan Bacaan Bermutu Perpusnas RI 2024",
                }
            )

    return books


def sql_str(val):
    if val is None:
        return "NULL"
    escaped = str(val).replace("'", "''")
    return f"'{escaped}'"


def write_seed_sql(books):
    SEED_SQL_OUT.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        "-- =============================================================================",
        "-- Nomporejo Moco - Seed 1.000 Buku Bantuan Perpustakaan Nasional RI Tahun 2024",
        "-- Jalankan file ini di Supabase SQL Editor SETELAH menjalankan schema.sql",
        "-- =============================================================================",
        "",
        "INSERT INTO public.books (",
        "  id, inventory_no, title, author, publisher, published_year,",
        "  category, box_group, shelf_code, quantity, status, cover_url, description, source",
        ") VALUES",
    ]

    value_rows = []
    for b in books:
        row = (
            f"  ({b['id']}, {sql_str(b['inventory_no'])}, {sql_str(b['title'])}, "
            f"{sql_str(b['author'])}, {sql_str(b['publisher'])}, {b['published_year']}, "
            f"{sql_str(b['category'])}, {sql_str(b['box_group'])}, {sql_str(b['shelf_code'])}, "
            f"{b['quantity']}, {sql_str(b['status'])}, {sql_str(b['cover_url'])}, "
            f"{sql_str(b['description'])}, {sql_str(b['source'])})"
        )
        value_rows.append(row)

    lines.append(",\n".join(value_rows))
    lines.append("ON CONFLICT (id) DO NOTHING;")
    lines.append("")
    lines.append("-- Sinkronkan sequence primary key agar tambah buku baru mulai dari 1001")
    lines.append(
        "SELECT setval(pg_get_serial_sequence('public.books', 'id'), COALESCE((SELECT MAX(id) FROM public.books), 1000), true);"
    )
    lines.append("")
    lines.append("-- Sample data peminjaman awal")
    lines.append(
        "INSERT INTO public.borrowings (book_id, borrower_name, borrower_dusun, borrower_phone, borrowed_at, due_date, returned_at, status, notes) VALUES"
    )
    borrow_rows = []
    for item in SAMPLE_BORROWINGS:
        borrowed_expr = f"NOW() - INTERVAL '{item['days_ago']} days'"
        due_expr = f"NOW() - INTERVAL '{item['days_ago']} days' + INTERVAL '{item['loan_days']} days'"
        if item["status"] == "returned":
            returned_expr = f"NOW() - INTERVAL '{item['returned_days_ago']} days'"
        else:
            returned_expr = "NULL"
        borrow_rows.append(
            f"  ({item['book_id']}, {sql_str(item['borrower_name'])}, {sql_str(item['borrower_dusun'])}, "
            f"{sql_str(item['borrower_phone'])}, {borrowed_expr}, {due_expr}, {returned_expr}, "
            f"{sql_str(item['status'])}, {sql_str(item['notes'])})"
        )
    lines.append(",\n".join(borrow_rows) + ";")
    lines.append("")
    lines.append("-- Default pengaturan perpustakaan")
    lines.append(
        """INSERT INTO public.library_settings (id, library_name, village_name, address, open_hours, max_loan_days, max_books_per_member, contact_phone, announcement)
VALUES (
  1,
  'Perpustakaan Desa Nomporejo',
  'Nomporejo Moco',
  'Balai Kalurahan Nomporejo, Kapanewon Galur, Kabupaten Kulon Progo, D.I. Yogyakarta',
  'Senin – Sabtu, 08.00 – 15.00 WIB',
  7,
  3,
  '0812-3456-7890',
  'Selamat datang di katalog digital Nomporejo Moco! Seluruh koleksi 1.000 buku bantuan Perpustakaan Nasional RI Tahun 2024 dapat dipinjam gratis oleh warga desa.'
)
ON CONFLICT (id) DO NOTHING;"""
    )

    SEED_SQL_OUT.write_text("\n".join(lines), encoding="utf-8")


def main():
    books = parse_excel()
    JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
    JSON_OUT.write_text(json.dumps(books, ensure_ascii=False, indent=2), encoding="utf-8")
    write_seed_sql(books)

    from collections import Counter
    cats = Counter(b["category"] for b in books)
    boxes = Counter(b["box_group"] for b in books)
    covers = sum(1 for b in books if b["cover_url"])
    enriched_count = sum(1 for b in books if b["author"] != "Tim Penulis Perpusnas")
    print(f"Extracted {len(books)} books successfully!")
    print(f"Enriched real metadata: {enriched_count}")
    print(f"Matched real covers: {covers}")
    print("Categories:", dict(cats))
    print("Boxes:", dict(boxes))


if __name__ == "__main__":
    main()
