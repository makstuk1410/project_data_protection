# Bezpieczna aplikacja do wymiany zaszyfrowanych wiadomości z 2FA

## 1. Cel projektu

Celem projektu jest stworzenie aplikacji webowej umożliwiającej bezpieczną
wymianę wiadomości pomiędzy użytkownikami. Aplikacja zapewnia:

- poufność danych (szyfrowanie wiadomości i załączników),
# Bezpieczna aplikacja do wymiany zaszyfrowanych wiadomości z 2FA

## 1. Cel projektu

Celem projektu jest stworzenie aplikacji webowej umożliwiającej bezpieczną
wymianę wiadomości pomiędzy użytkownikami. Aplikacja zapewnia:

- poufność danych (szyfrowanie wiadomości i załączników),
- integralność i autentyczność wiadomości (podpis cyfrowy),
- ochronę kont użytkowników (haszowanie haseł, 2FA, ochrona przed brute-force).

Projekt jest inspirowany systemami typu ProtonMail.

---

## 2. Architektura systemu

System składa się z następujących komponentów:

- Frontend – aplikacja webowa
- Backend – REST API (Node.js + Express)
- Baza danych – SQLite
- NGINX – reverse proxy i obsługa HTTPS
- Docker – konteneryzacja aplikacji

### Przepływ danych

Przeglądarka → NGINX → Backend → SQLite

NGINX pośredniczy w komunikacji, obsługuje HTTPS i ukrywa backend przed
bezpośrednim dostępem.

---

## 3. Rejestracja użytkownika i haszowanie haseł (Argon2)

### Fragment kodu

```js
const hash = await argon2.hash(password);
```

Hasła użytkowników nigdy nie są przechowywane w postaci jawnej.

Argon2:

- generuje losową sól,
- wykonuje kosztowne obliczenia (opóźnienie obliczeniowe),
- jest odporny na ataki brute-force oraz przyspieszenie GPU.

Argon2 jest rekomendowany przez OWASP jako bezpieczny algorytm haszujący.

## 4. Ochrona przed brute-force

### Fragment kodu (przykład)

```js
if (attempts >= 3) {
  lock_until = now + 10 * 60; // blokada na 10 minut
}
```

Opis:

- maksymalnie 3 nieudane próby logowania,
- po przekroczeniu limitu konto zostaje tymczasowo zablokowane,
- dodatkowo stosowane są opóźnienia odpowiedzi serwera przy błędnych próbach.

Mechanizm utrudnia automatyczne ataki typu brute-force.

## 5. Uwierzytelnianie dwuskładnikowe (2FA – TOTP)

### Fragment kodu

```js
speakeasy.totp.verify({
  secret: user.twofa_secret,
  token,
  encoding: 'base32'
});
```

Opis:

Zastosowano TOTP (Time-based One-Time Password):

- kod generowany jest w aplikacji mobilnej (np. Google Authenticator),
- kod jest ważny przez krótki czas (zwykle 30 s),
- zabezpiecza konto nawet w przypadku wycieku hasła.

## 6. Szyfrowanie wiadomości (AES-256-GCM)

### Fragment kodu

```js
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
```

Opis:

- zastosowano szyfrowanie symetryczne AES-256-GCM,
- generowany jest losowy IV,
- `authTag` zapewnia integralność danych (autentykację szyfrogramu).

W bazie danych przechowywany jest wyłącznie szyfrogram (ciphertext).

## 7. Podpis cyfrowy wiadomości (Ed25519)

### Fragment kodu – podpis

```js
crypto.sign(null, data, PRIVATE_KEY_PEM);
```

### Fragment kodu – weryfikacja

```js
crypto.verify(null, data, PUBLIC_KEY_PEM, signature);
```

Opis:

Podpis cyfrowy zapewnia:

- integralność wiadomości,
- autentyczność nadawcy,
- wykrycie manipulacji danymi.

Ed25519 został wybrany zamiast RSA ze względu na krótsze klucze, lepszą
wydajność i nowoczesne właściwości bezpieczeństwa.

## 8. Szyfrowanie załączników

### Fragment kodu

```js
const encrypted = encryptBuffer(file.buffer);
```

Opis:

- każdy załącznik jest szyfrowany przed zapisem,
- dane binarne są przechowywane jako zaszyfrowany BLOB,
- pliki nigdy nie są przechowywane w postaci jawnej.

## 9. Rola NGINX (Reverse Proxy)

NGINX pełni rolę reverse proxy:

- obsługuje połączenia HTTPS,
- przekazuje ruch do backendu,
- ukrywa porty backendu,
- zwiększa bezpieczeństwo wdrożenia.

## 10. Podsumowanie bezpieczeństwa

Zastosowane mechanizmy:

- Argon2 – bezpieczne haszowanie haseł,
- AES-256-GCM – poufność danych,
- Ed25519 – integralność i autentyczność,
- TOTP (2FA) – dodatkowa ochrona kont,
- ochrona brute-force,
- Docker + NGINX – bezpieczne wdrożenie.

## 11. Bibliografia

- OWASP Top 10
- RFC 4106 – AES-GCM
- RFC 8032 – Ed25519
- Dokumentacja Node.js
- Dokumentacja NGINX
- Argon2 Password Hashing Competition
