# Boplox Online · Supabase

## 1. Створи проєкт

1. Відкрий https://supabase.com/dashboard і створи окремий проєкт для Boplox.
2. У **SQL Editor → New query** встав увесь файл `docs/supabase.sql` та натисни Run. Виконай його один раз у новому проєкті. Він створює профілі, тригер реєстрації та політики доступу.
3. У **Project Settings → API / API Keys** скопіюй Project URL та **Publishable key**. Для старих проєктів підходить ключ `anon`. Ключі `secret` і `service_role` ніколи не додавай у сайт чи GitHub.
4. У **Authentication → URL Configuration** встанови Site URL на адресу свого GitHub Pages, наприклад `https://USERNAME.github.io/Boplox/`. Додай цю ж адресу до Redirect URLs. Для локального тесту додай `http://localhost:8000/`.
5. Для реєстрації за логіном увімкни Email provider та вимкни Confirm email. Нові акаунти використовують технічні адреси без поштової скриньки. Це не підтверджує особу власника. Для входу за логіном розгорни серверний обробник із supabase/functions/boplox-login та застосуй supabase/login-lookup.sql. Не публікуй службові ключі.
6. У **Realtime → Settings** вимкни Allow public access, якщо це окремий проєкт Boplox. Гра використовує приватні канали та політики з SQL. Зміна впливає на всі канали цього проєкту.

## 2. GitHub Pages

1. Завантаж вміст вихідної папки Boplox у корінь репозиторію, включно з прихованою папкою `.github`.
2. У **Settings → Pages → Build and deployment → Source** вибери **GitHub Actions**.
3. У **Settings → Secrets and variables → Actions → Variables** створи дві repository variables
   - `BOPLOX_SUPABASE_URL` — Project URL, наприклад `https://PROJECT.supabase.co`
   - `BOPLOX_SUPABASE_KEY` — Publishable key або старий anon key
4. У **Actions → Publish Boplox → Run workflow** запусти збірку. Після успіху адреса з’явиться в Settings → Pages.
5. Відкрий гру у двох різних браузерних профілях і зареєструй два акаунти. Зайди в Network Ownership Lab з обох. Рух, аксесуари й кількість гравців мають синхронізуватися. Натисни на помаранчевий блок, щоб передати симуляцію натискачу та штовхнути блок.

## 3. Локальна статична перевірка

```bash
BOPLOX_SUPABASE_URL='https://PROJECT.supabase.co' BOPLOX_SUPABASE_KEY='sb_publishable_...' python3 tools/build_pages.py
python3 -m http.server 8000 --directory _site
```

Відкрий http://localhost:8000/ . Для гри потрібен інтернет. Без обох параметрів збірка працює у локальному демо-режимі.

## Як працює мережа

Presence показує підключені вкладки й поточний плейс. Broadcast передає позицію та поворот приблизно 10 разів за секунду. Віддалені персонажі плавно інтерполюються. У тестовій карті один клієнт обчислює фізику блока. При натисканні клієнт-координатор передає володіння тому, хто натиснув. Якщо власник виходить, координатор повертає симуляцію собі. Координатором стає найраніше підключена вкладка, за однакового часу використовується її ідентифікатор.

Це прототип із довірою до клієнтів. Учасники можуть підробляти рух, стан фізики й мережеві повідомлення. Для публічної гри потрібен авторитетний ігровий сервер, перевірка команд, ліміти частоти та захист від зловживань. Supabase Realtime має квоти, а лічильник рахує активні вкладки. Це не повна реалізація фізики Roblox.

## Проблеми

- **Офлайн** — перевір обидві змінні, виконання SQL, вхід і налаштування Realtime.
- **Invalid login credentials** — перевір email, пароль і підтвердження пошти.
- **Database error saving new user** — перевір SQL-тригер і унікальність нікнейму.
- **Користувачі не бачать одне одного** — переконайся, що обидва в одному плейсі, підключені до того самого Supabase та мають різні вкладки. Перевір логи Realtime.
- Після зміни repository variables перезапусти workflow.
