# Rokirovka serveri

2026-10-30 holati: ilova serverda ishlayapti, domenning DNS delegatsiyasi kutilmoqda. Ommaviy HTTPS hali yoqilmagan. `rokirovka.uz` Host bilan HTTP so‘rovi hozir tayyorlanish xabarini va 503 javobini oladi; ACME tekshiruv yo‘li ochiq.

## Ishlayotgan nusxa

| Qism | Qiymat |
| --- | --- |
| Server | `root@193.164.17.34`, Ubuntu 24.04 |
| Manzil | `https://rokirovka.uz` — DNS va sertifikat kutilmoqda |
| Joriy release | `/opt/rokirovka/releases/20261030T010048Z-46a92b5a` |
| Ilova Git revision | `46a92b5a11822c2241cec4419f694ba4f8280294` |
| Faol symlink | `/opt/rokirovka/current` |
| Compose project | `rokirovka` |
| API | `127.0.0.1:18326`, tashqi interfeysga ochilmagan |
| PostgreSQL | `postgres:17-alpine`, `rokirovka_postgres-data` volume |
| Frontend | `current/frontend/dist`, mahalliy production build |
| Nginx | `/etc/nginx/conf.d/rokirovka.conf` |
| Maxfiy qiymatlar | `/opt/rokirovka/shared/runtime.env`, root, `0600` |
| Tekshiruv xulosasi | `/opt/rokirovka/shared/deployment-status.json` |

Runtime env faqat serverda yaratilgan. Uni Git’ga qo‘shmang va `docker compose config` chiqishini saqlamang; tekshirish uchun `config --quiet` ishlating. Standart admin akkaunti yaratilmagan.

## Domenni ulash

`ns.uz`, Cloudflare va Google resolverlarida domen NXDOMAIN qaytardi. Avval registrator panelida domenning nameserver delegatsiyasini faollashtirish kerak. Registratorning DNS xizmatidan foydalanilsa, o‘sha xizmat bergan nameserverlarni tanlang.

| Yozuv | Turi | Qiymat |
| --- | --- | --- |
| `@` | A | `193.164.17.34` |
| `www` | CNAME | `rokirovka.uz` |

Server uchun mos IPv6 tasdiqlanmaguncha AAAA yozuvi qo‘shilmadi. DNS ommaga tarqalgandan keyin serverda:

```bash
bash /opt/rokirovka/shared/enable-domain.sh
```

Skriptning manbasi `deploy/enable-domain.sh`. U ikkita public resolverda asosiy domen va www’ni tekshiradi; DNS tayyor bo‘lmaganda sertifikat so‘ramaydi. So‘ng webroot orqali Let's Encrypt sertifikatini oladi, joriy HTTP konfiguratsiyasini root’ning shared papkasiga saqlaydi va `deploy/nginx.production.conf` ni o‘rnatadi. Nginx tekshiruvi xato bersa avvalgi konfiguratsiyani tiklaydi. Certbot timer va faqat shu sertifikat yangilanganda Nginx’ni qayta yuklaydigan hook qo‘shiladi.

DNS tayyor bo‘lgandan keyin bajarilishi kerak bo‘lgan yakuniy tekshiruvlar: tashqi HTTPS, HTTP va www’dan asosiy domenga yo‘naltirish, brauzerda mehmon/mashq/o‘yin oqimi va sertifikat yangilanishining dry run’i. Ushbu tekshiruvlar hali bajarilmadi. HTTPS konfiguratsiyasi vaqtinchalik, faqat syntax tekshiruvida ishlatilgan sertifikat bilan tekshirildi; u faol serverga o‘rnatilmadi.

## Boshqarish

Serverdagi Bash sessiyasida:

```bash
release=$(readlink -f /opt/rokirovka/current)
compose=(docker compose --env-file /opt/rokirovka/shared/runtime.env \
  --env-file "$release/deploy.env" -f "$release/deploy/compose.production.yaml")
"${compose[@]}" ps
"${compose[@]}" logs --tail 80 backend
curl --fail -H 'X-Forwarded-Proto: https' http://127.0.0.1:18326/api/health/
"${compose[@]}" exec backend python manage.py createsuperuser
```

