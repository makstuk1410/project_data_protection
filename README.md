# Secure Messaging Application with Encryption and 2FA

## Overview

This project is a secure web application designed for exchanging encrypted messages with authentication guarantees and optional encrypted attachments. The system implements modern security practices including password hashing, symmetric encryption, digital signatures, and two-factor authentication.

The application is inspired by secure communication systems such as **ProtonMail**, focusing on protecting user data, message integrity, and account security.

The project was developed as part of a **computer security course**, emphasizing proper implementation of cryptographic mechanisms and secure backend design.

---

# Key Features

- User registration and login
- Secure password storage using **Argon2**
- Two-factor authentication (**TOTP**)
- Encrypted messages using **AES-256-GCM**
- Digital signatures using **Ed25519**
- Encrypted file attachments
- Protection against brute-force login attempts
- Secure API with authentication middleware
- Dockerized deployment
- Reverse proxy with **NGINX**

---

# System Architecture

The system consists of several components:

```
Browser
   │
   ▼
NGINX (Reverse Proxy / HTTPS)
   │
   ▼
Backend API (Node.js + Express)
   │
   ▼
SQLite Database
```

### Components

**Frontend**
- Web interface
- Communicates with backend via REST API

**Backend**
- Node.js + Express
- Handles authentication, encryption, message storage

**Database**
- SQLite
- Stores encrypted messages and attachments

**NGINX**
- Reverse proxy
- HTTPS termination
- Hides backend services

**Docker**
- Containerized environment
- Ensures reproducible deployment

---

# Security Mechanisms

## Password Hashing (Argon2)

Passwords are never stored in plaintext. Instead, they are hashed using the **Argon2** algorithm.

Example code:

```javascript
const hash = await argon2.hash(password);
```

### Why Argon2?

- Resistant to brute-force attacks
- Memory-hard algorithm
- Resistant to GPU attacks
- Recommended by OWASP

---

## Brute Force Protection

Login attempts are limited to prevent password guessing attacks.

Example:

```javascript
if (attempts >= 3) {
  lock_until = now + 10 * 60;
}
```

Mechanism:

- Maximum number of failed login attempts
- Temporary account lock
- Delay between attempts

---

## Two-Factor Authentication (2FA)

The system supports **TOTP (Time-based One-Time Password)**.

Example:

```javascript
speakeasy.totp.verify({
  secret: user.twofa_secret,
  token,
  encoding: "base32"
});
```

How it works:

1. User logs in with password
2. User provides a one-time code from an authenticator app
3. Server verifies the code

Supported authenticator apps:

- Google Authenticator
- Microsoft Authenticator
- Apple Passwords
- Authy

---

# Message Encryption

Messages are encrypted using **AES-256-GCM**, a modern authenticated encryption algorithm.

Example:

```javascript
const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
```

Encryption process:

1. Generate random **IV (Initialization Vector)**
2. Derive encryption key from server secret
3. Encrypt message
4. Generate authentication tag

Stored values:

- encrypted message
- IV
- authentication tag

Only encrypted data is stored in the database.

---

# Digital Signatures

Each encrypted message is digitally signed using **Ed25519**.

Example signing:

```javascript
crypto.sign(null, data, PRIVATE_KEY_PEM);
```

Verification:

```javascript
crypto.verify(null, data, PUBLIC_KEY_PEM, signature);
```

Purpose of signatures:

- message integrity
- message authenticity
- detection of database tampering

### Why Ed25519?

- modern elliptic curve algorithm
- smaller keys than RSA
- faster verification
- resistant to common implementation mistakes

---

# Encrypted Attachments

Attachments are encrypted before being stored.

Example:

```javascript
const encrypted = encryptBuffer(file.buffer);
```

Process:

1. File uploaded by user
2. File buffer encrypted using AES
3. Encrypted binary data stored in database

Stored values:

- encrypted file data
- IV
- authentication tag

Files are never stored in plaintext.

---

# NGINX Reverse Proxy

NGINX is used as a **reverse proxy**.

Responsibilities:

- HTTPS termination
- routing requests to backend
- hiding backend ports
- improving security architecture

Flow:

```
Client → HTTPS → NGINX → Backend API
```

---

# Database Structure

Main tables:

## users

| field | description |
|------|-------------|
| id | user identifier |
| email | user email |
| password | Argon2 password hash |
| twofa_secret | TOTP secret |
| twofa_enabled | 2FA status |
| login_attempts | brute force protection |
| lock_until | temporary lock |

---

## messages

| field | description |
|------|-------------|
| id | message id |
| sender_id | sender |
| receiver_id | receiver |
| encrypted_content | encrypted message |
| iv | encryption IV |
| auth_tag | authentication tag |
| signature | Ed25519 signature |
| is_read | read status |

---

## attachments

| field | description |
|------|-------------|
| id | attachment id |
| message_id | related message |
| filename | original filename |
| encrypted_data | encrypted file |
| iv | encryption IV |
| auth_tag | authentication tag |

---

# API Endpoints

## Authentication

```
POST /auth/register
POST /auth/login
POST /auth/login/2fa
POST /auth/2fa/setup
POST /auth/2fa/verify
```

---

## Messages

```
POST /messages/send
GET  /messages/inbox
POST /messages/read/:id
DELETE /messages/:id
```

---

## Attachments

```
POST /messages/:id/attachment
GET  /messages/attachment/:id
```

---

# Running the Project

## Requirements

- Docker
- Docker Compose

---

## Start the application

```bash
docker compose up --build
```

---

## Access

```
https://localhost
```

---

# Security Considerations

Implemented protections:

- Argon2 password hashing
- AES-256-GCM encryption
- Ed25519 digital signatures
- TOTP two-factor authentication
- brute force protection
- SQL injection safe queries
- containerized infrastructure
- reverse proxy security layer

---

# Possible Improvements

Future improvements may include:

- CSRF protection
- password reset via email
- security monitoring
- login notifications
- Content Security Policy
- rate limiting

---

# References

- OWASP Top 10
- RFC 4106 – AES-GCM
- RFC 8032 – Ed25519
- NGINX Documentation
- Node.js Crypto Documentation
- Argon2 Password Hashing Competition
