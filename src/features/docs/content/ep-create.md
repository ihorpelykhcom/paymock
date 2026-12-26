# Створення рахунку (Invoice Create)

Створює новий платіжний рахунок та повертає посилання на сторінку чекауту для покупця.

### Запит

```http
POST /v1/paymock/merchant/invoice/create HTTP/1.1
Host: {{HOST}}
X-Token: pmk_live_xxxxxxxxxxxx
Content-Type: application/json

{
  "amount": 4200,
  "ccy": 980,
  "merchantPaymInfo": {
    "reference": "ORDER-10023",
    "destination": "Оплата замовлення №10023",
    "comment": "Тестова покупка",
    "basketOrder": [
      {
        "name": "Футболка чорна (Розмір L)",
        "qty": 1,
        "sum": 4200,
        "total": 4200,
        "code": "TSHIRT-BLK-L"
      }
    ]
  },
  "redirectUrl": "https://vash-magazyn.ua/payment/finish",
  "webHookUrl": "https://vash-magazyn.ua/api/payment/webhook",
  "validity": 900,
  "paymentType": "debit"
}
```

### Параметри запиту

| Поле | Тип | Опис |
| --- | --- | --- |
| `amount` | `number` | **Обов'язкове**. Сума в мінімальних одиницях валюти (копійки). |
| `ccy` | `number` | Код валюти за ISO 4217 (дефолт: `980` — гривня). |
| `merchantPaymInfo` | `object` | Деталізація замовлення, номер чека, товари кошика. |
| `redirectUrl` | `string` | Посилання для повернення покупця після оплати. |
| `webHookUrl` | `string` | Адреса для відправки автоматичного колбеку про результат. |
| `validity` | `number` | Час дії рахунку в секундах (за замовчуванням **900 секунд / 15 хвилин**). |
| `paymentType` | `string` | Тип операції: `debit` або `hold`. |

### Термін дії рахунку (Validity & Таймер)

За замовчуванням кожне згенероване посилання на оплату (`pageUrl`) дійсне **15 хвилин (900 секунд)**.

- **Живий таймер**: на платіжній сторінці покупцеві відображається зворотний відлік часу дії рахунку (`Дійсний ще 14:59`).
- **Авто-експірація**: після закінчення 15 хвилин рахунок автоматично переходить у стан `expired`, подальша оплата блокується, а мерчант отримує відповідний вебхук.
- За необхідності мерчант може передати власну тривалість `validity` у секундах при створенні рахунку.

### Поведінка перенаправлення (Redirect URLs)

Керування тим, куди потрапляє користувач після оплати, повністю контролюється параметрами вашого API-запиту:

1. **Якщо вказано `redirectUrl` або `successUrl`**:
   - Покупець бачить стильний екран успішної оплати протягом **10 секунд** для ознайомлення з чеком транзакції.
   - Відображається зворотний відлік повернення до магазину.
   - Покупець може натиснути кнопку «Повернутися до магазину →» миттєво або дочекатися автоматичного переходу за вказаною адресою.

2. **Якщо посилання на повернення НЕ передано**:
   - Paymock **не робить примусових редіректів**. Покупець залишається на підсумковому екрані з деталями сплаченого замовлення.

### Інтеграція у Модальні вікна, iFrame та Popup (window.postMessage)

Якщо ви відкриваєте платіжну сторінку у модалці або спливаючому вікні на своєму сайті, Paymock автоматично транслює подію зміни статусу через браузерний механізм **`window.postMessage`** у батьківське вікно (`window.parent` / `window.opener`).

#### Структура події postMessage:
```json
{
  "source": "paymock",
  "type": "payment_status",
  "status": "success",
  "invoiceId": "pm_inv_48f76e21ab",
  "amount": 4200,
  "ccy": 980
}
```

#### Приклад слухача на стороні вашого сайту:
```javascript
// Слухаємо статус оплати від відкритого iFrame чи Popup Paymock
window.addEventListener('message', (event) => {
  if (event.data?.source === 'paymock') {
    const { status, invoiceId } = event.data;

    if (status === 'success') {
      console.log('Платіж успішний для рахунку:', invoiceId);
      // Закриваємо модалку на сайті, показуємо екран замовлення чи конфеті
      closePaymentModal();
    } else if (status === 'failure') {
      console.warn('Оплату відхилено');
    } else if (status === 'expired') {
      console.warn('Час дії рахунку вичерпано');
    }
  }
});
```

### Відповідь (200 OK)

```json
{
  "invoiceId": "pm_inv_48f76e21ab",
  "pageUrl": "{{BASE_URL}}/pay/pm_inv_48f76e21ab"
}
```

Клієнт переходить за `pageUrl` і бачить інтерфейс чекауту.

## Можливі помилки ендпоінта

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 BAD_REQUEST</span> Сума відсутня або менша/дорівнює 0</summary>

Виникає, коли в тілі запиту не передано поле `amount`, або вказано суму `<= 0` для звичайної оплати.

```json
{
  "errCode": "BAD_REQUEST",
  "errText": "'amount' must be greater than 0"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 BAD_REQUEST</span> Некоректний JSON у тілі запиту</summary>

Виникає у разі надсилання невалідної структури JSON.

```json
{
  "errCode": "BAD_REQUEST",
  "errText": "invalid json body"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">403 FORBIDDEN</span> Недійсний або відсутній X-Token</summary>

```json
{
  "errCode": "FORBIDDEN",
  "errText": "invalid or missing X-Token"
}
```
</details>