Backend UID 10001 bilan, read-only fayl tizimida ishlaydi. Limitlar: backend 1 GiB/2 CPU, baza 512 MiB/1 CPU. Loglar aylantiriladi. Stockfish `/usr/games/stockfish` orqali ishlaydi. Serverdagi boshqa loyihalar va ularning Nginx konfiguratsiyalari o‘zgartirilmadi.

## Backup va tiklash

`rokirovka-backup.timer` har kuni Toshkent vaqti bilan 04:15 dan keyingi besh daqiqa ichida ishga tushadi. `/opt/rokirovka/backups/daily-*.dump` ichida eng yangi 14 ta custom-format PostgreSQL nusxasi saqlanadi; fayllar `0600`. Timer va service `/etc/systemd/system/rokirovka-backup.*` ichida.

```bash
systemctl start rokirovka-backup.service
systemctl list-timers rokirovka-backup.timer
journalctl -u rokirovka-backup.service --no-pager -n 20
```

Birinchi nusxa alohida `rokirovka_backup_check` bazasiga to‘liq tiklandi: 30 dars, 1805 puzzle, 35 partiya va 0 foydalanuvchi jonli bazaga mos keldi. Sinov bazasi keyin o‘chirildi. Nusxalar hozir shu serverda saqlanadi; tashqi backup joyi ulanmagan.

Tiklashda avval yangi, alohida baza yarating va `pg_restore --exit-on-error` bilan tekshiring. Jonli bazaga yozishdan oldin yangi backup oling va xizmatni yozishlardan to‘xtating. Oddiy release almashtirish bazani orqaga qaytarmaydi.

## Keyingi release

Manba faqat Git archive’dan, frontend esa production build’dan yangi `releases/` papkasiga yuklanadi. SQLite, lokal akkauntlar, `.env`, engine binary, `node_modules` va QA fayllari ko‘chirilmaydi. Har bir release uchun alohida image tag va `deploy.env` saqlanadi.

Yangilashdan oldin backup oling; PostgreSQL testlari, migratsiyalar, kontent importi, production checks va container health’ni tekshiring. Frontend va backend bir xil release bo‘lishi uchun `/opt/rokirovka/current` ni atomik almashtiring. Qaytishda faqat oldin ishlagan, baza sxemasiga mos release’ni tanlang. Hozirgi nusxa birinchi ishga tushirilgan production release; undan oldingi sinov candidate’ida PostgreSQL xatosi bor va u rollback uchun tavsiya qilinmaydi.

## Bajarilgan tekshiruvlar

- Mahalliy frontend: 66 test, production build va npm audit o‘tdi.
- Server: 119 backend testi PostgreSQL 17, Linux va production image ichida o‘tdi.
- Nullable JOIN qatnashgan o‘yin va o‘quv sessiyasi lock’lari PostgreSQL uchun tuzatildi; yangi regressiya tekshiruvi qo‘shildi.
- `check --deploy --fail-level WARNING` va migratsiya drift tekshiruvi o‘tdi.
- Gunicorn orqali 29 API tekshiruvi: ochiq kontent, CSRF rad etilishi, Secure/HttpOnly cookie, mehmon, puzzle davom ettirish, interaktiv dars, haqiqiy engine javobi, PGN, tahlil, akkauntga aylantirish, dashboard va logout.
- Barcha QA akkauntlari faqat o‘z ID/email tekshiruvi bilan olib tashlandi. Mahalliy foydalanuvchilar ko‘chirilmadi.
- Nginx foydalanuvchisi index va barcha 55 frontend asset’ni o‘qiy oladi. ACME webroot tashqi IP orqali tekshirildi.
- Backup tiklashdan o‘tdi. Deploydan oldingi boshqa 65 konteyner ishlashda davom etyapti.
