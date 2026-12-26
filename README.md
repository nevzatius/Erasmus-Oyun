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
| Yakınlaş | Tekerlek | İki parmak |

Yerelde çalıştırmak için `baslat.bat` (Python gerekir). Harita verisi `araclar/harita_uret.py` ile üretilir.

## Son güncellemeler

**26 Aralık 2026**

Yeni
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
- Fotoğraflı duvar resimleri artık haritadaki noktaya en yakın, önü açık duvarda duruyor.
- Bina içinde fareyle tıklayınca kamera odadan fırlıyordu.
- Arabayla ya da bisikletle binaya girince karakter takılıyordu.

Sırada: öbür kiliseler, seçilen yere otomatik yolculuk, çevrimiçi mod.

Mekânların içleri ve birçok cephe ayrıntısı tahminidir; gerçeğinin birebir kopyası değildir.

## Kaynaklar
- Harita: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. `docs/harita/` bu veriden türetildi ve aynı lisansla paylaşılır.
- Hava: [Open-Meteo](https://open-meteo.com/), CC BY 4.0
- Duvar resmi fotoğrafları: [Wikimedia Commons](https://nevzatius.github.io/Erasmus-Oyun/murallar/kaynaklar.html), CC BY-SA / CC BY / CC0. Fotoğrafçılar, sanatçılar ve lisanslar o sayfada. Resimlerin hakları sanatçılarına aittir.
- 3B: [three.js](https://threejs.org/), MIT

## Lisans
Bu projenin kodu [MIT lisansıyla](LICENSE) paylaşılır. MIT şunları **kapsamaz**, bunlar kendi koşullarında kalır:
- `docs/harita/`: OpenStreetMap verisi, ODbL.
- `docs/murallar/` içindeki fotoğraflar: her birinin kendi Creative Commons lisansı; resimlerin hakları sanatçılarına aittir.
- `docs/lib/`: three.js, kendi MIT lisansı ve telif bildirimi.
- Marka ve mekân adları ile bunları temsil eden tabelalar: hakları sahiplerine aittir.

Ticari olmayan bir hatıra projesidir. Adı geçen marka ve mekânlarla bağlantısı yoktur; tabelalar elle çizilmiş temsillerdir. 35 duvar resminin yerleri gerçektir; 17'si gerçek fotoğrafıyla, kalanları özgün çizimle gösterilir.
