# MASTER 2 — ремонт, отделка и инженерные системы

Сайт подрядчика для заявок на ремонт квартир, частных домов и коммерческих помещений в Туле и Тульской области.

## Структура

- `index.html` — адаптивная главная страница, услуги, этапы, FAQ, форма заявки и ссылки на направления.\n- `remont-kvartir.html`, `remont-domov.html`, `elektromontazh.html`, `inzhenernye-sistemy.html`, `remont-kommercheskih-pomeshcheniy.html` — отдельные SEO-страницы по направлениям.
- `api/lead.js` — серверный обработчик заявок для Vercel Functions; проверяет обязательное согласие и отправляет заявку в настроенные каналы.
- `privacy.html` — шаблон политики обработки персональных данных; перед публикацией обязательно заполнить поля оператора и проверить содержание.
- `docs/competitor-analysis.md` — первичный обзор конкурентов и их публичного позиционирования в Туле.\n- `docs/market-analysis-2026-12.md` — расширенный анализ рынка, ценовых ориентиров, сегментов и стратегии MASTER 2.

## Локальный просмотр

Откройте `index.html` в браузере для просмотра интерфейса. Для проверки отправки формы нужен запуск на Vercel и настроенные переменные окружения.

## Подключение заявок на Vercel

Форма отправляет JSON POST-запрос на `/api/lead`. Для доставки заявок подключите хотя бы один канал.

### Telegram

Добавьте в Project Settings → Environment Variables:

- `TELEGRAM_BOT_TOKEN` — токен бота.
- `TELEGRAM_CHAT_ID` — ID чата, куда бот отправляет заявки.

Добавьте бота в нужный чат и убедитесь, что у него есть право отправлять сообщения. Не храните токен в репозитории и не вставляйте его в HTML.

### Email через Resend

Альтернатива или дополнительный канал:

- `RESEND_API_KEY` — API-ключ Resend.
- `LEADS_TO_EMAIL` — адрес получения заявок.
- `LEADS_FROM_EMAIL` — подтверждённый отправитель на домене, настроенном в Resend.

После добавления переменных окружения создайте новый deployment. Проверьте отправку тестовой заявки и убедитесь, что сообщение пришло в выбранный канал.

## Важно перед публикацией

1. Укажите подтверждённые телефон, Telegram и юридические данные владельца.
2. Замените иллюстративные фотографии на реальные фото объектов. Сейчас галерея прямо помечена как иллюстративная.
3. Подтвердите точный перечень выполняемых инженерных работ и отделки. Не рекламируйте направления, которые подрядчик фактически не выполняет.
4. Заполните все поля в `privacy.html`, согласуйте политику с фактическим оператором и проверьте текст согласия.
5. Проверьте форму, мобильную навигацию, доступность и отображение на реальных устройствах.

## Честный статус

Код формы и серверный endpoint подготовлены, но доставка заявок не считается настроенной до добавления переменных окружения и успешного end-to-end теста. Публичный production URL не считается готовым, пока Vercel deployment не создан и не проверен.


## SEO status
- Added `robots.txt` allowing public pages and excluding `/api/`.
- Added page-specific title/description, Open Graph metadata and JSON-LD structured data to the homepage and five service landing pages.
- `sitemap.xml` and canonical URLs are intentionally pending: the production domain has not yet been confirmed. Do not publish guessed URLs; add the sitemap and canonical tags after the Vercel production domain is assigned.
- Before launch, replace the privacy-policy placeholders, confirm business contact details and test lead delivery with configured Telegram or email environment variables.


## Lead form attachments
- The homepage request form accepts up to two JPG, PNG or WebP images, up to 900 KB each.
- The browser checks file count, MIME type and size; the API additionally validates base64, size and file signatures.
- Images are forwarded as Telegram photos and/or Resend email attachments when those delivery channels are configured.
- End-to-end delivery still requires production secrets and a live Vercel deployment. Do not claim a lead was received until a real test confirms it.
- The privacy policy remains a template: the operator must fill in identity, contact, hosting/processor details, retention and safeguards before launch.
