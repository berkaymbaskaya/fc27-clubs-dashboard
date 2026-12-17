# Lavuks FK Dashboard

EA SPORTS FC Clubs kulüp ve oyuncu dashboard’u. Vinext + Vite + Cloudflare Workers.

## Gereksinimler ve yerel çalıştırma

- Node.js 24 LTS (package.json alt sınırı: 22.13)
- pnpm 11.25.0

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Yerel adres: http://localhost:5173

```sh
pnpm build
pnpm start
```

`pnpm start`, üretilen Cloudflare Worker’ı yerelde çalıştırır; terminalde yazan adresi kullanın.
Bu komutlar siteyi internete yayınlamaz. Yeni bir bilgisayarda yürütme profili otomatik olarak portable seçilir.

## Ana dosyalar

- `dashboard.html`: tüm dashboard arayüzü, CSS ve tarayıcı tarafı etkileşimler.
- `app/route.ts`: dashboard HTML’ini sunan ana rota.
- `app/api/fcclub/[resource]/route.ts`: FCClub API rotası.
- `lib/fcclub.js`: sunucu tarafı API erişimi, oyuncu izin listesi, 5 dakika önbellek ve hata yönetimi.
- `public/data.json`: EA maçları, oyuncular, teknik direktör planları, scout metinleri ve fotoğraf kaynakları.
- `public/fcclub-snapshot.json`: FCClub API ulaşılamadığında kullanılan kaydedilmiş kopya.
- `public/assets/`: teknik direktör fotoğrafları.
- `vite.config.ts`, `build/`, `scripts/`: derleme ve Worker altyapısı.

## API

```text
GET /api/fcclub/profile?player=ElectKnightFghtr
GET /api/fcclub/matches?player=ElectKnightFghtr
GET /api/fcclub/club
```

Kulüp: Lavuks FK / 1546086. Aktif kadro altı kişiden oluşur; ElectKnightFghtr (PSN) ve huscance (PC) aynı kişidir. İki hesap için API erişimi sürer, oyuncu seçicilerinde tek kişi görünür. `public/data.json` içindeki `inactivePlayers` listesi, EA yenilemelerinin ayrılan oyuncuları kadroya geri eklemesini engeller. Geçmiş maç kayıtları korunur.
FCClub verisi sunucudan alınır; API anahtarı gerekmez. Yanıtlar beş dakika önbelleğe alınır.
FCClub.gg, EA’dan yeni maçları yalnızca istendiğinde çeker (kendi kulüp sayfası her ziyarette `POST /api/clubs/1546086/update` gönderir). Sunucu FCClub’dan veri okumadan önce bu isteği en fazla iki dakikada bir gönderir (`lib/fcclub-refresh.js`); aksi halde arşiv, FCClub sayfasının son ziyaret edildiği anda takılı kalır.
Arka planda zamanlanmış veri toplama veya kalıcı maç arşivleme kurulmuş değildir.
EA, sitenin çalıştığı Workers ortamından (workerd) gelen istekleri reddeder ama aynı sunucudaki düz Node isteklerini kabul eder. Bu yüzden `/api/ea` önce sunucudaki `scripts/ea-proxy.mjs` aracına (127.0.0.1:8792, `lavuks-ea-proxy` servisi) sorar, sonra EA’ya doğrudan, en son FCClub.gg’ye düşer. Araç yalnızca localhost’u dinler ve yalnızca Lavuks FK’nın EA uç noktalarını iletir.
EA kulüp toplamları, oyuncular ve lig/playoff/dostluk maçları `/api/ea` üzerinden sayfa açıldığında ve açıkken beş dakikada bir yenilenir. Sunucu başarılı yanıtları iki dakika önbellekte tutar. Hata durumunda kayıtlı veri korunur ve durum ekranda belirtilir. EA’nın son maçları, kayıtlı maçlarla matchId üzerinden tekrarsız birleştirilir. Bu birleşim kalıcı veritabanı arşivi değildir. Teknik direktör raporları ve oyun planları editoryal içeriktir; otomatik yeniden yazılmaz. FCClub ayrı kapsamda gösterilir.

## İstatistik kuralları

