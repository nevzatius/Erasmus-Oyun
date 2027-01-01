# Erasmus-Oyun: Łódź

Łódź'un gerçek haritasında gezilen küçük bir tarayıcı oyunu. Karakterini oluştur, yürü, bisiklete, arabaya ya da tramvaya bin, mekânlara gir, görevleri yap. Hava ve gece/gündüz Łódź'un o anki havasından gelir.

**Oyna:** https://nevzatius.github.io/Erasmus-Oyun/ (telefon ve bilgisayar)

| | Bilgisayar | Telefon |
| --- | --- | --- |
| Yürü / sür | WASD ya da oklar (Shift: koş) | Soldaki kol |
| Etkileş | E | Sarı düğme |
| Araba çağır | C | Araba çağır düğmesi |
| Işınlan | T | Işınlan düğmesi |
| Kamerayı döndür | Q / R ya da sağ tıkla sürükle | ⟲ ⟳ düğmeleri |
| Göz hizası | V (bakmak için tıkla ya da sürükle) | Göz düğmesi (sağ tarafı sürükle) |
| Emote | G ya da 1-8 | Emote düğmesi |
| Sohbet (odadayken) | Enter | Sohbet düğmesi |
| Yakınlaş | Tekerlek | İki parmak |

**Arkadaşlarla:** Arkadaşlar düğmesinden biri oda kurar, öbürleri 8 haneli kodla katılır (en fazla 8 kişi). Üyelik gerekmez. Sohbet üç kanallı: Herkes, Yakındakiler ve Özel; `/me` ile rol yapılır. Yönetici, özel olanlar dahil mesajları görebilir; mesajlar 24 saat saklanır. Ayrıntı: [Gizlilik ve kurallar](https://nevzatius.github.io/Erasmus-Oyun/gizlilik.html).

Yerelde çalıştırmak için `baslat.bat` (Python gerekir). Harita verisi `araclar/harita_uret.py` ile üretilir.

## Son güncellemeler

**1 Ocak 2027**

Yeni
- **Şehir trafiği:** sakin yoğunlukta arabalar kendi şeridinde gider, ışıkta ve yayada durur, yol verir. Yolun ortasında durursan önünde bekler, sonra korna çalar.
- **Trafik lambaları:** gerçekte ışıklı olan 87 kavşakta ve 26 yaya geçidinde. Odadaki herkes aynı ışığı görür; arabalar ve yayalar herkesin kendi ekranında ayrıdır.
- **Yayalar karşıya geçiyor:** ışıkta yeşili, ışıksız geçitte yolun boşalmasını bekler. Tramvay da kırmızıda ve önü kapalıyken durur.
- **Daha gerçekçi çevre:** gökyüzü ve bulutlar, yumuşak gölgeler, yapraklı ağaçlar, arnavut kaldırımı, çatlak asfalt, derinliği olan pencereler, kornişler ve bacalar. Gece lambaları yeri aydınlatır, yağmurda ıslak zemin parlar.
- **Polonya arabaları:** Fiat 126p "Maluch", Polski Fiat 125p, FSO Polonez ve FSC Żuk. Binilebilir; sokak kenarlarında ve otoparklarda da durur.
- Park hâlindeki arabalar gerçek engeldir: yandan değince boyunca kayılır, karşıdan gelince durulur. Dar sokaklarda tek tarafa park edilir, yol açık kalır.
- **Park etmiş bütün arabalara binilebilir:** yanına gelip arabaya bak, E'ye bas. Araç hızlanır, fren yapar ve burnunun gösterdiği yöne gider; göz hizasında W gaz, S fren ve geri, A/D direksiyon, fare serbest bakış.
- **Vites ve motor sesi:** araba hızlandıkça vites büyütür, yavaşlayınca küçültür; motor sesi devirle yükselip vites geçişinde düşer. Marş, kapı, fren, çarpma ve geri vites sesi, boşluk ya da B ile korna var. Göstergede devir ve vites yazar. Bütün sesler tarayıcıda üretilir, kayıt kullanılmaz.
- **Göz hizası yenilendi:** göz 1,70 m'de, insanlar gerçek boyunda, yürüyüş gerçek hızda. Her arabanın kendi ölçüsünde içi, kaputu, direksiyonu ve çalışan hız göstergesi var.
- Tramvayın dışı yenilendi; Piotrkowska'ya kafe masaları ve banklar geldi.
- **Görüntü ayarı:** Karakter ekranında Hafif (telefon), Normal ve Yüksek. Telefonda Hafif kendiliğinden seçilir.

Düzeltilen
- Bozuk yollar ve eksik tramvay hatları.
- Göz hizasında uzaklaşınca yayalar kayboluyordu.
- Bir mekânın önünde arabadan inilemiyordu.
- Yakından tramvay geçerken park etmiş arabaya binilemiyordu.

**26 Aralık 2026**

Yeni
- **Arkadaşlarla oyna:** internetten, oda koduyla 8 kişiye kadar birlikte gezme; herkese, yakındakilere ya da tek kişiye sohbet.
- **Emote'lar:** selam, dans, oturma, alkış, gülme, kadeh, kalp, üzülme.
- **Birlikte etkinlikler:** Indeks'te parti, kahve molası, yurt sohbeti, Na zdrowie, toplu fotoğraf, bisiklet turu.
- Dört yeni görev.
- **Yönetim paneli** (`yonetim.html`): odalar, son 24 saatin mesajları, odadan çıkarma ve yasaklama. Yetkiyi `veritabani-kurallari.json` denetler; `node araclar/kural_testi.mjs` kuralları sınar.
- **Dört tarihî kilise:** Aleksander Newski, Święta Olga, Zesłania Ducha Świętego ve Podwyższenia Krzyża; Işınlan listesinden ziyaret edilebilir.
- **Takıldım** düğmesi: en yakın yola döndürür.
- **Basecamp 1:** V ayaklar, gri cam bant, kare ızgara pencereler, avlu ve gece ışıklarıyla gerçek görünüşüne göre yeniden çizildi.
- **Gerçek duvar resimleri:** Kobra'nın Rubinstein'ı, Aryz, M-City, Kenor, Nunca, Wiedźmin ve diğerleri, 17 duvarda.
- **Göz hizası kamerası:** sokakta, mekânların içinde, arabada ve bisiklette kendi gözünden gezme.
- **Tramvayın içi:** camdan şehri izleme, bilet alma ve okutma. Biletsiz yolcuyu kontrolör indiriyor.
- Binalara yakından bakınca kapı, vitrin, perde ve taş kaide.
- **Giriş introsu:** trenle Łódź Fabryczna'ya geliş (kır, tünel, peron, şehir). Oyun artık istasyonun önünde başlıyor. Karakter ekranından yeniden izlenebilir.
- **Şehir mimarisi:** Piotrkowska'ya kornişli, balkonlu, kubbeli cepheler; Manufaktura'ya kırmızı tuğla fabrika dili ve andel's otelinin kuleleri; Fabryczna'ya cam çatı.
- **Św. Teresy i św. Jana Bosko kilisesi** gerçek görünüşüne bakılarak çizildi.
- **Kamera** dört yöne dönüyor.
- **Yeni mekânlar:** Manekin, The Brick Coffee Factory, Czupito, Żabka Nano. Indeks'in içi yenilendi.
- **Işınlanma:** listeden bir yere dokununca doğrudan oraya gidiliyor.
- **Araba çağırma** ve arabanın üstünde görevi gösteren ok.
- Yayalar, sokak lambaları, ortam sesleri, birbirine bağlı tramvay ağı, cinsiyet ve saç seçenekleri.
- Yurt yolunda birinin düşürdüğü siyah bir eldiven.

Düzeltilen
- Karakter duvara takılmıyor: duvar boyunca kayıyor, bina içinde kalırsa kendiliğinden çıkıyor. Araçtan ve tramvaydan iniş de iyileşti.
- Görev kutusu üst çubuğun altında kalmıyor.
- Fotoğraflı duvar resimleri artık haritadaki noktaya en yakın, önü açık duvarda duruyor.
- Bina içinde fareyle tıklayınca kamera odadan fırlıyordu.
- Arabayla ya da bisikletle binaya girince karakter takılıyordu.

Sırada: seçilen yere otomatik yolculuk.

Mekânların içleri ve birçok cephe ayrıntısı tahminidir; gerçeğinin birebir kopyası değildir.

## Kaynaklar
- Harita: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. `docs/harita/` bu veriden türetildi ve aynı lisansla paylaşılır.
- Hava: [Open-Meteo](https://open-meteo.com/), CC BY 4.0
- Duvar resmi fotoğrafları: [Wikimedia Commons](https://nevzatius.github.io/Erasmus-Oyun/murallar/kaynaklar.html), CC BY-SA / CC BY / CC0. Fotoğrafçılar, sanatçılar ve lisanslar o sayfada. Resimlerin hakları sanatçılarına aittir.
- Çevrimiçi odalar: [Firebase](https://firebase.google.com/) Realtime Database
- 3B: [three.js](https://threejs.org/), MIT

## Lisans
Bu projenin kodu [MIT lisansıyla](LICENSE) paylaşılır. MIT şunları **kapsamaz**, bunlar kendi koşullarında kalır:
- `docs/harita/`: OpenStreetMap verisi, ODbL.
- `docs/murallar/` içindeki fotoğraflar: her birinin kendi Creative Commons lisansı; resimlerin hakları sanatçılarına aittir.
- `docs/lib/`: three.js, kendi MIT lisansı ve telif bildirimi.
- Marka ve mekân adları ile bunları temsil eden tabelalar: hakları sahiplerine aittir.

Ticari olmayan bir hatıra projesidir. Adı geçen marka ve mekânlarla bağlantısı yoktur; tabelalar elle çizilmiş temsillerdir. 35 duvar resminin yerleri gerçektir; 17'si gerçek fotoğrafıyla, kalanları özgün çizimle gösterilir.
