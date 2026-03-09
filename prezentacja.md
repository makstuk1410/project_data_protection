# SecureMail  
### Bezpieczna aplikacja do wymiany zaszyfrowanych wiadomości

**Autor:** [Twoje imię i nazwisko]  
**Kierunek:** Informatyka  
**Rok akademicki:** 2025/2026

---

## 🎯 Cel projektu

Celem projektu było stworzenie prostej aplikacji webowej umożliwiającej:

- wymianę **zaszyfrowanych wiadomości**
- zapewnienie **autentyczności i integralności**
- obsługę **załączników**
- logowanie z użyciem **dwuetapowej autentykacji (2FA)**

Inspiracją był system ProtonMail.

---

## 🧱 Architektura aplikacji

- **Frontend:** JavaScript (Vite / React)
- **Backend:** Node.js + Express
- **Baza danych:** SQLite
- **Konteneryzacja:** Docker
- **Autentykacja:** JWT + 2FA (TOTP)

Aplikacja działa w architekturze klient–serwer.

---

## 🔐 Bezpieczeństwo haseł i logowania

- Hasła użytkowników są haszowane przy użyciu **Argon2**
- Ochrona przed atakami brute-force:
  - limit prób logowania
  - czasowe blokady kont
- Jednolite komunikaty błędów (brak ujawniania szczegółów)

---

## ✉️ Szyfrowanie wiadomości i załączników

- Treść wiadomości i pliki są szyfrowane algorytmem:
  - **AES-256-GCM**
- Dane w bazie są przechowywane wyłącznie w postaci zaszyfrowanej
- Klucz szyfrujący nigdy nie jest zapisywany w bazie danych

---

## ✍️ Podpis cyfrowy wiadomości

- Integralność i autentyczność zapewnia **podpis cyfrowy Ed25519**
- Podpis tworzony jest po zaszyfrowaniu wiadomości
- Przy odczycie podpis jest weryfikowany
- W przypadku manipulacji wiadomość jest oznaczana jako:
  **„NARUSZONA INTEGRALNOŚĆ”**

---

## 📱 Dwuetapowa autentykacja (2FA)

- Zastosowano **TOTP (Time-based One-Time Password)**
- Biblioteka: Speakeasy
- Konfiguracja 2FA przez **QR code**
- Współpraca z aplikacjami:
  - Google Authenticator
  - iOS Passwords

---

## 🐳 Wymagania techniczne

- Projekt uruchamiany w kontenerach Docker
- Relacyjna baza danych (SQLite)
- Bezpieczna komunikacja (HTTPS przez reverse proxy – opcjonalnie)
- Kod udostępniony prowadzącemu przed prezentacją

---

## 📚 Bibliografia

- OWASP Password Storage Cheat Sheet  
- RFC 4106 – Galois/Counter Mode (GCM)  
- RFC 8032 – Ed25519  
- RFC 6238 – TOTP  
- Dokumentacja Node.js `crypto`  