- Kaleci değerleri yalnızca kaleci oynanan maçlardan hesaplanır.
- FCClub maç ortalamaları/per90 yalnızca süresi sıfırdan büyük kayıtlara dayanır.
- per90 paydası API’nin secondsPlayed alanından bulunan oyun içi dakikadır.
- Kodlu EA olayları topluluk araştırmasının eşleştirmeleridir; resmî EA tanımları değildir.
- Kaynaklar birleştirilip iki kez toplanmaz.

Olay eşleştirme kaynağı:
https://github.com/Interactive-63/eafc-pro-clubs-api-research

Fotoğraf yazarları, lisansları ve kaynak bağlantıları `public/data.json` içindeki managers[].photoCredit ve photoSource alanlarında bulunur; arayüzde de gösterilir. Fotoğraflar boyutlandırılmıştır. Lisans koşullarını koruyun.

## Dışa aktarma notları

Bu repo, yayındaki projenin kaynak kodlarını içerir. node_modules, derlenmiş dist, Git geçmişi, yerel önbellekler ve kimlik bilgileri dahil değildir. Bağımlılıklar kurulum sırasında indirilir.
Mevcut yayındaki sitenin project_id kimliği dışa aktarılan `.openai/hosting.json` dosyasından kaldırılmıştır. Başka bir ortamda yayınlamak için kendi hosting ayarlarınızı kullanın.

## Dostluk maçları

EA anlık görüntüsünde lig/playoff yanında 3 dostluk maçı bulunur. Dostluklar ayrı filtrelenir ve oyuncu kartlarında ayrı gösterilir. Bu maçlarda gelişmiş olay verileri boş olduğu için bu alanlar sıfır olarak yorumlanmaz.

## Güncel arayüz ve taktikler

2 Aralık 2026 tarihli aktif kadro ve FCClub son maç örneklemiyle beş teknik direktör planı yenilendi. ElectKnightFghtr için orta saha/kaleci seçimi bulunur; Burak kanat alternatifidir. Planların veri özeti arayüzden açılır. Lacivert, buz mavisi ve mercan tema kullanılır. Basın bölümü açıkça kurgusal olarak etiketlenmiş beş haberden oluşan, klavyeyle de kullanılabilen manuel slider içerir. Oyuncu kartlarında bölgesel top kaybı/kazanımı, kapsamı belirtilmiş maç başı ortalamalar ve açılır pas, hücum, savunma, disiplin ayrıntıları bulunur.

## Taktik tahtası

`public/tactics-board.js` beş formasyon, sürükle-bırak takas, serbest koordinat yerleşimi ve klavye/dokunmatik için mevki-oyuncu seçicileri sağlar. En fazla 20 isimli tahta localStorage ile yalnızca mevcut tarayıcıda saklanır. Kaydedilen planlar yüklenirken aktif kadroya göre doğrulanır; ayrılan oyuncular AI olur. Cihazlar arası veya ortak takım kaydı değildir.

Yedi aktif oyuncunun teknik direktör raporları da 2 Aralık 2026 tarihinde yeniden yazıldı. Her rapor kendi FCClub süreli maç örneklemi, son beş puanı ve tarihini taşır; EA bölgesel olay sayımları ayrı kapsam olarak açıklanır. Yeni oyuncular için küçük örneklem sınırı korunur.

## Kişi ve hesap ayrımı

`playerAliases` ve `playerAccounts` aynı kişinin PSN/PC hesaplarını tanımlar. Genel EA hesap toplamları körlemesine toplanmaz; Elect kartında ayrı hesap tablosu gösterilir. FCClub maç arşivi matchId ile birleştirilir, aynı maçta iki hesap varsa daha uzun süreli kayıt seçilir. Kadro, gelişmiş olay örneklemi, rapor ve tahta aynı kişiyi iki kez saymaz. Eski tahta kayıtlarındaki huscance adı ElectKnightFghtr kimliğine çevrilir; tekrar eden ikinci yer AI olur.

Basın & Magazin ana başlığın hemen altındadır. Yerel `public/assets/news/{training,meal,pitch}.webp` dosyaları, imagegen ile üretilmiş kurgusal antrenman, takım yemeği ve saha bakımı görselleridir. Tahtada serbest taşıma varsayılan açık; mevki etiketi ve X/Y koordinatları ayrıca düzenlenip kaydedilir.
